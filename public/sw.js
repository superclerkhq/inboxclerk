// Shows Inboxclerk's notices, which a page can't do itself on Android. A click on one brings its tab back.
self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: "window" })
      .then((tabs) => (tabs[0] ? tabs[0].focus() : self.clients.openWindow("/"))),
  )
})
