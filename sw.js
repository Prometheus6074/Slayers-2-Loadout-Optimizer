// Icons: cache-first (their file names are ids, so they never change). Everything else: network-first, so a push shows up on the next load; the cache is only the offline fallback.
// shortcut: icons never revalidate, so bump C when you replace an icon's pixels under the same id.
const C = 's2lo-v3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(r);
    if (hit && u.pathname.includes('/icons/')) return hit;
    try { const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n; }
    catch (err) { if (hit) return hit; throw err; }
  }));
});
