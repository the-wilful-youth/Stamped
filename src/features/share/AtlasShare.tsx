import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { newToken } from '../../lib/shareToken'
import { card, field, primaryBtn, quietBtn, sectionTitle } from '../trips/ui'

const key = ['atlas-share']

/** Opt-in public atlas link: off until the owner makes one, one live link at a time, revocable. */
export default function AtlasShare() {
  const qc = useQueryClient()
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const live = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('atlas_shares').select('id, created_at').is('revoked_at', null).maybeSingle()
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
  const copy = () => link && navigator.clipboard.writeText(link).then(() => setCopied(true), () => setCopied(false))
  const failed = create.error ?? revoke.error

  return (
    <section aria-labelledby="atlas-share" className={`mt-6 ${card}`}>
      <h2 id="atlas-share" className={sectionTitle}>Public atlas link</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Anyone with the link can see the name, region, country and map location of every place you've visited, and how far you are through each Hot List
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
