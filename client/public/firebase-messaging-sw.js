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
    apiKey: 'AIzaSyAGVXFUCyjpy5OZaBRIWvHVbMfuc15Wizo',
    authDomain: 'rapidfix-1e837.firebaseapp.com',
    projectId: 'rapidfix-1e837',
    storageBucket: 'rapidfix-1e837.firebasestorage.app',
    messagingSenderId: '946098468360',
    appId: '1:946098468360:web:ecdf60fa0772d732d083bd',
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
      click_action: payload.data?.click_action || '/mechanic/dashboard',
    },
    actions: [
      { action: 'open_dashboard', title: 'Open RapidFix' },
    ],
  };

  return self.registration.showNotification(title, notificationOptions);
});

/**
 * Handle notification click event: focus existing tab or launch a new window.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.click_action)
    ? event.notification.data.click_action
    : '/mechanic/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If a window is already open at the target URL, bring it to focus
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      // If window open at root or anywhere in RapidFix, navigate and focus
      for (const client of windowClients) {
        if ('focus' in client && 'navigate' in client) {
          return client.focus().then(() => client.navigate(targetUrl));
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

