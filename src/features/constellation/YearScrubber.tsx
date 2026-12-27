import { useEffect, useId, useState } from 'react'

const STEP_MS = 900
const link = 'rounded text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited'

/**
 * Collapsible timeline: null = all places (default); a year = places first visited in or before it.
 * Play steps one year at a time; it's hidden under reduced motion, where the slider and arrow keys still step.
 */
export default function YearScrubber({ min, value, onChange }: { min: number; value: number | null; onChange: (y: number | null) => void }) {
  const id = useId()
  const [max] = useState(() => new Date().getFullYear())
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => (value !== null && value >= max ? setPlaying(false) : onChange(value === null ? min : value + 1)), value === null ? 0 : STEP_MS)
    return () => clearTimeout(t)
  }, [playing, value, min, max, onChange])

  const close = () => {
    showAll()
    setOpen(false)
  }
  const year = value ?? max
  const togglePlay = () => {
    if (!playing && value !== null && value >= max) onChange(min) // replay from the start
    setPlaying(!playing)
  }
  const showAll = () => {
    setPlaying(false)
    onChange(null)
  }

  if (!open)
    return (
      <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className="chrome flex items-center gap-1.5 rounded-full px-3 py-1 text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
        Timeline
      </button>
    )

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="chrome w-80 max-w-full rounded-lg p-3">
      <div className="flex items-center justify-between gap-2">
        <p id={`${id}-label`} className="text-sm font-medium text-text" aria-live="polite">
          {value === null ? 'All years' : `First visited by ${value}`}
        </p>
        <button type="button" aria-expanded onClick={close} className={`${link} text-xs`}>
          Close timeline
        </button>
      </div>
      <label htmlFor={id} className="sr-only">Year</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={year}
        aria-valuetext={value === null ? `All years` : String(value)}
        onChange={(e) => {
          setPlaying(false)
          onChange(Number(e.target.value))
        }}
        className="mt-2 w-full accent-visited"
      />
      <div className="flex justify-between text-xs tabular-nums text-muted" aria-hidden>
        <span>{min}</span>
        <span>{max}</span>
      </div>
      <div className="mt-2 flex items-center gap-3 text-xs">
        {!calm && (
          <button type="button" onClick={togglePlay} className={link}>
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
        <button type="button" aria-pressed={value === null} onClick={showAll} className={link}>
          All years
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        {value === null ? 'Showing every place.' : 'Places with only undated visits, and places not yet visited, appear only under All years.'}
      </p>
    </div>
  )
}
