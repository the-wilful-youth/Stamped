/** Scales (w, h) down so the longer side is at most max. Never upscales. */
export function fitWithin(w: number, h: number, max: number) {
  const s = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) }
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
}

/**
 * 400px and 1600px thumbnails, upright per EXIF orientation. Null if the browser can't decode the file.
 * shortcut: HEIC only decodes in Safari; elsewhere the original is stored without previews. Add heic2any (lazy-loaded) once
 * non-Safari iPhone uploads are common.
 */
export async function makeThumbs(file: Blob): Promise<Thumbs | null> {
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return null
  }
  try {
    return { width: bmp.width, height: bmp.height, t1600: await encode(bmp, 1600), t400: await encode(bmp, 400) }
  } finally {
    bmp.close()
  }
}
