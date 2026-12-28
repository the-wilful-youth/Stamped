// Seal Book stamps: original, procedurally generated geometric seals. Pure: the same site always gets the same
// design, so stamps never reshuffle between visits. Geometry is SVG path data in a 100×100 box (centre 50,50),
// which the page draws as <path d> and the poster draws as canvas Path2D, so both renderers share one shape.

export type StampShape = 'circle' | 'hexagon' | 'octagon' | 'lotus'

export interface StampDesign {
  shape: StampShape
  outline: string[] // outer edge, plus an inner echo when the seal is double-ruled
  innerRing: string // encloses the centre; the rim text runs between it and the outline
  rays: string // '' when this seal has none
  dots: { x: number; y: number }[]
  initials: string
  rimTop: string // list name, along the top of the rim
  rimBottom: string // visit date, along the bottom; '' when not known
}

/** FNV-1a: small, stable across runtimes, and good enough to spread place ids over a handful of choices. */
export function hashString(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

const SHAPES: StampShape[] = ['circle', 'hexagon', 'octagon', 'lotus']
const C = 50
const f = (n: number) => +n.toFixed(2)
const at = (r: number, a: number) => `${f(C + r * Math.cos(a))} ${f(C + r * Math.sin(a))}`

function outlinePath(shape: StampShape, r: number, rot: number, petals: number): string {
  if (shape === 'circle') return `M ${C - r} ${C} A ${r} ${r} 0 1 0 ${C + r} ${C} A ${r} ${r} 0 1 0 ${C - r} ${C} Z`
  if (shape === 'lotus') {
    // Scalloped ring: each petal is a quadratic bulge between two points on the circle.
    const step = (2 * Math.PI) / petals
    let d = `M ${at(r - 3, rot)}`
    for (let i = 0; i < petals; i++) d += ` Q ${at(r + 3, rot + (i + 0.5) * step)} ${at(r - 3, rot + (i + 1) * step)}`
    return d + ' Z'
  }
  const n = shape === 'hexagon' ? 6 : 8
  return Array.from({ length: n }, (_, i) => `${i ? 'L' : 'M'} ${at(r, rot + (i * 2 * Math.PI) / n)}`).join(' ') + ' Z'
}

const STOP = new Set(['of', 'the', 'and', 'sri', 'shri', 'temple', 'mandir', 'at', 'in'])

/** One or two capital letters from the site name, skipping honorifics and filler words. */
export function initialsOf(name: string): string {
  const words = name.split(/[^\p{L}]+/u).filter(Boolean)
  const real = words.filter((w) => !STOP.has(w.toLowerCase()))
  return (real.length ? real : words).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
}

const clip = (s: string, max: number) => (s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s)

/** The seal for one visited site. `date` is already formatted for display (or null when unknown). */
export function stampDesign(site: { id: string; name: string }, listName: string, date: string | null): StampDesign {
  const h = hashString(site.id)
  const pick = <T>(xs: T[], shift: number) => xs[(h >>> shift) % xs.length]
  const shape = SHAPES[h % SHAPES.length]
  const rot = ((h >>> 3) % 360) * (Math.PI / 180)
  const petals = pick([12, 16, 20], 7)
  const doubled = pick([true, false], 11)
  const rayCount = pick([0, 8, 12, 16, 24], 13)
  const dotCount = pick([0, 6, 8, 12], 17)
  // Polygons sit flat on a side so they read as seals, not spinning shapes.
  const outlineRot = shape === 'hexagon' ? Math.PI / 6 : shape === 'octagon' ? Math.PI / 8 : rot

  const rays = Array.from({ length: rayCount }, (_, i) => {
    const a = rot + (i * 2 * Math.PI) / rayCount
    return `M ${at(dotCount ? 16 : 18, a)} L ${at(i % 2 ? 22 : 25, a)}`
  }).join(' ')
  const dots = Array.from({ length: dotCount }, (_, i) => {
    const a = rot + ((i + 0.5) * 2 * Math.PI) / dotCount
    return { x: f(C + 27 * Math.cos(a)), y: f(C + 27 * Math.sin(a)) }
  })

  return {
    shape,
    outline: [outlinePath(shape, 46, outlineRot, petals), ...(doubled ? [outlinePath(shape === 'lotus' ? 'circle' : shape, 42.5, outlineRot, petals)] : [])],
    innerRing: outlinePath('circle', 30, 0, 0),
    rays,
    dots,
    initials: initialsOf(site.name),
    rimTop: clip(listName.toUpperCase(), 26),
    rimBottom: date ? date.toUpperCase() : '',
  }
}

/** Poster grid: the fewest columns (≥ 4) that keep the image within maxH, so many stamps shrink rather than overflow. */
export function posterLayout(count: number, width = 1200, maxH = 4800, header = 220, pad = 60) {
  for (let cols = 4; ; cols++) {
    const cell = (width - 2 * pad) / cols
    const rows = Math.max(1, Math.ceil(count / cols))
    const height = Math.ceil(header + rows * cell * 1.25 + pad) // 1.25: room for the site name under each stamp
    if (height <= maxH || cell < 40) return { cols, cell, rows, height } // shortcut: past ~40 px cells the image just grows taller; fine for catalogue-sized lists
  }
}
