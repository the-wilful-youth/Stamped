/** iPhone photos. Browsers often report an empty type for them, so the extension counts too. */
export const isHeic = (f: { name: string; type: string }) => /^image\/hei[cf](-sequence)?$/i.test(f.type) || /\.hei[cf]$/i.test(f.name)

/** Where previews come from: the browser's own decoder, the HEIC converter (Chrome/Firefox), or nowhere (original only). */
export const previewPlan = (f: { name: string; type: string }, decodedNatively: boolean): 'native' | 'convert' | 'none' =>
  decodedNatively ? 'native' : isHeic(f) ? 'convert' : 'none'

/**
 * Decodes HEIC with libheif in a worker. Lazy: the ~1 MB (gzip) chunk loads only for an iPhone photo the browser can't decode.
 * The /csp build avoids eval; it still compiles WebAssembly, which needs 'wasm-unsafe-eval' in the CSP.
 */
export async function decodeHeic(file: Blob): Promise<ImageBitmap> {
  const { heicTo } = await import('heic-to/csp')
  return heicTo({ blob: file, type: 'bitmap' })
}
