import type { Stats } from '../../domain/stats'
import type { Highest } from '../../domain/travelStats'

type CardStats = Stats & { highest?: Highest | null }

export interface CardContent {
  figures: { value: string; label: string }[]
  lists: { name: string; visited: number; total: number }[]
  highest: string | null // "Highest: Tungnath Temple · 3,680 m"
}

/** What the card says. Pure, so it's testable without a canvas. Lists: the 3 furthest along (by share visited). */
export function cardContent(s: CardStats): CardContent {
  const n = (x: number) => x.toLocaleString('en-IN')
  return {
    figures: [
      { value: n(s.uniqueVisited), label: s.uniqueVisited === 1 ? 'place visited' : 'places visited' },
      { value: n(s.totalVisits), label: s.totalVisits === 1 ? 'visit' : 'visits' },
      { value: n(s.indianStates), label: s.indianStates === 1 ? 'Indian state' : 'Indian states' },
      { value: n(s.countries), label: s.countries === 1 ? 'country' : 'countries' },
    ],
    lists: [...s.lists]
      .filter((l) => l.total > 0)
      .sort((a, b) => b.visited / b.total - a.visited / a.total || b.visited - a.visited)
      .slice(0, 3)
      .map(({ name, visited, total }) => ({ name, visited, total })),
    highest: s.highest ? `Highest: ${s.highest.name} · ${n(s.highest.elevationM)} m` : null,
  }
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Draws the card (1200×630, the link-preview size) in the browser and resolves to a PNG. Nothing is uploaded. */
export async function drawPassportCard(s: CardStats): Promise<Blob> {
  const W = 1200
  const H = 630
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const c = { bg: css('--color-bg'), surface: css('--color-surface'), text: css('--color-text'), muted: css('--color-muted'), visited: css('--color-visited'), sacred: css('--color-sacred') }
  const serif = css('--font-display') || 'Georgia, serif'
  const sans = css('--font-sans') || 'system-ui, sans-serif'
  const { figures, lists, highest } = cardContent(s)

  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, W, H)

  // The Stamped mark (same paths as public/favicon.svg, viewBox 10 10 44 44), then the wordmark.
  ctx.save()
  ctx.translate(80, 64)
  ctx.scale(56 / 44, 56 / 44)
  ctx.translate(-10, -10)
  ctx.strokeStyle = c.visited
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D('M40.45 13.87A20 20 0 1 0 50.13 23.55'))
  ctx.fillStyle = c.sacred
  ctx.fill(new Path2D('M46.14 13.36L50.64 17.86L46.14 22.36L41.64 17.86Z'))
  ctx.fillStyle = c.text
  ctx.fill(new Path2D('M32 20.5L34.7 29.3L43.5 32L34.7 34.7L32 43.5L29.3 34.7L20.5 32L29.3 29.3Z'))
  ctx.restore()
  ctx.fillStyle = c.text
  ctx.font = `italic 44px ${serif}`
  ctx.textBaseline = 'middle'
  ctx.fillText('Stamped', 152, 92)
  if (highest) {
    ctx.fillStyle = c.muted
    ctx.font = `26px ${sans}`
    ctx.textAlign = 'right'
    ctx.fillText(highest, W - 80, 92, W - 480) // max width keeps a long name clear of the wordmark
    ctx.textAlign = 'left'
  }

  // Four figures in a row.
  ctx.textBaseline = 'alphabetic'
  figures.forEach((f, i) => {
    const x = 80 + i * 265
    ctx.fillStyle = c.text
    ctx.font = `88px ${serif}`
    ctx.fillText(f.value, x, 280)
    ctx.fillStyle = c.muted
    ctx.font = `26px ${sans}`
    ctx.fillText(f.label, x, 320)
  })

  // Up to three Hot Lists with thin progress bars.
  lists.forEach((l, i) => {
    const y = 410 + i * 64
    ctx.fillStyle = c.text
    ctx.font = `26px ${sans}`
    ctx.fillText(l.name, 80, y)
    ctx.fillStyle = c.muted
    ctx.textAlign = 'right'
    ctx.fillText(`${l.visited} of ${l.total}`, W - 80, y)
    ctx.textAlign = 'left'
    ctx.fillStyle = c.surface
    ctx.fillRect(80, y + 14, W - 160, 6)
    ctx.fillStyle = c.sacred
    ctx.fillRect(80, y + 14, ((W - 160) * l.visited) / l.total, 6)
  })

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/png'))
}
