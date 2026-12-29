const CACHE = "oraciones-v3-progreso";
const HOME = new URL("index.html", self.registration.scope).href;
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const page = await fetch(HOME,{cache:"reload"});
    if (!page.ok) throw new Error("No se pudo guardar la aplicación");
    await cache.put(HOME,page.clone());
    await cache.put(self.registration.scope,page);
    for (const file of ["apple-touch-icon.png","manifest.json"]) {
      try { await cache.add(new URL(file,self.registration.scope).href); } catch (_) {}
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("oraciones-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put(event.request,response.clone());
        return response;
      } catch (_) {
        return await cache.match(event.request) || await cache.match(HOME) || Response.error();
      }
    })());
  } else {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request,response.clone());
      return response;
    })());
  }
});
