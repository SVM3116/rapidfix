/**
 * ============================================================================
 * FILE: client/public/firebase-messaging-sw.js
 * ============================================================================
 *
 * RAPIDFIX BACKGROUND PUSH NOTIFICATION SERVICE WORKER (DAY 43)
 *
 * WHAT IS THIS FILE?
 * Dedicated Service Worker specifically designated for Firebase Cloud Messaging (FCM).
 * Handles background push notification events when the RapidFix PWA is minimized,
 * backgrounded, or when device lock screens are active.
 *
 * RESPONSIBILITIES:
 * 1. Initialize Firebase compat libraries in Web Worker scope.
 * 2. Intercept incoming FCM background push messages (`onBackgroundMessage`).
 * 3. Render native operating system push notifications (Android / Chrome).
 * 4. Intercept user notification clicks and focus or open `/mechanic/dashboard`.
 * ============================================================================
 */

/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

// Initialize Firebase App in service worker context (guarded against re-init)
if (!firebase.apps || firebase.apps.length === 0) {
  firebase.initializeApp({
    apiKey: 'AIzaSyBiODH6omEqIVqe758bHnEDgymfJ3RZQEM',
    authDomain: 'rapidfix-efafd.firebaseapp.com',
    projectId: 'rapidfix-efafd',
    storageBucket: 'rapidfix-efafd.firebasestorage.app',
    messagingSenderId: '217654167597',
    appId: '1:217654167597:web:896c4644ff2c4a7a8690a4',
  });
}

const messaging = firebase.messaging();

/**
 * Handle incoming background messages when RapidFix is not in the foreground.
 * Prevents duplicate notification displays when Firebase WebPush has already rendered one.
 */
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw] Received background message:', payload);

  // If Firebase Web SDK automatically renders the notification payload, avoid duplicate showNotification
  if (payload.notification) {
    return Promise.resolve();
  }

  // Handle data-only push messages
  const title = payload.data?.title || 'RapidFix Roadside Dispatch';
  const body = payload.data?.body || 'New roadside assistance breakdown alert nearby.';

  const targetUrl = payload.data?.click_action || payload.data?.link || (payload.data?.requestId ? `/mechanic/alert?requestId=${payload.data.requestId}` : '/mechanic/dashboard');

  const notificationOptions = {
    body,
    icon: '/icons/pwa-192x192.png',
    badge: '/favicon-32x32.png',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    tag: payload.data?.requestId ? `dispatch_${payload.data.requestId}` : 'rapidfix_dispatch',
    renotify: true,
    data: {
      ...payload.data,
      click_action: targetUrl,
      link: targetUrl,
    },
    actions: [
      { action: 'open_dispatch', title: 'View Dispatch' },
    ],
  };

  return self.registration.showNotification(title, notificationOptions);
});

/**
 * Handle notification click event: focus existing tab or launch a new window.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notifData = (event.notification && event.notification.data) || {};
  let targetUrl = notifData.click_action || notifData.link || notifData.url;

  if (!targetUrl && notifData.requestId) {
    targetUrl = `/mechanic/alert?requestId=${notifData.requestId}`;
  }
  if (!targetUrl) {
    targetUrl = '/mechanic/dashboard';
  }

  const origin = self.location.origin;
  const fullTargetUrl = new URL(targetUrl, origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // 1. If a window is already at this exact target URL, bring it to focus
      for (const client of windowClients) {
        if (client.url === fullTargetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      // 2. If any RapidFix window is open on this origin, focus it and navigate
      for (const client of windowClients) {
        if (client.url.startsWith(origin) && 'focus' in client && 'navigate' in client) {
          return client.focus().then(() => client.navigate(targetUrl));
        }
      }
      // 3. Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

