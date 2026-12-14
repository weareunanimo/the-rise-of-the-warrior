"use strict";

const CACHE = "warrior-v20";
const SHELL = ["./", "index.html", "app.js", "plan.js", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png",
  "share.js", "vendor/jspdf.umd.min.js", "vendor/Anybody-Regular.ttf", "vendor/Anybody-Bold.ttf", "vendor/Anybody-Display.ttf"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // fontes: cache primeiro
  if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    event.respondWith(
      caches.match(req).then((hit) =>
        hit || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
      ),
    );
    return;
  }

  // arquivos do app: rede primeiro, cache se estiver sem internet
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: "no-cache" }) // sempre confere se há versão nova, sem usar o cache do navegador
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch { /* payload inválido */ }
  const title = data.title || "the rise of the warrior";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "Hora do treino.",
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      data: { url: data.url || "./" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "./", self.location.href);
  const dia = target.searchParams.get("dia");

  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of all) {
      if (new URL(client.url).pathname.startsWith(new URL("./", self.location.href).pathname)) {
        await client.focus();
        if (dia) client.postMessage({ type: "open-day", dia });
        return;
      }
    }
    await self.clients.openWindow(target.href);
  })());
});
