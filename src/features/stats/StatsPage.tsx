import { useState } from 'react'
import { Link } from 'react-router'
import { useStats, type StatsData } from './queries'
import { drawPassportCard } from './passportCard'
import TravelStats from './TravelStats'
import DistanceStats from './DistanceStats'
import TagStats from './TagStats'
import StateMap from './StateMap'
import Milestones from './Milestones'
import PrintButton from '../../app/PrintButton'
import CircuitNudges from '../discovery/CircuitNudges'

const card = 'rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]'
const heading = 'text-sm font-medium text-muted'
const n = (x: number) => x.toLocaleString('en-IN')

function Tile({ value, label, definition }: { value: number; label: string; definition: string }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <p className="font-display text-4xl tabular-nums">{n(value)}</p>
      <p className="mt-1 text-sm font-medium text-text">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{definition}</p>
    </div>
  )
}

/** A labelled horizontal bar; the value is always printed, so length is never the only cue. */
function Bar({ label, value, max, text, tone = 'bg-visited' }: { label: string; value: number; max: number; text: string; tone?: string }) {
  return (
    <li className="grid grid-cols-[minmax(0,9rem)_1fr_6rem] items-center gap-3 text-sm">
      <span className="break-words tabular-nums text-text">{label}</span>
      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-elevated">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </span>
      <span className="text-right tabular-nums text-muted">{text}</span>
    </li>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Month × year matrix. A real table, and every non-zero cell prints its count, so shade is never the only cue. */
function CalendarHeatmap({ byMonth }: { byMonth: StatsData['byMonth'] }) {
  const years = Object.keys(byMonth).map(Number).sort((a, b) => b - a)
  const max = Math.max(0, ...years.flatMap((y) => byMonth[y]))
  return (
    <section aria-labelledby="calendar" className={`mt-6 ${card}`}>
      <h2 id="calendar" className={heading}>When you travel</h2>
      <p className="mt-1 text-xs text-muted">Visits dated to a day or month. Visits known only by year aren't shown here.</p>
      {years.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No visits dated to a month yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-xs tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="sr-only">Year</th>
                {MONTHS.map((m) => <th key={m} scope="col" className="font-normal text-muted">{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y}>
                  <th scope="row" className="pr-2 text-left font-normal text-muted">{y}</th>
                  {byMonth[y].map((c, m) => (
                    <td
                      key={m}
                      title={`${MONTHS[m]} ${y}: ${c} ${c === 1 ? 'visit' : 'visits'}`}
                      className="h-8 min-w-8 rounded text-center text-text"
                      style={{ background: c ? `color-mix(in oklab, var(--color-visited) ${25 + (75 * c) / max}%, transparent)` : 'var(--color-elevated)' }}
                    >
                      {c || <span className="sr-only">0</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Body({ s }: { s: StatsData }) {
  const maxYear = Math.max(0, ...s.byYear.map((y) => y.visits))
  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile value={s.uniqueVisited} label="Destinations visited" definition="Distinct places with at least one recorded visit. Returning to a place doesn't add to this." />
        <Tile value={s.totalVisits} label="Total visits" definition="Every recorded visit, including repeat trips to the same place." />
        <Tile value={s.indianStates} label="Indian states and UTs" definition="Distinct states or union territories in India where you've visited a place." />
        <Tile value={s.countries} label="Countries" definition="Distinct countries where you've visited at least one place." />
        <Tile value={s.planned} label="Planned" definition="Places on an active trip that you haven't visited yet. Not counted as visited." />
        <Tile value={s.wishlist} label="Wishlist" definition="Places saved to visit someday, not yet visited or planned. Not counted as visited." />
        <Tile value={s.photos} label="Photos" definition="Photos you've uploaded, whether or not they're linked to a place." />
        <Tile value={s.memories} label="Memories" definition="Written memories you've saved." />
      </div>

      <section aria-labelledby="by-year" className={`mt-6 ${card}`}>
        <h2 id="by-year" className={heading}>Visits by year</h2>
        <p className="mt-1 text-xs text-muted">Visits dated to a day, month or year count towards that year.</p>
        {s.byYear.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No dated visits yet.</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {s.byYear.map((y) => (
              <Bar key={y.year} label={String(y.year)} value={y.visits} max={maxYear} text={`${n(y.visits)} ${y.visits === 1 ? 'visit' : 'visits'}`} />
            ))}
          </ul>
        )}
        {s.undated > 0 && <p className="mt-4 border-t border-line pt-3 text-sm text-muted">Undated: <span className="tabular-nums text-text">{n(s.undated)}</span></p>}
      </section>

      <CalendarHeatmap byMonth={s.byMonth} />
      <StateMap visited={s.states} card={card} heading={heading} />

      <section aria-labelledby="lists" className={`mt-6 ${card}`}>
        <h2 id="lists" className={heading}>Hot List progress</h2>
        <p className="mt-1 text-xs text-muted">Sites on each list you follow that match a place you've visited.</p>
        {s.lists.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            You're not following any lists. <Link to="/hot-lists" className="rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited">Browse Hot Lists</Link>
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {s.lists.map((l) => (
              <Bar key={l.id} label={l.name} value={l.visited} max={l.total} text={`${n(l.visited)} of ${n(l.total)}`} tone="bg-sacred" />
            ))}
          </ul>
        )}
      </section>
      <CircuitNudges />
      <Milestones s={s} />
      <TravelStats />
      <DistanceStats highest={s.highest} />
      <TagStats />
    </>
  )
}

/** Saves a shareable PNG summary. Drawn in the browser; nothing leaves the device unless the user shares the file. */
function PassportButton({ s }: { s: StatsData }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const download = async () => {
    setState('busy')
    try {
      const url = URL.createObjectURL(await drawPassportCard(s))
      const a = document.createElement('a')
      a.href = url
      a.download = `stamped-passport-${new Date().toLocaleDateString('en-CA')}.png`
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
        {state === 'busy' ? 'Drawing…' : 'Download passport card'}
      </button>
      {state === 'failed' && <p role="alert" className="mt-1.5 text-xs text-wishlist">Couldn't create the image.</p>}
    </div>
  )
}

export default function StatsPage() {
  const { data, isPending, isError } = useStats()
  return (
    <div className="mx-auto max-w-4xl p-6 md:p-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">Statistics</h1>
        <div className="flex flex-wrap items-start gap-2">
          <PrintButton label="Print statistics" />
          {data && data.uniqueVisited > 0 && <PassportButton s={data} />}
        </div>
      </div>
      {isPending && <p className="mt-8 text-sm text-muted">Loading…</p>}
      {isError && <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load your statistics. Try reloading.</p>}
      {data && data.uniqueVisited + data.planned + data.wishlist === 0 && data.photos + data.memories === 0 ? (
        <div className={`mt-8 ${card}`}>
          <p className="text-sm font-medium text-text">Nothing to count yet</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Add a place you've visited on <Link to="/" className="rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited">My Constellation</Link> and your numbers will appear here.
          </p>
        </div>
      ) : (
        data && <Body s={data} />
      )}
    </div>
  )
}
