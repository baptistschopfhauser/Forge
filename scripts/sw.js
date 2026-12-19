// Offline copy of the finished site. scripts/build-preview.mjs fills in the two constants, one worker per language.
// Online the page and its pictures always come from the network, so nobody gets an old version.
const CACHE = "__CACHE__";
const FILES = ["__FILES__"];
const PICTURES = "forge-pictures";

const store = async (urls) => {
  const cache = await caches.open(PICTURES);
  await Promise.all(urls.map(async (url) => (await cache.match(url)) || cache.add(url).catch(() => {})));
};
const isAsset = (url) => url.pathname.includes("/assets/");

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "no-cache" })))));
});

// No skipWaiting: a tab that is still open keeps the files of its own version until it is closed.
self.addEventListener("activate", (event) => {
  const family = CACHE.slice(0, CACHE.lastIndexOf("-") + 1);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(family) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// The page reports what it loaded before this worker was there.
self.addEventListener("message", (event) => {
  const urls = event.data.filter((item) => item.startsWith(self.location.origin) && !isAsset(new URL(item)));
  event.waitUntil(store(urls));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(fetch(request).catch(async () => (await caches.match("./", { cacheName: CACHE })) ?? Response.error()));
  else if (isAsset(url)) event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
  else event.respondWith(picture(event, request));
});

async function picture(event, request) {
  try {
    const answer = await fetch(request);
    if (answer.status === 200) {
      const copy = answer.clone();
      event.waitUntil(caches.open(PICTURES).then((cache) => cache.put(request, copy)));
    }
    return answer;
  } catch {
    return (await caches.match(request)) ?? Response.error();
  }
}
