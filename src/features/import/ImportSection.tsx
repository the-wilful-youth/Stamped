import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useDestinations } from '../constellation/queries'
import { toCsv } from '../stats/csv'
import { classify, MAX_BYTES, MAX_ROWS, parseImport, TEMPLATE, type ImportRow, type Match, type RowError } from './parse'

type Result = { row: ImportRow; error: string | null }
type State =
  | { kind: 'idle'; error?: string }
  | { kind: 'preview'; file: string; rows: ImportRow[]; matches: Match[]; errors: RowError[]; selected: Set<number> }
  | { kind: 'importing'; done: number; total: number }
  | { kind: 'done'; results: Result[]; cancelled: boolean }

const button = 'rounded-lg bg-elevated px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors disabled:opacity-50'
const quiet = 'rounded-lg px-3.5 py-2 text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited'
const link = 'rounded underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited'
const check = 'accent-[var(--color-visited)] outline-none focus-visible:ring-2 focus-visible:ring-visited'
const n = (x: number) => x.toLocaleString('en-IN')

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const matchLabel = (m: Match) =>
  m.kind === 'new' ? 'New' : m.kind === 'existing' ? `Already on your map (within 200 m of ${m.name})` : `Duplicate in file (row ${m.row})`

export default function ImportSection() {
  const qc = useQueryClient()
  const destinations = useDestinations()
  const [state, setState] = useState<State>({ kind: 'idle' })
  const cancel = useRef(false)
  const input = useRef<HTMLInputElement>(null)

  const choose = async (file: File | undefined) => {
    if (input.current) input.current.value = '' // lets the same file be picked again
    if (!file) return
    if (file.size > MAX_BYTES) return setState({ kind: 'idle', error: 'That file is over 5 MB. Split it into smaller files.' })
    const { rows, errors, fatal } = parseImport(await file.text(), new Date().toLocaleDateString('en-CA'))
    if (fatal) return setState({ kind: 'idle', error: fatal })
    const matches = classify(rows, destinations.data ?? [])
    const selected = new Set(rows.flatMap((r, i) => (matches[i].kind === 'new' ? [r.row] : [])))
    setState({ kind: 'preview', file: file.name, rows, matches, errors, selected })
  }

  const run = async (rows: ImportRow[]) => {
    cancel.current = false
    const results: Result[] = []
    for (const row of rows) {
      if (cancel.current) break
      setState({ kind: 'importing', done: results.length, total: rows.length })
      const { error } = await supabase.rpc('import_place', {
        p_name: row.name,
        p_region: row.region,
        p_country_code: row.countryCode,
        p_lat: row.lat,
        p_lon: row.lon,
        p_status: row.status,
        p_visit_date: row.date,
        p_precision: row.precision,
      })
      results.push({ row, error: error?.message ?? null })
    }
    await qc.invalidateQueries({ queryKey: ['destinations'] })
    setState({ kind: 'done', results, cancelled: results.length < rows.length })
  }

  return (
    <section aria-labelledby="import" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="import" className="text-sm font-medium text-muted">Import places</h2>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        Add up to {n(MAX_ROWS)} places from a CSV file with <span className="text-text">name</span>, <span className="text-text">lat</span>,{' '}
        <span className="text-text">lon</span> and <span className="text-text">country</span> (2-letter code), plus optional region, date and status. You'll
        see a preview first; nothing is saved until you confirm.{' '}
        <button type="button" className={link} onClick={() => download('stamped-import-template.csv', TEMPLATE)}>Download template</button>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Google Takeout and Timeline exports can't be read directly (Timeline data moved onto phones in 2024). Convert them to CSV first.
      </p>

      {state.kind === 'idle' && (
        <div className="mt-4">
          <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => choose(e.target.files?.[0])} />
          {/* duplicate check needs the user's places, so wait for them */}
          <button type="button" className={button} disabled={!destinations.data} onClick={() => input.current?.click()}>
            Choose CSV file
          </button>
          {destinations.isError && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load your places to check for duplicates. Reload to try again.</p>}
          {state.error && <p role="alert" className="mt-3 text-sm text-wishlist">{state.error}</p>}
        </div>
      )}

      {state.kind === 'preview' && <Preview state={state} setState={setState} onConfirm={run} />}

      {state.kind === 'importing' && (
        <div className="mt-4 flex items-center gap-3">
          <button type="button" className={button} onClick={() => (cancel.current = true)}>Cancel import</button>
        </div>
      )}
      <p aria-live="polite" className="mt-3 text-sm text-muted tabular-nums">
        {state.kind === 'importing' ? `Importing ${n(state.done + 1)} of ${n(state.total)}` : ''}
      </p>

      {state.kind === 'done' && <Report results={state.results} cancelled={state.cancelled} onReset={() => setState({ kind: 'idle' })} />}
    </section>
  )
}

