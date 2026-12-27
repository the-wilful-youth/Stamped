/** Scales (w, h) down so the longer side is at most max. Never upscales. */
export function fitWithin(w: number, h: number, max: number) {
  const s = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) }
}

const RESIZE_PREF_KEY = 'stamped:resize-originals'
export const MAX_RESIZED_ORIGINAL = 2400

export function shouldResizeOriginals(): boolean {
  try {
    return localStorage.getItem(RESIZE_PREF_KEY) === '1'
  } catch {
    return false
  }
}

export function setResizeOriginals(enabled: boolean): void {
  try {
    localStorage.setItem(RESIZE_PREF_KEY, enabled ? '1' : '0')
  } catch {
    // Ignore storage errors (private mode / quota).
  }
}

async function encode(src: ImageBitmap, max: number): Promise<Blob> {
  const { width, height } = fitWithin(src.width, src.height, max)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, width, height)
  const webp = await canvas.convertToBlob({ type: 'image/webp', quality: 0.82 })
  // Safari can't encode WebP and silently returns PNG; JPEG keeps it small. Served with its real content type.
  return webp.type === 'image/webp' ? webp : canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
}

export interface Thumbs {
  width: number
  height: number
  t400: Blob
  t1600: Blob
  resizedOriginal?: Blob
}

/** 400px and 1600px thumbnails (plus optional 2400px WebP original), upright per EXIF orientation. Null if the browser can't decode it. */
export async function makeThumbs(src: Blob | ImageBitmap, opts?: { include2400?: boolean }): Promise<Thumbs | null> {
  let bmp: ImageBitmap
  try {
    bmp = src instanceof Blob ? await createImageBitmap(src, { imageOrientation: 'from-image' }) : src
  } catch {
    return null
  }
  try {
    const out: Thumbs = { width: bmp.width, height: bmp.height, t1600: await encode(bmp, 1600), t400: await encode(bmp, 400) }
    if (opts?.include2400 && Math.max(bmp.width, bmp.height) > MAX_RESIZED_ORIGINAL) {
      out.resizedOriginal = await encode(bmp, MAX_RESIZED_ORIGINAL)
    }
    return out
  } finally {
    bmp.close()
  }
}
