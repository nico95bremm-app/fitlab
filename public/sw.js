// Offline-Unterstützung: Seiten zuerst aus dem Netz (damit Updates ankommen), Dateien aus dem Speicher.
const CACHE = 'fitlab-__BUILD__';
const BASE = self.registration.scope;
const FILES = [/*FILES*/];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, ...FILES.map((f) => BASE + f)])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  // Die Vorschau unter /fitlab/vorschau/ hat ihren eigenen Offline-Speicher
  if (req.url.startsWith(BASE + 'vorschau/')) return;
  // Neue Artikel immer frisch aus dem Netz (die App speichert sie selbst für offline)
  if (new URL(req.url).pathname.endsWith('/news.json')) return;
  if (req.mode === 'navigate') {
    // Jede Seite der App ist dieselbe index.html (der Rest passiert in der App).
    // So gibt es nie die 404-Antwort von GitHub Pages bei Unterseiten.
    e.respondWith(
      fetch(BASE, { cache: 'no-cache' })
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE)),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
