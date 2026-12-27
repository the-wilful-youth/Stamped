import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useSession } from '../../app/session'
import { buildExportZip, LARGE_EXPORT_BYTES, loadExportData, type ExportData } from './export'

type State =
  | { kind: 'idle'; note?: string }
  | { kind: 'working'; progress: string }
  | { kind: 'confirm'; data: ExportData }
  | { kind: 'error'; message: string }

const button = 'rounded-lg bg-elevated px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors'
const mb = (bytes: number) => `${(bytes / 1024 ** 2).toLocaleString('en-IN', { maximumFractionDigits: 0 })} MB`

function save(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `stamped-export-${new Date().toISOString().slice(0, 10)}.zip`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000) // give the browser time to start the download
}

export default function ExportSection() {
  const userId = useSession().user.id
  const qc = useQueryClient()
  const [state, setState] = useState<State>({ kind: 'idle' })
  const abort = useRef<AbortController | null>(null)

  const run = async (data?: ExportData) => {
    const ctrl = new AbortController()
    abort.current = ctrl
    const progress = (p: string) => setState({ kind: 'working', progress: p })
    try {
      if (!data) {
        progress('Fetching your data')
        data = await loadExportData(ctrl.signal)
        if (data.photoBytes > LARGE_EXPORT_BYTES) return setState({ kind: 'confirm', data })
      }
      const blob = await buildExportZip(userId, data, ctrl.signal, progress)
      save(blob)
      // Feeds the backup reminder. Best effort: the download has already started, so a failure here (or a
      // database without migration 0016) must not turn into an export error.
      void supabase.from('profiles').upsert({ last_export_at: new Date().toISOString() }, { onConflict: 'user_id' })
        .then(() => qc.invalidateQueries({ queryKey: ['last-export'] }))
      setState({ kind: 'idle', note: `Download started (${mb(blob.size)}). The ZIP's manifest.json lists any photos that couldn't be included.` })
    } catch (e) {
      if (ctrl.signal.aborted) setState({ kind: 'idle', note: 'Export cancelled.' })
      else setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }

  return (
    <section aria-labelledby="export" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="export" className="text-sm font-medium text-muted">Your data</h2>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        One ZIP with everything you've saved: <span className="text-text">data.json</span>, a CSV per table, your original photos and a manifest.
      </p>

      {state.kind === 'confirm' ? (
        <div className="mt-4 rounded-lg bg-elevated p-4 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <p className="text-sm text-text">This export is about {mb(state.data.photoBytes)} of photos. It's built in your browser's memory, so it may take a while or fail on a phone.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className={button} onClick={() => run(state.data)}>Download anyway</button>
            <button type="button" className="rounded-lg px-3.5 py-2 text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited" onClick={() => setState({ kind: 'idle' })}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-3">
          {state.kind === 'working' ? (
            <button type="button" className={button} onClick={() => abort.current?.abort()}>Cancel export</button>
          ) : (
            <button type="button" className={button} onClick={() => run()}>Download my data</button>
          )}
        </div>
      )}

      <p aria-live="polite" className="mt-3 text-sm text-muted tabular-nums">
        {state.kind === 'working' ? state.progress : state.kind === 'idle' ? state.note : ''}
      </p>
      {state.kind === 'error' && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't build the export: {state.message}</p>}
    </section>
  )
}
