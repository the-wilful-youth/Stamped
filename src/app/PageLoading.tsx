import { useEffect, useState } from 'react'

/** Quiet loading state. Waits 300 ms before appearing, so fast loads don't flash anything. */
export default function PageLoading() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 300)
    return () => clearTimeout(t)
  }, [])
  return (
    <div role="status" className="grid h-full place-items-center p-6">
      {show ? (
        <span className="flex items-center gap-2.5 text-sm text-muted">
          <span aria-hidden className="size-1.5 rotate-45 bg-visited motion-safe:animate-pulse" />
          Loading…
        </span>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  )
}
