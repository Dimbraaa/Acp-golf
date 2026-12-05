// Service worker : met l'app en cache pour un fonctionnement 100 % hors ligne.
// Après chaque modification des fichiers, incrémenter CACHE (acp-v2, acp-v3…)
// pour que les téléphones récupèrent la nouvelle version.
const CACHE = 'acp-v9';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './logo.svg'
];

self.addEventListener('install', (e) => {
  // cache: 'reload' : on télécharge les fichiers depuis le serveur, sans passer par le cache HTTP du navigateur,
  // pour ne pas enregistrer une ancienne version dans le nouveau cache.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Répond à l'app qui demande la version installée (affichée en bas de l'accueil)
self.addEventListener('message', (e) => {
  if (e.data === 'version' && e.ports && e.ports[0]) e.ports[0].postMessage(CACHE);
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
