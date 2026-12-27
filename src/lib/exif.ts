import exifr from 'exifr'

export interface ExifMeta {
  takenAt: string | null // ISO timestamp
  lat: number | null
  lon: number | null
  width: number | null
  height: number | null
}

const empty: ExifMeta = { takenAt: null, lat: null, lon: null, width: null, height: null }

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const size = (v: unknown) => (num(v) && (v as number) > 0 ? Math.round(v as number) : null)

/** Maps exifr's output to our columns, dropping anything missing or out of range. */
export function toMeta(raw: Record<string, unknown> | null | undefined): ExifMeta {
  if (!raw) return empty
  const date = raw.DateTimeOriginal ?? raw.CreateDate
  const lat = num(raw.latitude)
  const lon = num(raw.longitude)
  const gpsOk = lat !== null && lon !== null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)
  return {
    takenAt: date instanceof Date && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
    lat: gpsOk ? lat : null,
    lon: gpsOk ? lon : null,
    width: size(raw.ExifImageWidth ?? raw.ImageWidth),
    height: size(raw.ExifImageHeight ?? raw.ImageHeight),
  }
}

/** Reads taken-at, GPS and size. A file without EXIF (or one exifr can't parse) gives all nulls, never an error. */
export async function readExif(file: Blob | ArrayBuffer): Promise<ExifMeta> {
  try {
    return toMeta(await exifr.parse(file, { tiff: true, exif: true, gps: true, xmp: false, icc: false, iptc: false, jfif: false }))
  } catch {
    return empty
  }
}
