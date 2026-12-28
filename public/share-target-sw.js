// Web Share Target (manifest share_target in vite.config.ts), loaded into the generated service worker via importScripts.
// Registered before Workbox's listeners, so it answers the share POST; Workbox only routes GETs. The Memories page reads
// the cache (src/features/memories/shared.ts) and uploads the files once the user is signed in.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'POST' || url.origin !== self.location.origin || url.pathname !== '/share-target') return
  event.respondWith(
    (async () => {
      try {
        const form = await event.request.formData()
        const cache = await caches.open('stamped-share-target')
        let i = 0
        for (const f of form.getAll('photos')) {
          if (!(f instanceof File)) continue
          const headers = { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name) }
          await cache.put(`/shared/${Date.now()}-${i++}`, new Response(f, { headers }))
        }
      } catch (e) {
        console.error('Share target failed', e)
      }
      return Response.redirect('/memories?shared=1#inbox', 303)
    })(),
  )
})
