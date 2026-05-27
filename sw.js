/**
 * sw.js — Service Worker KreditProfi Deutschland
 * Stratégie : Cache-first pour assets statiques, Network-first pour API,
 * Stale-while-revalidate pour les pages HTML.
 * Version : 1.0.0
 */

'use strict';

const CACHE_VERSION   = 'v1';
const STATIC_CACHE    = `kreditprofi-static-${CACHE_VERSION}`;
const PAGES_CACHE     = `kreditprofi-pages-${CACHE_VERSION}`;
const FONTS_CACHE     = `kreditprofi-fonts-${CACHE_VERSION}`;

const ALL_CACHES = [STATIC_CACHE, PAGES_CACHE, FONTS_CACHE];

// ── Assets statiques à pré-cacher lors de l'installation ───────────────────
const STATIC_ASSETS = [
  '/favicon.svg',
  '/manifest.json',
  '/offline.html',

  // CSS
  '/assets/css/main.css',
  '/assets/css/components.css',
  '/assets/css/layout.css',
  '/assets/css/animations.css',
  '/assets/css/responsive.css',
  '/assets/css/loader.css',
  '/assets/css/cookie-consent.css',

  // JS (core — chargés sur toutes les pages)
  '/assets/js/config.js',
  '/assets/js/loader.js',
  '/assets/js/ui.js',
  '/assets/js/animations.js',
  '/assets/js/cookie-consent.js',
  '/assets/js/api.js',
  '/assets/js/auth.js',
];

// ── Pages HTML à mettre en cache progressivement (stale-while-revalidate) ──
const HTML_PAGES = [
  '/',
  '/index.html',
  '/simulation.html',
  '/leistungen.html',
  '/beantragen.html',
  '/ueber-uns.html',
  '/kontakt.html',
  '/login.html',
  '/agb.html',
  '/datenschutz.html',
  '/impressum.html',
  '/cookie-richtlinie.html',
  '/404.html',
  '/verify-email.html',
  '/reset-password.html',
  '/unsubscribe.html',
];

// ─────────────────────────────────────────────────────────────────────────────
// INSTALL — pré-cache des assets critiques
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('[SW] Install cache error:', err))
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVATE — nettoyage des anciens caches
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => !ALL_CACHES.includes(key))
          .map(key => {
            console.log('[SW] Deleting old cache:', key);
            return caches.delete(key);
          })
      ))
      .then(() => self.clients.claim())
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// FETCH — stratégie de routage
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Requêtes API → Network only (jamais mis en cache)
  if (url.pathname.startsWith('/api/') || url.pathname === '/health') {
    return; // laisse le navigateur gérer normalement
  }

  // 2. Polices Google Fonts → Cache first (long durée)
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, FONTS_CACHE));
    return;
  }

  // 3. Ressources externes (Unsplash CDN, etc.) → Network first avec fallback
  if (url.hostname !== self.location.hostname && url.hostname !== 'localhost') {
    event.respondWith(networkFirst(request, STATIC_CACHE));
    return;
  }

  // 4. Assets statiques (CSS, JS, images, SVG, fonts locales) → Cache first
  if (
    request.destination === 'style' ||
    request.destination === 'script' ||
    request.destination === 'font' ||
    request.destination === 'image' ||
    url.pathname.startsWith('/assets/')
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // 5. Pages HTML → Stale-while-revalidate
  if (request.destination === 'document' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(staleWhileRevalidate(request, PAGES_CACHE));
    return;
  }

  // 6. Tout le reste → Network first
  event.respondWith(networkFirst(request, STATIC_CACHE));
});

// ─────────────────────────────────────────────────────────────────────────────
// Stratégies de cache
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cache First — Priorité cache, réseau en fallback
 * Idéal : assets statiques versionnés (CSS, JS, fonts)
 */
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return offlineFallback(request);
  }
}

/**
 * Network First — Priorité réseau, cache en fallback
 * Idéal : contenu qui se met à jour fréquemment
 */
async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return offlineFallback(request);
  }
}

/**
 * Stale While Revalidate — Retourne le cache immédiatement, puis rafraîchit en arrière-plan
 * Idéal : pages HTML (rapide + toujours à jour)
 */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  // Lancer la mise à jour en arrière-plan
  const fetchPromise = fetch(request)
    .then(response => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  // Retourner le cache ou attendre le réseau
  if (cached) {
    // Rafraîchit en arrière-plan sans bloquer
    fetchPromise.catch(() => {});
    return cached;
  }

  // Pas de cache : attendre le réseau
  const fresh = await fetchPromise;
  if (fresh) return fresh;

  return offlineFallback(request);
}

/**
 * Fallback hors-ligne — Retourne la page offline.html pour les navigations
 */
async function offlineFallback(request) {
  if (request.destination === 'document' || request.headers.get('accept')?.includes('text/html')) {
    const offlinePage = await caches.match('/offline.html');
    if (offlinePage) return offlinePage;
  }
  // Pour les assets : réponse vide avec code d'erreur
  return new Response('', {
    status: 503,
    statusText: 'Service Unavailable'
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MESSAGE — gestion des messages depuis le client (ex: forcer la MAJ)
// ─────────────────────────────────────────────────────────────────────────────
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data === 'CLEAR_CACHE') {
    caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
  }
});
