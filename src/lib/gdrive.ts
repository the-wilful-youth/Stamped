/**
 * Client helpers for opt-in hybrid Google Drive photo storage.
 * Uses only the narrow `drive.file` scope so Stamped can access only files it creates.
 * Thumbnails stay in Supabase Storage; full originals live in the user's own Drive folder.
 */
export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
export const DRIVE_FOLDER_NAME = 'Stamped Photos'

const ENABLED_KEY = 'stamped:gdrive-enabled'
const TOKEN_KEY = 'stamped:gdrive-token'

interface StoredToken {
  token: string
  expiresAt: number
}

let memoryToken: StoredToken | null = null

export function isDriveEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) === '1'
  } catch {
    return false
  }
}

export function setDriveEnabled(on: boolean): void {
  try {
    if (on) localStorage.setItem(ENABLED_KEY, '1')
    else {
      localStorage.removeItem(ENABLED_KEY)
      clearDriveToken()
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

/** Keeps the short-lived Google OAuth access token in memory and sessionStorage (never localStorage). */
export function saveDriveToken(token: string, expiresInSeconds = 3300): void {
  const entry: StoredToken = { token, expiresAt: Date.now() + expiresInSeconds * 1000 }
  memoryToken = entry
  try {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify(entry))
  } catch {
    // in-memory fallback is still active for this tab
  }
}

export function getDriveToken(): string | null {
  const now = Date.now()
  if (memoryToken && memoryToken.expiresAt > now) return memoryToken.token
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredToken
    if (parsed.token && parsed.expiresAt > now) {
      memoryToken = parsed
      return parsed.token
    }
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore corrupt/unavailable sessionStorage
  }
  memoryToken = null
  return null
}

export function clearDriveToken(): void {
  memoryToken = null
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

/** Builds metadata for Google Drive API v3 uploads. */
export function buildDriveMetadata(name: string, mimeType: string, parentFolderId?: string) {
  return {
    name,
    mimeType,
    ...(parentFolderId ? { parents: [parentFolderId] } : {}),
  }
}

/** Direct download URL for an authorized fetch (requires Bearer access token). */
export function driveMediaUrl(fileId: string): string {
  return `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
}

/** Finds or creates the "Stamped Photos" folder in the user's Drive (only sees app-created folders). */
export async function findOrCreateDriveFolder(token: string, fetchFn: typeof fetch = fetch): Promise<string> {
  const q = encodeURIComponent(
    `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  )
  const listRes = await fetchFn(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!listRes.ok) throw new Error(`Google Drive folder lookup failed (${listRes.status}).`)
  const listJson = (await listRes.json()) as { files?: { id: string }[] }
  if (listJson.files?.[0]?.id) return listJson.files[0].id

  const createRes = await fetchFn('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(buildDriveMetadata(DRIVE_FOLDER_NAME, 'application/vnd.google-apps.folder')),
  })
  if (!createRes.ok) throw new Error(`Couldn't create "${DRIVE_FOLDER_NAME}" folder in Google Drive (${createRes.status}).`)
  const created = (await createRes.json()) as { id?: string }
  if (!created.id) throw new Error('Google Drive did not return a folder id.')
  return created.id
}

/** Uploads a file blob to Google Drive using multipart/related upload and returns its Drive file id. */
export async function uploadToDrive(
  token: string,
  blob: Blob,
  opts: { name: string; mimeType: string; folderId?: string },
  fetchFn: typeof fetch = fetch,
): Promise<{ id: string }> {
  const metadata = buildDriveMetadata(opts.name, opts.mimeType, opts.folderId)
  const form = new FormData()
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }))
  form.append('file', blob, opts.name)

  const res = await fetchFn('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  if (!res.ok) throw new Error(`Google Drive upload failed (${res.status}). Reconnect Drive in Settings and try again.`)
  const json = (await res.json()) as { id?: string }
  if (!json.id) throw new Error('Google Drive upload did not return a file id.')
  return { id: json.id }
}

/** Best-effort delete of an uploaded Drive file (used for rollback when thumbnail/DB saving fails). */
export async function deleteFromDrive(token: string, fileId: string, fetchFn: typeof fetch = fetch): Promise<void> {
  await fetchFn(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined)
}

/** Downloads an original photo stored in Google Drive using the user's Bearer access token. */
export async function fetchDriveOriginalBlob(token: string, fileId: string, fetchFn: typeof fetch = fetch): Promise<Blob> {
  const res = await fetchFn(driveMediaUrl(fileId), { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Couldn't load original from Google Drive (${res.status}).`)
  return res.blob()
}
