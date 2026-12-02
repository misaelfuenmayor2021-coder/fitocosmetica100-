const CACHE_NAME = "fitocosmetica-offline-v28.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./operaciones.html",
  "./perfumeria.html",
  "./fitocosmetica.html",
  "./alimentos.html",
  "./multirrubro-fitocuotas.html",
  "./construccion-inmobiliaria.html",
  "./agencia-digital.html",
  "./aliados-clientes.html",
  "./proveedores.html",
  "./cerebro-master.html",
  "./js_core-fito.js"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        APP_SHELL.map((url) =>
          fetch(url, { cache: "no-cache" })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // No interceptar llamadas en tiempo real a Firebase RTDB ni APIs cambiarias
  if (
    url.hostname.includes("firebaseio.com") ||
    url.hostname.includes("googleapis.com") ||
    url.hostname.includes("dolarapi.com") ||
    url.hostname.includes("pydolarve.org")
  ) {
    return;
  }

  // Estrategia Network-First con respaldo inmediato a caché local (ideal para calle sin señal)
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && url.origin === self.location.origin) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") {
            return caches.match("./operaciones.html") || caches.match("./index.html");
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        });
      })
  );
});
