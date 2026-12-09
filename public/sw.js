self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const body = typeof payload.body === "string" && payload.body
    ? payload.body
    : "Es hora de tu recordatorio en Mi Salud";
  const options = {
    body,
    icon: "/icons/192",
    badge: "/icons/192",
    data: {
      url: typeof payload.url === "string" ? payload.url : "/notificaciones",
      takeUrl: typeof payload.takeUrl === "string" ? payload.takeUrl : null,
    },
    actions: Array.isArray(payload.actions) ? payload.actions : [],
  };
  event.waitUntil(self.registration.showNotification("Mi Salud", options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const destination = event.action === "marcar-tomada" && data.takeUrl ? data.takeUrl : data.url;
  const path = typeof destination === "string" && destination.startsWith("/") && !destination.startsWith("//")
    ? destination
    : "/notificaciones";
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const client = windows.find((windowClient) => new URL(windowClient.url).origin === self.location.origin);
      if (client) {
        if ("navigate" in client) client.navigate(url);
        return client.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
