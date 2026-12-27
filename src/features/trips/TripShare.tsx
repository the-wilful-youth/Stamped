import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { field, primaryBtn, quietBtn, sectionTitle } from './ui'

const EXPIRY = { '7': '7 days', '30': '30 days', never: 'Never' } as const
type Expiry = keyof typeof EXPIRY
interface Share { id: string; created_at: string; expires_at: string | null }

const day = (iso: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))

/** 128 random bits, base64url. Only its SHA-256 is saved; the link itself is shown once and never stored. */
async function newToken() {
  const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
  return { token, hash: Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('') }
}

/** Opt-in, revocable read-only links to this one journey. */
export default function TripShare({ tripId }: { tripId: string }) {
  const qc = useQueryClient()
  const key = ['trips', tripId, 'shares']
  const [expiry, setExpiry] = useState<Expiry>('30')
  const [link, setLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const shares = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Share[]> => {
      const { data, error } = await supabase
        .from('trip_shares')
        .select('id, created_at, expires_at')
        .eq('trip_id', tripId)
        .is('revoked_at', null)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data.filter((s) => !s.expires_at || new Date(s.expires_at) > new Date()) // expired links already stopped working
    },
  })
  const create = useMutation({
    mutationFn: async (e: Expiry) => {
      const { token, hash } = await newToken()
      const expires_at = e === 'never' ? null : new Date(Date.now() + Number(e) * 86_400_000).toISOString()
      const { error } = await supabase.from('trip_shares').insert({ trip_id: tripId, token_hash: hash, expires_at })
      if (error) throw error
      return `${window.location.origin}/share/${token}`
    },
    onSuccess: (url) => {
      setLink(url)
      setCopied(false)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('trip_shares').update({ revoked_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  })
  const copy = () =>
    link &&
    navigator.clipboard.writeText(link).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  const failed = create.error ?? revoke.error

  return (
    <section aria-labelledby="share-title" className="mt-10 print:hidden">
      <h2 id="share-title" className={sectionTitle}>Share a read-only link</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Anyone with the link can see this journey's name, status and dates, and its stops in order (name, region, country, location on a map and planned
        date). They can't see your notes, visits, photos, other journeys or any other place, and they can't change anything. Nothing is shared until you
        make a link, and you can turn it off at any time.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-muted">
          Expires after
          <select value={expiry} onChange={(e) => setExpiry(e.target.value as Expiry)} className={field}>
            {Object.entries(EXPIRY).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </label>
        <button type="button" disabled={create.isPending} onClick={() => create.mutate(expiry)} className={primaryBtn}>
          {create.isPending ? 'Creating…' : 'Create link'}
        </button>
      </div>

      {link && (
        <div className="mt-4 rounded-lg bg-elevated p-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <div className="flex flex-wrap items-center gap-2">
            <input readOnly value={link} aria-label="Read-only link" onFocus={(e) => e.target.select()} className={`${field} min-w-0 flex-1 font-mono text-xs`} />
            <button type="button" onClick={copy} className={quietBtn}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
          <p className="mt-2 text-xs text-muted">Copy it now: for your privacy only a fingerprint is saved, so this link can't be shown again.</p>
        </div>
      )}

      {failed && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {failed.message}</p>}

      {shares.isError ? (
        <p role="alert" className="mt-4 text-sm text-wishlist">Couldn't load your links.</p>
      ) : shares.data && shares.data.length > 0 ? (
        <ul className="mt-4 space-y-1.5" aria-label="Active links">
          {shares.data.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-elevated px-3 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
              <span>
                Link created {day(s.created_at)}
                <span className="text-muted"> · {s.expires_at ? `expires ${day(s.expires_at)}` : 'no expiry'}</span>
              </span>
              <button type="button" disabled={revoke.isPending} onClick={() => revoke.mutate(s.id)} className={quietBtn}>Turn off</button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
