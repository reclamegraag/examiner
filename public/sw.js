// Maakt de app offline bruikbaar. Alle gegevens staan in IndexedDB, dus het is
// genoeg om de pagina's en hun bestanden te bewaren.
//
// Bij elke deploy verandert ?v=, waardoor er een nieuwe service worker met een
// eigen, onderling passende verzameling bestanden wordt geïnstalleerd. Die neemt
// het over zodra alle vensters met de oude versie dicht zijn.

const CACHE = `examiner-${new URL(self.location.href).searchParams.get('v')}`;

// Pagina's per set zijn voor elk ID gelijk; ID 0 bestaat niet en dient als sjabloon.
const PAGES = [
  '/', '/review', '/review/session', '/settings',
  '/sets', '/sets/new', '/sets/generate', '/sets/import',
  '/sets/0', '/sets/0/print', '/sets/0/practice', '/sets/0/practice/session',
];
const EXTRAS = ['/manifest.json', '/icon-192.png', '/icon-512.png', '/apple-icon.png'];
const NETWORK_TIMEOUT_MS = 4000;

function pageFor(pathname) {
  const page = pathname.replace(/^\/sets\/\d+/, '/sets/0');
  return PAGES.includes(page) ? page : null;
}

async function fetchOk(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set(EXTRAS);

  await Promise.all(PAGES.map(async page => {
    const response = await fetchOk(page);
    const html = await response.clone().text();
    for (const [asset] of html.matchAll(/\/_next\/static\/[^"'\\\s<>)]+/g)) assets.add(asset.replaceAll('&amp;', '&'));
    await cache.put(page, response);
  }));

  // Lettertypen staan alleen in de CSS.
  await Promise.all([...assets].filter(a => /\.css(\?|$)/.test(a)).map(async href => {
    const css = await (await fetchOk(href)).text();
    for (const [, url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const resolved = new URL(url, new URL(href, self.location.origin));
      if (resolved.origin === self.location.origin) assets.add(resolved.pathname + resolved.search);
    }
  }));

  await Promise.all([...assets].map(async asset => cache.put(asset, await fetchOk(asset))));
}

self.addEventListener('install', event => event.waitUntil(precache()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('examiner-') && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

async function networkFirst(request, page) {
  const cache = await caches.open(CACHE);
  try {
    // Wacht bij slecht bereik niet eindeloos.
    return await fetch(request, { signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS) });
  } catch {
    return (await cache.match(page)) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const page = pageFor(url.pathname);
    if (page) event.respondWith(networkFirst(request, page));
  } else if (url.pathname.startsWith('/_next/static/') || EXTRAS.includes(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
  // Overige verzoeken (de RSC-verzoeken van Next.js) gaan gewoon naar het netwerk.
  // Mislukken die, dan navigeert Next.js zelf met een volledige paginalading.
});
