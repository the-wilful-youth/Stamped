import { useState } from 'react'
import { setResizeOriginals, shouldResizeOriginals } from '../lib/thumbs'

/** Opt-in storage saver (2400px WebP originals) plus status note for hybrid Google Drive backup. */
export default function PhotoStorageSettings() {
  const [resize, setResize] = useState(() => shouldResizeOriginals())

  const toggle = () => {
    const next = !resize
    setResize(next)
    setResizeOriginals(next)
  }

  return (
    <section aria-labelledby="photo-storage-title" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="photo-storage-title" className="text-sm font-medium text-muted">Photo uploads</h2>
      <label className="mt-4 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={resize}
          onChange={toggle}
          className="mt-0.5 size-4 accent-[var(--color-visited)]"
        />
        <span>
          <span className="block text-sm text-text">Resize originals to 2400px WebP</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            Stretches Supabase's free 1 GB roughly 5–10× further. EXIF location, capture date, and duplicate checks still run on the untouched camera file before resizing.
          </span>
        </span>
      </label>
      <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
        Hybrid Google Drive originals (<code className="text-text">drive.file</code> scope) are prepared in the database schema (<code className="text-text">storage_provider</code>, <code className="text-text">drive_file_id</code>). Enable the Google Drive API and add <code className="text-text">drive.file</code> in Google Cloud Console when you're ready to connect your Drive.
      </p>
    </section>
  )
}
