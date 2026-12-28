// Must match public/share-target-sw.js, which stashes files shared from the phone's share sheet here.
const CACHE = 'stamped-share-target'

/** Files waiting from a Web Share Target POST, removed as they're taken. Empty where there's no Cache API or nothing shared. */
export function takeSharedFiles(): Promise<File[]> {
  // One read at a time, so a double-mounted effect (StrictMode) can't take the same files twice.
  return (taking ??= take().finally(() => (taking = null)))
}
let taking: Promise<File[]> | null = null

async function take(): Promise<File[]> {
  if (!('caches' in window) || !(await caches.has(CACHE))) return []
  const cache = await caches.open(CACHE)
  const files: File[] = []
  for (const req of await cache.keys()) {
    const res = await cache.match(req)
    if (res) files.push(new File([await res.blob()], decodeURIComponent(res.headers.get('x-name') ?? 'shared-photo'), { type: res.headers.get('content-type') ?? '' }))
  }
  await caches.delete(CACHE)
  return files
}
