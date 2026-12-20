const CACHE_NAME = "cafe-qr-menu-v1";

const PRECACHE_URLS = [
  "/",
  "/cafewala",
  "/offline",
  "/manifest.json",
  "/icon.svg",
  "/images/hero-cafe.jpg",
  "/images/menu/pour-over.jpg",
  "/images/menu/brown-butter-cortado.jpg",
  "/images/menu/smoked-cinnamon-cold-brew.jpg",
  "/images/menu/belgian-dark-mocha.jpg",
  "/images/menu/truffle-mushroom-toast.jpg",
  "/images/menu/peri-peri-croissant.jpg",
  "/images/menu/avocado-burrata-sourdough.jpg",
  "/images/menu/harissa-paneer-bowl.jpg",
  "/images/menu/mango-passionfruit-fizz.jpg",
  "/images/menu/iced-matcha-latte.jpg",
  "/images/menu/salted-caramel-shake.jpg",
  "/images/menu/hazelnut-cold-frappe.jpg",
  "/images/menu/burnt-basque-cheesecake.jpg",
  "/images/menu/tiramisu-espresso-jar.jpg",
  "/images/menu/hazelnut-brookie-skillet.jpg",
  "/images/menu/pistachio-saffron-tres-leches.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for local images & icons
  if (url.pathname.startsWith("/images/") || url.pathname === "/icon.svg") {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
            return res;
          })
      )
    );
    return;
  }

  // Network-first with cache fallback for menu pages & navigation
  if (request.mode === "navigate" || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(request);
          if (exact) return exact;
          const cleanPath = await caches.match(url.pathname);
          if (cleanPath) return cleanPath;
          return caches.match("/offline");
        })
    );
  }
});
