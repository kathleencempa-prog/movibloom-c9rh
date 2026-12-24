/* movibloom offline helper.
   Change CACHE (e.g. mb-v2, mb-v3...) every time you publish a new version. */
const CACHE = 'mb-v65';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './icons/water.png', './icons/protein.png', './icons/calories.png', './icons/health.jpg', './icons/body.jpg', './icons/wo-default.jpg', './icons/wo-next.jpg', './icons/wo-on.jpg', './icons/wo-done.jpg', './icons/wo-goal.jpg', './icons/wo-rest.jpg', './icons/supplements.png',
  './icons/menstrual.png', './icons/follicular.png', './icons/ovulation.png', './icons/luteal.png', './icons/sl-rested.jpg', './icons/sl-fair.jpg', './icons/sl-low.jpg', './icons/sl-woke.jpg', './icons/sl-day.jpg', './icons/sl-afternoon.jpg', './icons/sl-evening.jpg', './icons/sl-bed.jpg', './icons/sl-mask.jpg', './icons/sl-list.jpg', './icons/sl-goal.jpg',
  './icons/mzf.jpg', './icons/mzf-m.png', './icons/mzb.jpg', './icons/mzb-m.png'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the phone's 10-minute saved copy, so a new version is really new.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // The app page: try the internet first so updates show up, fall back to the saved copy offline.
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith(
      // no-cache: always ask the site whether the page changed (a quick check) instead of using a saved copy.
      fetch(new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Fonts and icons: use the saved copy, refresh it in the background.
  const sameSite = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameSite && !fonts) return;
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
