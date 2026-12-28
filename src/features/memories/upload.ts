import { readExif } from '../../lib/exif'
import { deleteFromDrive, findOrCreateDriveFolder, getDriveToken, isDriveEnabled, uploadToDrive } from '../../lib/gdrive'
import { decodeHeic, previewPlan } from '../../lib/heic'
import { makeThumbs, shouldResizeOriginals } from '../../lib/thumbs'
import { supabase } from '../../lib/supabase'
import { bucket, photoPath, type Photo } from './queries'

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buf))
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Id of an earlier upload of the same bytes, or null. */
export async function findDuplicate(sha256: string): Promise<string | null> {
  const { data, error } = await supabase.from('photos').select('id').eq('sha256', sha256).limit(1)
  if (error) throw error
  return data[0]?.id ?? null
}

export function extOf(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (file.name.includes('.') && /^[a-z0-9]{1,5}$/.test(fromName)) return fromName
  const fromMime = file.type.split('/')[1]?.toLowerCase() ?? ''
  return /^[a-z0-9]{1,5}$/.test(fromMime) ? fromMime : 'bin'
}

export interface Saved {
  id: string
  lat: number | null
  lon: number | null
  takenAt: string | null
  hasPreview: boolean
  conversionFailed: boolean
}

/**
 * Reads EXIF, makes thumbnails, inserts the row (for its id), then uploads. On any upload failure the row and any uploaded
 * files are removed, so a retry starts clean. onStep reports which step is running: supabase-js can't report byte progress.
 */
export async function savePhoto(file: File, buf: ArrayBuffer, sha256: string, onStep: (step: 'reading' | 'converting' | 'saving' | 'uploading') => void): Promise<Saved> {
  onStep('reading')
  const include2400 = shouldResizeOriginals()
  // EXIF & SHA-256 always run on the untouched source file, even when saving a resized original.
  const [exif, native] = await Promise.all([readExif(buf), makeThumbs(file, { include2400 })])
  let thumbs = native
  let conversionFailed = false
  if (previewPlan(file, native !== null) === 'convert') {
    onStep('converting')
    thumbs = await decodeHeic(file).then((bmp) => makeThumbs(bmp, { include2400 }), () => null)
    conversionFailed = thumbs === null
  }

  const driveToken = isDriveEnabled() ? getDriveToken() : null
  const useDrive = driveToken !== null
  // When using Google Drive, keep the untouched full camera file in the user's own Drive.
  const originalBlob: Blob =
    !useDrive && thumbs?.resizedOriginal && thumbs.resizedOriginal.size < file.size ? thumbs.resizedOriginal : file
  const originalExt = originalBlob === file ? extOf(file) : originalBlob.type === 'image/webp' ? 'webp' : 'jpg'
  const originalMime = originalBlob === file ? file.type.slice(0, 100) || null : originalBlob.type

  let driveFileId: string | null = null
  if (useDrive && driveToken) {
    onStep('uploading')
    const folderId = await findOrCreateDriveFolder(driveToken)
    const uploaded = await uploadToDrive(driveToken, originalBlob, {
      name: file.name.slice(0, 200) || `photo.${originalExt}`,
      mimeType: originalMime || 'application/octet-stream',
      folderId,
    })
    driveFileId = uploaded.id
  }

  onStep('saving')
  const { data, error } = await supabase
    .from('photos')
    .insert({
      original_name: file.name.slice(0, 300) || null,
      original_ext: originalExt,
      mime_type: originalMime,
      size_bytes: originalBlob.size,
      width: thumbs?.width ?? exif.width,
      height: thumbs?.height ?? exif.height,
      taken_at: exif.takenAt,
      lat: exif.lat,
      lon: exif.lon,
      sha256,
      storage_provider: driveFileId ? 'gdrive' : 'supabase',
      drive_file_id: driveFileId,
    })
    .select('id, user_id, original_ext')
    .single()
  if (error) {
    if (driveFileId && driveToken) await deleteFromDrive(driveToken, driveFileId)
    throw error
  }
  const p: Pick<Photo, 'id' | 'userId' | 'originalExt'> = { id: data.id, userId: data.user_id, originalExt: data.original_ext }

  onStep('uploading')
  const files: [string, Blob][] = []
  if (!driveFileId) files.push([photoPath(p, 'original'), originalBlob])
  if (thumbs) files.push([photoPath(p, '400'), thumbs.t400], [photoPath(p, '1600'), thumbs.t1600])
  try {
    for (const [path, blob] of files) {
      const res = await bucket().upload(path, blob, { contentType: blob.type || 'application/octet-stream' })
      if (res.error) throw res.error
    }
  } catch (e) {
    if (driveFileId && driveToken) await deleteFromDrive(driveToken, driveFileId)
    if (files.length > 0) await bucket().remove(files.map(([path]) => path))
    await supabase.from('photos').delete().eq('id', p.id)
    throw e
  }
  return { id: p.id, lat: exif.lat, lon: exif.lon, takenAt: exif.takenAt, hasPreview: thumbs !== null, conversionFailed }
}
