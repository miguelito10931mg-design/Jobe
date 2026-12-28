// Jobe Restaurante v4.0 — actualización automática
// Con internet siempre trae la versión nueva del servidor; el caché
// solo se usa sin conexión. Así ya no se queda pegada una versión vieja.
const CACHE = "jobe-v4.0";
const ASSETS = ["./", "./index.html", "./styles.css", "./config.js", "./app.js", "./manifest.json", "./icon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting()) // entra en vigor sin esperar a cerrar todo
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()) // toma control de las pestañas abiertas
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // Firebase/QR van directo a la red
  // Red primero: si hay internet, versión fresca; si no, lo guardado.
  e.respondWith(
    fetch(e.request)
      .then(resp => {
        let copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return resp;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});
