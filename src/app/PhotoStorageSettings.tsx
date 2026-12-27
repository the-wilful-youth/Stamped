import { useState } from 'react'
import { DRIVE_FILE_SCOPE, DRIVE_FOLDER_NAME, getDriveToken, isDriveEnabled, setDriveEnabled } from '../lib/gdrive'
import { supabase } from '../lib/supabase'
import { setResizeOriginals, shouldResizeOriginals } from '../lib/thumbs'

/** Opt-in storage saver (2400px WebP originals) plus hybrid Google Drive (`drive.file`) connection. */
export default function PhotoStorageSettings() {
  const [resize, setResize] = useState(() => shouldResizeOriginals())
  const [driveOn, setDriveOn] = useState(() => isDriveEnabled())
  const [hasToken, setHasToken] = useState(() => getDriveToken() !== null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const toggle = () => {
    const next = !resize
    setResize(next)
    setResizeOriginals(next)
  }

  const connectDrive = async () => {
    setError('')
    setBusy(true)
    setDriveEnabled(true)
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: DRIVE_FILE_SCOPE,
        redirectTo: `${window.location.origin}/settings`,
        queryParams: { access_type: 'online', prompt: 'consent' },
      },
    })
    if (oauthErr) {
      setBusy(false)
      setError(`Couldn't connect Google Drive: ${oauthErr.message}`)
    }
  }

  const disconnectDrive = () => {
    setDriveEnabled(false)
    setDriveOn(false)
    setHasToken(false)
    setError('')
  }

  return (
    <section aria-labelledby="photo-storage-title" className="card mt-6 rounded-2xl p-6">
      <h2 id="photo-storage-title" className="text-sm font-medium text-muted">Photo uploads</h2>

      <div className="mt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-text">
              Google Drive originals{' '}
              {driveOn && hasToken && (
                <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-visited/15 px-2 py-0.5 text-[11px] font-medium text-visited">
                  Connected
                </span>
              )}
              {driveOn && !hasToken && (
                <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-sacred/15 px-2 py-0.5 text-[11px] font-medium text-sacred">
                  Reconnect needed
                </span>
              )}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Keep full camera originals in your own <span className="text-text">{DRIVE_FOLDER_NAME}</span> folder while Supabase stores only tiny gallery thumbnails. Uses only the narrow <code className="text-text">drive.file</code> scope (Stamped can never see your other Drive files).
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {driveOn && hasToken ? (
              <button
                type="button"
                onClick={disconnectDrive}
                className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited"
              >
                Disconnect
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={connectDrive}
                  className="rounded-lg bg-visited px-3 py-1.5 text-xs font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60"
                >
                  {busy ? 'Redirecting…' : driveOn ? 'Reconnect Drive' : 'Connect Google Drive'}
                </button>
                {driveOn && (
                  <button
                    type="button"
                    onClick={disconnectDrive}
                    className="rounded-lg px-3 py-1.5 text-xs text-muted shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited"
                  >
                    Turn off
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {error && <p role="alert" className="mt-2 text-xs text-wishlist">{error}</p>}
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-line pt-4">
        <input
          type="checkbox"
          checked={resize}
          onChange={toggle}
          className="mt-0.5 size-4 accent-[var(--color-visited)]"
        />
        <span>
          <span className="block text-sm text-text">Resize Supabase originals to 2400px WebP</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            When uploading to Supabase instead of Google Drive, this stretches the free 1 GB roughly 5–10× further. EXIF location, capture date, and duplicate checks still run on the untouched camera file.
          </span>
        </span>
      </label>
    </section>
  )
}
