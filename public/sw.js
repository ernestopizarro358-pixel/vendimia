// Service worker de Vendimia: permite abrir la app y grabar sin señal.
// - Páginas: red primero (3 s), si no hay señal se usa la copia guardada.
// - Archivos de la app (/_next/static): se guardan la primera vez y se sirven desde el teléfono.
// - /api/*: nunca se cachea (la app guarda los audios en su propia cola).
const VERSION = "vendimia-v2";
const PAGINAS = ["/", "/grabar", "/entrar", "/bienvenida", "/dashboard", "/informes", "/registros", "/finca"];
const BASICOS = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

async function precargar() {
  const cache = await caches.open(VERSION);
  await cache.addAll(BASICOS).catch(() => {});
  for (const ruta of PAGINAS) {
    try {
      const r = await fetch(ruta, { credentials: "same-origin" });
      if (!r.ok) continue;
      await cache.put(ruta, r.clone());
      // Guarda también los JS/CSS que usa cada página, para que funcione sin señal.
      const html = await r.text();
      const recursos = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
      await Promise.all([...new Set(recursos)].map((u) => cache.add(u).catch(() => {})));
    } catch {}
  }
}

self.addEventListener("install", (e) => {
  e.waitUntil(precargar().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

function conTimeout(promesa, ms) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error("timeout")), ms);
    promesa.then((v) => { clearTimeout(t); res(v); }, (err) => { clearTimeout(t); rej(err); });
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        try {
          const r = await conTimeout(fetch(req), 3000);
          if (r.ok) cache.put(url.pathname, r.clone());
          return r;
        } catch {
          const guardada =
            (await cache.match(url.pathname)) ||
            (url.pathname.startsWith("/informe/") ? await cache.match("/informes") : null) ||
            (await cache.match("/grabar")) ||
            (await cache.match("/"));
          return guardada || new Response("Sin conexión", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
        }
      })()
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || BASICOS.includes(url.pathname)) {
    e.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const r = await fetch(req);
        if (r.ok) cache.put(req, r.clone());
        return r;
      })
    );
    return;
  }

  // Resto (componentes RSC, imágenes): red, y si falla, lo guardado.
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      try {
        const r = await fetch(req);
        if (r.ok) cache.put(req, r.clone());
        return r;
      } catch {
        return (await cache.match(req)) || Response.error();
      }
    })
  );
});
