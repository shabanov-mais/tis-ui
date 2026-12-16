// TİS Service Worker
// Məqsəd: browser (Windows) bildirişlərini göstərmək və klikləyəndə
// tətbiqi önə gətirmək. Push dinləyicisi gələcəkdə Web Push əlavə
// olunanda da işləyəcək { title, body, tag, url } payload formatı ilə.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            try {
              await client.navigate(url);
            } catch {
              // navigate dəstəklənmirsə fokus kifayətdir
            }
          }
          return;
        }
      }

      await self.clients.openWindow(url);
    })(),
  );
});

self.addEventListener("push", (event) => {
  let payload = { title: "TİS", body: "Yeni bildirişiniz var", tag: undefined, url: "/" };

  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    // JSON olmayan payload: default mətn istifadə olunur
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/tis-icon.png",
      tag: payload.tag,
      data: { url: payload.url || "/" },
    }),
  );
});
