import { collection, getDocs, limit, query, where } from "firebase/firestore";
import {
  buildStarterBundleForSlug,
  SEED_CAFE,
} from "@/data/seed";
import { getFirebaseDb } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { CafeConfig, MenuCategory, MenuItem } from "@/types/cafe";

export async function loadServerCafeBundle(slug: string): Promise<{
  cafe: CafeConfig;
  categories: MenuCategory[];
  items: MenuItem[];
}> {
  if (isFirebaseConfigured()) {
    try {
      const db = getFirebaseDb();
      if (db) {
        const cafeQuery = query(
          collection(db, "cafes"),
          where("slug", "==", slug),
          limit(1)
        );
        const cafeSnap = await getDocs(cafeQuery);

        if (!cafeSnap.empty) {
          const cafeDoc = cafeSnap.docs[0];
          const raw = cafeDoc.data();
          const cafe: CafeConfig = {
            id: cafeDoc.id,
            slug: String(raw.slug ?? slug),
            name: String(raw.name ?? SEED_CAFE.name),
            tagline: String(raw.tagline ?? ""),
            logoUrl: raw.logoUrl ? String(raw.logoUrl) : null,
            heroImageUrl: String(raw.heroImageUrl ?? SEED_CAFE.heroImageUrl),
            skin: (raw.skin as CafeConfig["skin"]) || "espresso",
            accentOverride: raw.accentOverride
              ? String(raw.accentOverride)
              : null,
            whatsappNumber: String(
              raw.whatsappNumber ?? SEED_CAFE.whatsappNumber
            ),
            currency: String(raw.currency ?? "INR"),
            currencySymbol: String(raw.currencySymbol ?? "₹"),
            gstPercent: Number(raw.gstPercent ?? 5),
            upiId: String(raw.upiId ?? ""),
            address: String(raw.address ?? ""),
            wifiSsid: raw.wifiSsid ? String(raw.wifiSsid) : SEED_CAFE.wifiSsid,
            wifiPassword: raw.wifiPassword
              ? String(raw.wifiPassword)
              : SEED_CAFE.wifiPassword,
            googleReviewUrl: raw.googleReviewUrl
              ? String(raw.googleReviewUrl)
              : SEED_CAFE.googleReviewUrl,
            ownerEmail: raw.ownerEmail ? String(raw.ownerEmail) : undefined,
            coupons: Array.isArray(raw.coupons)
              ? (raw.coupons as CafeConfig["coupons"])
              : SEED_CAFE.coupons,
          };

          const [catSnap, itemSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, "categories"),
                where("cafeId", "==", cafe.id)
              )
            ),
            getDocs(
              query(
                collection(db, "menu_items"),
                where("cafeId", "==", cafe.id)
              )
            ),
          ]);

          const categories: MenuCategory[] = catSnap.docs
            .map((d) => {
              const c = d.data();
              return {
                id: d.id,
                cafeId: String(c.cafeId ?? cafe.id),
                name: String(c.name ?? ""),
                slug: String(c.slug ?? d.id),
                sortOrder: Number(c.sortOrder ?? 0),
              };
            })
            .sort((a, b) => a.sortOrder - b.sortOrder);

          const items: MenuItem[] = itemSnap.docs
            .map((d) => {
              const i = d.data();
              return {
                id: d.id,
                cafeId: String(i.cafeId ?? cafe.id),
                categoryId: String(i.categoryId ?? ""),
                name: String(i.name ?? ""),
                description: String(i.description ?? ""),
                price: Number(i.price ?? 0),
                imageUrl: String(i.imageUrl ?? "/images/menu/pour-over.jpg"),
                imageAlt: String(i.imageAlt ?? i.name ?? "Menu item"),
                isVeg: Boolean(i.isVeg),
                rating: Number(i.rating ?? 4.8),
                prepTimeMins: Number(i.prepTimeMins ?? 8),
                badges: Array.isArray(i.badges)
                  ? (i.badges as MenuItem["badges"])
                  : [],
                isChefsPick: Boolean(i.isChefsPick),
                inStock: i.inStock !== false,
                sizes: Array.isArray(i.sizes)
                  ? (i.sizes as MenuItem["sizes"])
                  : [],
                addons: Array.isArray(i.addons)
                  ? (i.addons as MenuItem["addons"])
                  : [],
                sortOrder: Number(i.sortOrder ?? 0),
              };
            })
            .sort((a, b) => a.sortOrder - b.sortOrder);

          if (categories.length > 0 || items.length > 0) {
            return { cafe, categories, items };
          }
          if (cafe.slug !== SEED_CAFE.slug) {
            return { cafe, categories, items };
          }
        }
      }
    } catch {
      // Fallback gracefully to seed bundle
    }
  }

  return buildStarterBundleForSlug(slug);
}
