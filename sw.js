/* Digital Quranic Finger — offline helper (service worker)
   1. On install: save the app "shell" (page, Qur'an data, fonts, pictures) so the app opens without internet.
   2. Every other file from this site (the recitation MP3s) is saved the first time it plays,
      so a surah listened to once works offline afterwards — and nobody downloads 43 MB on day one.
   3. Change VERSION whenever you upload a new index.html or data file, so phones fetch the new copy. */
const VERSION = 'dqf-ssg-v8';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'data/quran.json',
  'fonts/ScheherazadeNew.woff2', 'fonts/ScheherazadeNew-Bold.woff2', 'fonts/Ruwudu-Bold.woff2', 'fonts/KFGQPC-Warsh.woff2',
  'img/icon-192.png', 'img/icon-512.png', 'img/logo-full.png', 'img/ais-badge.png', 'img/sponsor.jpg',
  'audio/bas.mp3', 'audio/w/bas.mp3'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {            // delete caches from older versions
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // only our own files
  const isPage = req.mode === 'navigate' || req.url.endsWith('/index.html') || req.url.endsWith('.json');
  if (isPage) {
    // page + data: try the internet first (to get updates), fall back to the saved copy when offline
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // audio, fonts, pictures: use the saved copy if we have it, otherwise download and save it
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
