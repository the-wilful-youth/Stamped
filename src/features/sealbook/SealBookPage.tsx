import { useState } from 'react'
import { Link } from 'react-router'
import { drawSealPoster, designFor } from './poster'
import { useSealBook, type SealEntry } from './queries'
import { EmptySlot, StampSvg } from './Stamp'

const linkClass = 'rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited'

function PosterButton({ entries, total }: { entries: SealEntry[]; total: number }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const download = async () => {
    setState('busy')
    try {
      const url = URL.createObjectURL(await drawSealPoster(entries, total))
      const a = document.createElement('a')
      a.href = url
      a.download = `stamped-seal-book-${new Date().toLocaleDateString('en-CA')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="text-right">
      <button type="button" onClick={download} disabled={state === 'busy'} className="rounded-lg bg-elevated px-3.5 py-2 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60">
        {state === 'busy' ? 'Drawing…' : 'Download poster'}
      </button>
      {state === 'failed' && <p role="alert" className="mt-1.5 text-xs text-wishlist">Couldn't create the image.</p>}
    </div>
  )
}

function Seal({ e }: { e: SealEntry }) {
  return (
    <li className="flex flex-col items-center text-center">
      {e.visited ? (
        <StampSvg d={designFor(e)} className={`size-24 ${e.sacred ? 'text-sacred' : 'text-text'}`} />
      ) : (
        <EmptySlot className="size-24 text-muted/40" />
      )}
      <p className={`mt-2 line-clamp-2 text-xs leading-snug ${e.visited ? 'text-text' : 'text-muted'}`}>{e.place.name}</p>
      <p className="sr-only">{e.visited ? `Seal earned for ${e.listName}${e.date ? `, first visited ${e.date}` : ''}` : 'Not visited yet'}</p>
    </li>
  )
}

export default function SealBookPage() {
  const { sections, isPending, isError } = useSealBook()
  const entries = sections?.flatMap((s) => s.entries) ?? []
  const earned = entries.filter((e) => e.visited)

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl">Seal Book</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Every site you visit on a followed Hot List earns a seal.
            {sections && ` ${earned.length} of ${entries.length} earned.`}
          </p>
        </div>
        {earned.length > 0 && <PosterButton entries={earned} total={entries.length} />}
      </div>

      {isError ? (
        <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load your Seal Book. Try reloading.</p>
      ) : isPending || !sections ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : sections.length === 0 ? (
        <div className="card mt-8 rounded-2xl p-6 text-sm text-muted">
          Follow a Hot List on <Link to="/hot-lists?tab=hot-lists" className={linkClass}>My Lists</Link> and its sites will appear here as empty slots, ready to be stamped.
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {sections.map((s) => (
            <section key={s.id} aria-labelledby={`seal-${s.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id={`seal-${s.id}`} className="font-display text-2xl">
                  <Link to={`/hot-lists/${s.slug}`} className="rounded outline-none hover:underline focus-visible:ring-2 focus-visible:ring-visited">{s.name}</Link>
                </h2>
                <p className="text-sm text-muted tabular-nums">
                  {s.entries.filter((e) => e.visited).length} of {s.entries.length}
                </p>
              </div>
              <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6">
                {s.entries.map((e) => <Seal key={e.key} e={e} />)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
