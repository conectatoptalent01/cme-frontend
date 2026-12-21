/*
 * Service worker de CME.
 * No guarda en caché páginas ni datos de la API: la app siempre muestra información al día
 * y nunca deja datos de un usuario en el teléfono. Solo muestra una página sin conexión
 * cuando no hay internet al abrir una pantalla.
 */
const OFFLINE_CACHE = "cme-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE).then((cache) =>
      cache.addAll([OFFLINE_URL, "/icons/icon-192.png"])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== OFFLINE_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Solo navegaciones (abrir una pantalla). Todo lo demás va directo a la red.
  if (req.mode !== "navigate") return;
  event.respondWith(
    fetch(req).catch(() => caches.match(OFFLINE_URL))
  );
});