function Preview({ state, setState, onConfirm }: { state: Extract<State, { kind: 'preview' }>; setState: (s: State) => void; onConfirm: (rows: ImportRow[]) => void }) {
  const { rows, matches, errors, selected } = state
  const count = (k: Match['kind']) => matches.filter((m) => m.kind === k).length
  const summary = [
    `${n(count('new'))} new`,
    `${n(count('existing'))} already on your map`,
    count('duplicate') && `${n(count('duplicate'))} duplicate in file`,
    `${n(errors.length)} error${errors.length === 1 ? '' : 's'}`,
  ].filter(Boolean).join(', ')
  const chosen = useMemo(() => rows.filter((r) => selected.has(r.row)), [rows, selected])
  const select = (next: Set<number>) => setState({ ...state, selected: next })
  const toggle = (row: number) => {
    const next = new Set(selected)
    if (!next.delete(row)) next.add(row)
    select(next)
  }

  return (
    <div className="mt-4">
      <p className="text-sm text-text">
        <span className="text-muted">{state.file}:</span> {summary}.
      </p>

      {rows.length > 0 && (
        <>
          <div className="mt-3 flex gap-2 text-xs">
            <button type="button" className={quiet} onClick={() => select(new Set(rows.map((r) => r.row)))}>Select all</button>
            <button type="button" className={quiet} onClick={() => select(new Set())}>Select none</button>
          </div>
          <div className="mt-2 max-h-96 overflow-auto rounded-lg shadow-[inset_0_0_0_1px_var(--color-line)]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Rows to import</caption>
              <thead className="sticky top-0 bg-elevated text-xs text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-normal"><span className="sr-only">Include</span></th>
                  <th scope="col" className="px-3 py-2 font-normal">Row</th>
                  <th scope="col" className="px-3 py-2 font-normal">Place</th>
                  <th scope="col" className="px-3 py-2 font-normal">Visit</th>
                  <th scope="col" className="px-3 py-2 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.row} className="border-t border-line align-top">
                    <td className="px-3 py-2">
                      <input type="checkbox" className={check} checked={selected.has(r.row)} onChange={() => toggle(r.row)} aria-label={`Include ${r.name} (row ${r.row})`} />
                    </td>
                    <td className="px-3 py-2 text-muted tabular-nums">{r.row}</td>
                    <td className="px-3 py-2">
                      <span className="block text-text">{r.name}</span>
                      <span className="block text-xs text-muted">{[r.region, r.countryCode].filter(Boolean).join(', ')}</span>
                    </td>
                    <td className="px-3 py-2 text-muted tabular-nums">{r.status === 'wishlist' ? 'Wishlist' : r.date ? r.date.slice(0, r.precision === 'year' ? 4 : r.precision === 'month' ? 7 : 10) : 'Visited'}</td>
                    <td className={`px-3 py-2 text-xs ${matches[i].kind === 'new' ? 'text-visited' : 'text-muted'}`}>{matchLabel(matches[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {errors.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer rounded text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
            {n(errors.length)} row{errors.length === 1 ? '' : 's'} will be skipped
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            {errors.map((e) => (
              <li key={e.row}>Row {e.row}: {e.message}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-4 flex gap-2">
        <button type="button" className={button} disabled={chosen.length === 0} onClick={() => onConfirm(chosen)}>
          Import {n(chosen.length)} place{chosen.length === 1 ? '' : 's'}
        </button>
        <button type="button" className={quiet} onClick={() => setState({ kind: 'idle' })}>Cancel</button>
      </div>
    </div>
  )
}

function Report({ results, cancelled, onReset }: { results: Result[]; cancelled: boolean; onReset: () => void }) {
  const failed = results.filter((r) => r.error)
  const saved = results.length - failed.length
  const csv = () =>
    toCsv(results.map(({ row, error }) => ({ row: row.row, name: row.name, lat: row.lat, lon: row.lon, country: row.countryCode, result: error ? 'failed' : 'saved', error })))
  return (
    <div className="mt-2">
      <p className="text-sm text-text">
        {cancelled ? 'Import cancelled. ' : ''}Saved {n(saved)} place{saved === 1 ? '' : 's'}
        {failed.length > 0 && `; ${n(failed.length)} failed`}.
      </p>
      {failed.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-xs text-wishlist">
          {failed.slice(0, 10).map(({ row, error }) => (
            <li key={row.row}>Row {row.row} ({row.name}): {error}</li>
          ))}
          {failed.length > 10 && <li>and {n(failed.length - 10)} more in the report</li>}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        {results.length > 0 && <button type="button" className={button} onClick={() => download('stamped-import-report.csv', csv())}>Download report</button>}
        <button type="button" className={quiet} onClick={onReset}>Import another file</button>
      </div>
    </div>
  )
}
