import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { bucket, photoPath } from '../features/memories/queries'

const CONFIRM_WORD = 'delete'

/** Removes photo files first (Storage can't be cleared from SQL), then the login, which cascades to every row. */
async function deleteAccount(userId: string, onProgress: (msg: string) => void) {
  for (;;) {
    // Each pass removes up to 300 photos' files, then their rows, so a retry after a failure only redoes what's left.
    const { data, error } = await supabase.from('photos').select('id, original_ext').limit(300)
    if (error) throw error
    if (data.length === 0) break
    onProgress(`Removing photos (${data.length})…`)
    const paths = data.flatMap((r) =>
      (['original', '400', '1600'] as const).map((f) => photoPath({ id: r.id as string, userId, originalExt: r.original_ext as string }, f)),
    )
    const removed = await bucket().remove(paths)
    if (removed.error) throw removed.error
    const rows = await supabase.from('photos').delete().in('id', data.map((r) => r.id))
    if (rows.error) throw rows.error
  }
  onProgress('Deleting account…')
  const { error } = await supabase.rpc('delete_my_account')
  if (error) throw error
  await supabase.auth.signOut({ scope: 'local' }) // the server session is already gone with the user
}

export default function DeleteAccount({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [progress, setProgress] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async () => {
    setError(null)
    try {
      await deleteAccount(userId, setProgress)
    } catch (e) {
      setProgress(null)
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section aria-labelledby="delete-account" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="delete-account" className="text-xs font-medium uppercase tracking-wider text-muted">Delete account</h2>
      <p className="mt-3 text-sm text-muted">
        Permanently removes your login, every place, visit, journey and memory, and all your photos. This can't be undone, so download your data first if you
        want a copy.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-4 rounded-lg px-3.5 py-2 text-sm text-wishlist shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-wishlist/10 focus-visible:ring-2 focus-visible:ring-visited">
          Delete my account…
        </button>
      ) : (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim().toLowerCase() === CONFIRM_WORD) void run()
          }}
        >
          <label className="block text-sm">
            <span className="text-muted">Type “{CONFIRM_WORD}” to confirm</span>
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={progress !== null}
              autoComplete="off"
              className="mt-1.5 block w-full max-w-xs rounded-lg bg-elevated px-3 py-2 text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none focus-visible:ring-2 focus-visible:ring-visited"
            />
          </label>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={typed.trim().toLowerCase() !== CONFIRM_WORD || progress !== null} className="rounded-lg bg-wishlist px-3.5 py-2 text-sm font-medium text-bg outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-50">
              Delete everything
            </button>
            <button type="button" disabled={progress !== null} onClick={() => { setOpen(false); setTyped('') }} className="rounded-lg px-3.5 py-2 text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
              Cancel
            </button>
          </div>
        </form>
      )}
      <p aria-live="polite" className={progress ? 'mt-3 text-sm text-muted' : 'sr-only'}>{progress}</p>
      {error && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't finish deleting: {error}. Some data may already be gone; trying again removes the rest.</p>}
    </section>
  )
}
