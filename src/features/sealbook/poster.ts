import { posterLayout, stampDesign, type StampDesign } from '../../domain/sealStamp'
import type { SealEntry } from './queries'

/** Rim text geometry shared by the SVG and canvas renderers (100×100 box): baseline radii, font size, tracking. */
export const RIM = { top: 33, bottom: 38, size: 5.5, spacing: 0.8 }

export const designFor = (e: SealEntry) => stampDesign(e.place, e.listName, e.date)

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Text along an arc centred at the top (reads clockwise) or the bottom (reads left to right, tops inward). */
function arcText(ctx: CanvasRenderingContext2D, text: string, r: number, top: boolean) {
  const widths = [...text].map((ch) => ctx.measureText(ch).width + RIM.spacing)
  let a = -widths.reduce((s, w) => s + w, 0) / r / 2
  ;[...text].forEach((ch, i) => {
    const half = widths[i] / r / 2
    ctx.save()
    ctx.rotate(top ? a + half : -(a + half))
    ctx.fillText(ch, 0, top ? -r : r)
    ctx.restore()
    a += 2 * half
  })
}

/** Canvas renderer: one seal in the 100×100 box (the caller translates and scales). */
function drawStamp(ctx: CanvasRenderingContext2D, d: StampDesign, color: string, sans: string, serif: string) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  d.outline.forEach((p, i) => {
    ctx.lineWidth = i ? 0.8 : 1.6
    ctx.stroke(new Path2D(p))
  })
  ctx.lineWidth = 0.9
  ctx.stroke(new Path2D(d.innerRing))
  if (d.rays) ctx.stroke(new Path2D(d.rays))
  for (const p of d.dots) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, 0.9, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.save()
  ctx.translate(50, 50)
  ctx.textAlign = 'center'
  ctx.font = `${RIM.size}px ${sans}`
  ctx.textBaseline = 'alphabetic'
  arcText(ctx, d.rimTop, RIM.top, true)
  if (d.rimBottom) arcText(ctx, d.rimBottom, RIM.bottom, false)
  ctx.font = `${d.initials.length > 1 ? 15 : 19}px ${serif}`
  ctx.textBaseline = 'middle'
  ctx.fillText(d.initials, 0, 0)
  ctx.restore()
}

/** The whole Seal Book (visited sites only) as one PNG, drawn in the browser. Nothing is uploaded. */
export async function drawSealPoster(entries: SealEntry[], totalSites: number): Promise<Blob> {
  const W = 1200
  const pad = 60
  const { cols, cell, height } = posterLayout(entries.length, W, 4800, 220, pad)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const c = { bg: css('--color-bg'), text: css('--color-text'), muted: css('--color-muted'), sacred: css('--color-sacred') }
  const serif = css('--font-display') || 'Georgia, serif'
  const sans = css('--font-sans') || 'system-ui, sans-serif'

  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, W, height)
  ctx.fillStyle = c.text
  ctx.font = `italic 56px ${serif}`
  ctx.fillText('Seal Book', pad, 120)
  ctx.fillStyle = c.muted
  ctx.font = `24px ${sans}`
  ctx.fillText(`${entries.length} of ${totalSites} seals earned · Stamped`, pad, 165)

  const size = cell * 0.82
  const caption = Math.max(9, Math.round(cell / 13))
  entries.forEach((e, i) => {
    const x = pad + (i % cols) * cell
    const y = 220 + Math.floor(i / cols) * cell * 1.25
    ctx.save()
    ctx.translate(x + (cell - size) / 2, y)
    ctx.scale(size / 100, size / 100)
    drawStamp(ctx, designFor(e), e.sacred ? c.sacred : c.text, sans, serif)
    ctx.restore()
    ctx.fillStyle = c.muted
    ctx.font = `${caption}px ${sans}`
    ctx.textAlign = 'center'
    let name = e.place.name
    while (name.length > 1 && ctx.measureText(name).width > cell - 8) name = name.slice(0, -2) + '…'
    ctx.fillText(name, x + cell / 2, y + size + caption * 1.6)
    ctx.textAlign = 'left'
  })

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/png'))
}
