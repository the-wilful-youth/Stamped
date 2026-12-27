import { useId, useState, type KeyboardEvent } from 'react'
import { normalizeTag } from '../../domain/filter'
import { field, textLink } from './ui'

export const MAX_TAGS = 10
const PRESETS = ['solo', 'family', 'friends', 'trek', 'pilgrimage', 'work', 'road trip']

/** Chips for the chosen tags, a text box (Enter or comma adds), and one-click suggestions: your own tags first, then presets. */
export default function TagInput({ value, onChange, known }: { value: string[]; onChange: (tags: string[]) => void; known: string[] }) {
  const id = useId()
  const [text, setText] = useState('')
  const full = value.length >= MAX_TAGS
  const add = (raw: string) => {
    const t = normalizeTag(raw)
    if (t && !full && !value.includes(t)) onChange([...value, t])
    setText('')
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault() // Enter would submit the whole form
      add(text)
    } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1))
  }
  const suggestions = [...new Set([...known, ...PRESETS])].filter((t) => !value.includes(t)).slice(0, 10)

  return (
    <div>
      <label htmlFor={id} className="block text-xs text-muted">Tags</label>
      {value.length > 0 && (
        <ul aria-label="Chosen tags" className="mt-1.5 flex flex-wrap gap-1.5">
          {value.map((t) => (
            <li key={t} className="inline-flex items-center gap-1 rounded-full bg-surface py-0.5 pl-2.5 pr-1 text-xs shadow-[inset_0_0_0_1px_var(--color-line)]">
              {t}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="grid size-5 place-items-center rounded-full text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
                <span aria-hidden>×</span>
                <span className="sr-only">Remove tag {t}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        value={text}
        disabled={full}
        maxLength={30}
        placeholder={full ? `Up to ${MAX_TAGS} tags` : 'Type a tag, then Enter'}
        aria-describedby={`${id}-hint`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => text.trim() && add(text)}
        className={`${field} mt-1.5 w-full disabled:opacity-60`}
      />
      <p id={`${id}-hint`} className="sr-only">Up to {MAX_TAGS} tags, 30 characters each.</p>
      {!full && suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-muted">Suggestions:</span>
          {suggestions.map((t) => (
            <button key={t} type="button" onClick={() => add(t)} className={textLink}>
              <span className="sr-only">Add tag </span>{t}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
