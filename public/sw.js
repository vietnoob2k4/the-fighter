const CACHE_NAME = "multiverse-brawl-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./styles/base.css",
  "./styles/screens.css",
  "./styles/battle.css",
  "./styles/touch.css",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./src/main.js",
  "./src/core/audio.js",
  "./src/core/cheats.js",
  "./src/core/state.js",
  "./src/core/storage.js",
  "./src/engine/arenas.js",
  "./src/engine/combat.js",
  "./src/engine/mapObjects.js",
  "./src/engine/vfx.js",
  "./src/entities/fighter.js",
  "./src/input/input.js",
  "./src/input/touchControls.js",
  "./src/network/net.js",
  "./src/modes/battleRoyale.js",
  "./src/modes/bossRaid.js",
  "./src/ui/lobby.js",
  "./src/ui/modals.js",
  "./src/ui/select.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/ws") return;

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
