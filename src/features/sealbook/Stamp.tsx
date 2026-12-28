import { useId } from 'react'
import type { StampDesign } from '../../domain/sealStamp'
import { RIM } from './poster'

/** On-page renderer: one seal as SVG in the 100×100 box the design uses. Decorative; the list item carries the label. */
export function StampSvg({ d, className }: { d: StampDesign; className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <path id={`${id}t`} d={`M ${50 - RIM.top} 50 A ${RIM.top} ${RIM.top} 0 0 1 ${50 + RIM.top} 50`} />
        <path id={`${id}b`} d={`M ${50 - RIM.bottom} 50 A ${RIM.bottom} ${RIM.bottom} 0 0 0 ${50 + RIM.bottom} 50`} />
      </defs>
      {d.outline.map((p, i) => (
        <path key={i} d={p} strokeWidth={i ? 0.8 : 1.6} />
      ))}
      <path d={d.innerRing} strokeWidth={0.9} />
      {d.rays && <path d={d.rays} strokeWidth={0.9} />}
      {d.dots.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={0.9} fill="currentColor" stroke="none" />
      ))}
      <g fill="currentColor" stroke="none" fontSize={RIM.size} letterSpacing={RIM.spacing} textAnchor="middle" className="font-sans">
        <text><textPath href={`#${id}t`} startOffset="50%">{d.rimTop}</textPath></text>
        {d.rimBottom && <text><textPath href={`#${id}b`} startOffset="50%">{d.rimBottom}</textPath></text>}
        <text x={50} y={50} dominantBaseline="central" fontSize={d.initials.length > 1 ? 15 : 19} letterSpacing={0.5} className="font-display">
          {d.initials}
        </text>
      </g>
    </svg>
  )
}

/** A site not yet visited: a faint dashed slot where its seal will go. */
export function EmptySlot({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor">
      <circle cx={50} cy={50} r={44} strokeWidth={1} strokeDasharray="3 4" />
    </svg>
  )
}
