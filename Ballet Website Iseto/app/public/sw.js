self.addEventListener('push', function(event) {
  let data = { title: 'Dance Studio Spark', body: 'Имате ново известие за балетна репетиция!' };
  
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: 'Dance Studio Spark', body: event.data.text() };
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/images/logo-badge.png',
    badge: data.badge || '/images/logo-badge.png',
    vibrate: [100, 50, 100],
    data: data.data || { url: '/profile' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  let targetUrl = '/profile';
  if (event.notification.data && event.notification.data.url) {
    targetUrl = event.notification.data.url;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(function(clientList) {
      for (let i = 0; i < clientList.length; i++) {
        let client = clientList[i];
        if (client.url.endsWith(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
