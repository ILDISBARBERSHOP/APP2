// Service Worker per PWA ILDI'S BARBERSHOP (con Notifiche Push Firebase FCM)
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

const CACHE_NAME = 'ildis-barbershop-test-v15';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manutenzione.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './logo.png'
];

// Configurazione Firebase Cloud Messaging
firebase.initializeApp({
  apiKey: "AIzaSyBLrw352IymXnN2Nc22o8sN9GjGqUF4MVA",
  authDomain: "prenotazioni-568fa.firebaseapp.com",
  projectId: "prenotazioni-568fa",
  storageBucket: "prenotazioni-568fa.firebasestorage.app",
  messagingSenderId: "493712429383",
  appId: "1:493712429383:web:b08bab3e55da5a5c21bc62"
});

const messaging = firebase.messaging();

// Ricezione notifica push in background (quando l'app è chiusa o telefono bloccato)
messaging.onBackgroundMessage((payload) => {
  const data = (payload && payload.data) || {};
  const notif = (payload && payload.notification) || {};
  const title = data.title || notif.title || "ILDI'S BARBERSHOP";
  const body = data.body || notif.body || "Hai un promemoria per il tuo appuntamento!";
  const options = {
    body: body,
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: data.tag || 'ildis-reminder',
    renotify: true,
    vibrate: [200, 100, 200],
    requireInteraction: true,
    data: { url: data.url || './' }
  };
  return self.registration.showNotification(title, options);
});

// Apertura dell'app al tocco sulla notifica
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification && event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Per la pagina principale index.html e navigazione: Network First per aggiornamenti istantanei da GitHub
  if (event.request.mode === 'navigate' || event.request.url.includes('index.html')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request) || caches.match('./index.html'))
    );
    return;
  }

  // Lascia passare le richieste di rete (per Google Apps Script, font, API)
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
