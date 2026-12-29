import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { newToken } from '../../lib/shareToken'
import { card, field, primaryBtn, quietBtn, sectionTitle } from '../trips/ui'

const key = ['atlas-share']
const HANDLE_RULE = '3 to 30 lowercase letters, numbers or single hyphens, not starting or ending with a hyphen.'

/** Opt-in public atlas link: off until the owner makes one, one live link at a time, revocable. */
export default function AtlasShare() {
  const qc = useQueryClient()
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const live = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('atlas_shares').select('id, created_at, handle').is('revoked_at', null).maybeSingle()
      // Until migration 0025 is pushed the table doesn't exist: show the section as "off".
      if (error && error.code !== 'PGRST205') throw error
      return data
    },
  })
  const create = useMutation({
    mutationFn: async () => {
      const { token, hash } = await newToken()
      const { error } = await supabase.from('atlas_shares').insert({ token_hash: hash })
      if (error) throw error
      return `${window.location.origin}/atlas/${token}`
    },
    onSuccess: (url) => {
      setLink(url)
      setCopied(false)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('atlas_shares').update({ revoked_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => setLink(null),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })
  const saveHandle = useMutation({
    mutationFn: async ({ id, handle }: { id: string; handle: string | null }) => {
      const { error } = await supabase.from('atlas_shares').update({ handle }).eq('id', id)
      if (error) throw new Error(error.code === '23505' ? 'That name is taken.' : error.code === '23514' ? HANDLE_RULE : error.message)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })
  const copy = () => link && navigator.clipboard.writeText(link).then(() => setCopied(true), () => setCopied(false))
  const failed = create.error ?? revoke.error ?? saveHandle.error

  return (
    <section aria-labelledby="atlas-share" className={`mt-6 ${card}`}>
      <h2 id="atlas-share" className={sectionTitle}>Public atlas link</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Anyone with the link can see the name, region, country and map location of every place you've visited (places you added yourself are shown to within about 1 km), and how far you are through each Hot List
        you follow. They can't see dates, notes, photos, tags, journeys, memories, your wishlist or planned places, and they can't change anything. Nothing
        is shared until you turn this on, and you can turn it off at any time.
      </p>

      {live.isError ? (
        <p role="alert" className="mt-4 text-sm text-wishlist">Couldn't load your link.</p>
      ) : live.data ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>On since {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(live.data.created_at))}</span>
          <button type="button" disabled={revoke.isPending} onClick={() => revoke.mutate(live.data!.id)} className={quietBtn}>Turn off</button>
        </div>
      ) : (
        <button type="button" disabled={live.isPending || create.isPending} onClick={() => create.mutate()} className={`mt-4 ${primaryBtn}`}>
          {create.isPending ? 'Creating…' : 'Create public link'}
        </button>
      )}

      {live.data && <HandleForm key={live.data.handle ?? ''} current={live.data.handle} busy={saveHandle.isPending} onSave={(handle) => saveHandle.mutate({ id: live.data!.id, handle })} />}

      {link && live.data && (
        <div className="mt-4 rounded-lg bg-elevated p-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <div className="flex flex-wrap items-center gap-2">
            <input readOnly value={link} aria-label="Public atlas link" onFocus={(e) => e.target.select()} className={`${field} min-w-0 flex-1 font-mono text-xs`} />
            <button type="button" onClick={copy} className={quietBtn}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
          <p className="mt-2 text-xs text-muted">Copy it now: only a fingerprint is saved, so this link can't be shown again. Lost it? Turn it off and make a new one.</p>
        </div>
      )}

      {failed && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {failed.message}</p>}
    </section>
  )
}

/** Optional /u/<handle> address. Guessable on purpose, so the copy says so. */
function HandleForm({ current, busy, onSave }: { current: string | null; busy: boolean; onSave: (handle: string | null) => void }) {
  const [value, setValue] = useState(current ?? '')
  const handle = value.trim().toLowerCase()
  const url = `${window.location.origin}/u/${current}`
  return (
    <form
      className="mt-5 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (handle && handle !== current) onSave(handle)
      }}
    >
      <label htmlFor="atlas-handle" className="text-sm font-medium">Custom link (optional)</label>
      <p id="atlas-handle-hint" className="mt-1 text-xs leading-relaxed text-muted">
        Easy to remember, and easy to guess: anyone who tries your name sees the same atlas as the secret link. {HANDLE_RULE} Turning the link off frees the name.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">/u/</span>
        <input id="atlas-handle" aria-describedby="atlas-handle-hint" value={value} onChange={(e) => setValue(e.target.value)} maxLength={30} autoComplete="off" spellCheck={false} className={`${field} min-w-0 flex-1`} />
        <button type="submit" disabled={busy || !handle || handle === current} className={quietBtn}>Save</button>
        {current && <button type="button" disabled={busy} onClick={() => onSave(null)} className={quietBtn}>Remove</button>}
      </div>
      {current && (
        <p className="mt-2 text-xs text-muted">
          Live at <a href={url} target="_blank" rel="noreferrer" className="font-mono text-text underline underline-offset-2">{url}</a>
        </p>
      )}
    </form>
  )
}
