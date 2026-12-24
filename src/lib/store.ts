import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { signInAnonymously } from "firebase/auth";
import {
  buildStarterBundleForSlug,
  SEED_CAFE,
  SEED_CATEGORIES,
  SEED_DEMO_ORDERS,
  SEED_MENU_ITEMS,
} from "@/data/seed";
import { isValidCafeSlug, normalizeCafeSlug } from "@/lib/cafe-slugs";
import {
  getFirebaseAuth,
  getFirebaseDb,
  getFirebaseStorage,
} from "@/lib/firebase/client";
import { isDemoModeEnabled, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  CafeConfig,
  CafeOrder,
  MenuCategory,
  MenuItem,
  OrderReview,
  OrderStatus,
  TableRequest,
  TableRequestType,
} from "@/types/cafe";

const STORAGE_KEYS = {
  cafe: (slug: string) => `techlifa_cafe_${slug}`,
  categories: (cafeId: string) => `techlifa_categories_${cafeId}`,
  items: (cafeId: string) => `techlifa_items_${cafeId}`,
  orders: (cafeId: string) => `techlifa_orders_${cafeId}`,
  requests: (cafeId: string) => `techlifa_requests_${cafeId}`,
  reviews: (cafeId: string) => `techlifa_reviews_${cafeId}`,
};

const CHANNEL_NAME = "techlifa_cafe_realtime_v1";

type RealtimeEvent =
  | { type: "orders_changed"; cafeId: string }
  | { type: "requests_changed"; cafeId: string }
  | { type: "menu_changed"; cafeId: string }
  | { type: "cafe_changed"; slug: string }
  | { type: "reviews_changed"; cafeId: string };

function broadcast(event: RealtimeEvent) {
  if (typeof window === "undefined") return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage(event);
    ch.close();
  } catch {
    // BroadcastChannel unavailable; storage event still syncs tabs.
  }
  window.dispatchEvent(new CustomEvent(CHANNEL_NAME, { detail: event }));
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Strips `undefined` values recursively because Firestore rejects `undefined`.
 */
function sanitizeForFirestore<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

function mapCafeDoc(id: string, row: Record<string, unknown>): CafeConfig {
  return {
    id,
    slug: String(row.slug ?? SEED_CAFE.slug),
    name: String(row.name ?? SEED_CAFE.name),
    tagline: String(row.tagline ?? ""),
    logoUrl: row.logoUrl ? String(row.logoUrl) : null,
    heroImageUrl: String(row.heroImageUrl ?? SEED_CAFE.heroImageUrl),
    skin: (row.skin as CafeConfig["skin"]) || "espresso",
    accentOverride: row.accentOverride ? String(row.accentOverride) : null,
    whatsappNumber: String(row.whatsappNumber ?? SEED_CAFE.whatsappNumber),
    currency: String(row.currency ?? "INR"),
    currencySymbol: String(row.currencySymbol ?? "₹"),
    gstPercent: Number(row.gstPercent ?? 5),
    upiId: String(row.upiId ?? ""),
    address: String(row.address ?? ""),
    wifiSsid: row.wifiSsid ? String(row.wifiSsid) : SEED_CAFE.wifiSsid,
    wifiPassword: row.wifiPassword
      ? String(row.wifiPassword)
      : SEED_CAFE.wifiPassword,
    googleReviewUrl: row.googleReviewUrl
      ? String(row.googleReviewUrl)
      : SEED_CAFE.googleReviewUrl,
    ownerEmail: row.ownerEmail ? String(row.ownerEmail) : undefined,
    coupons: Array.isArray(row.coupons)
      ? (row.coupons as CafeConfig["coupons"])
      : SEED_CAFE.coupons,
  };
}

function mapCategoryDoc(id: string, row: Record<string, unknown>): MenuCategory {
  return {
    id,
    cafeId: String(row.cafeId ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? id),
    sortOrder: Number(row.sortOrder ?? 0),
  };
}

function mapMenuItemDoc(id: string, row: Record<string, unknown>): MenuItem {
  return {
    id,
    cafeId: String(row.cafeId ?? ""),
    categoryId: String(row.categoryId ?? ""),
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    price: Number(row.price ?? 0),
    imageUrl: String(row.imageUrl ?? "/images/menu/pour-over.jpg"),
    imageAlt: String(row.imageAlt ?? row.name ?? "Menu item"),
    isVeg: Boolean(row.isVeg),
    rating: Number(row.rating ?? 4.8),
    prepTimeMins: Number(row.prepTimeMins ?? 8),
    badges: Array.isArray(row.badges)
      ? (row.badges as MenuItem["badges"])
      : [],
    isChefsPick: Boolean(row.isChefsPick),
    inStock: row.inStock !== false,
    sizes: Array.isArray(row.sizes) ? (row.sizes as MenuItem["sizes"]) : [],
    addons: Array.isArray(row.addons) ? (row.addons as MenuItem["addons"]) : [],
    sortOrder: Number(row.sortOrder ?? 0),
  };
}

function mapOrderDoc(id: string, row: Record<string, unknown>): CafeOrder {
  return {
    id,
    orderNumber: String(row.orderNumber ?? ""),
    cafeId: String(row.cafeId ?? ""),
    tableNumber: String(row.tableNumber ?? "Dine-In"),
    customerName: String(row.customerName ?? "Guest"),
    customerNote: row.customerNote ? String(row.customerNote) : undefined,
    items: Array.isArray(row.items)
      ? (row.items as CafeOrder["items"])
      : [],
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    couponCode: row.couponCode ? String(row.couponCode) : null,
    gstAmount: Number(row.gstAmount ?? 0),
    total: Number(row.total ?? 0),
    paymentMethod:
      (row.paymentMethod as CafeOrder["paymentMethod"]) || "upi",
    status: (row.status as OrderStatus) || "received",
    createdAt: String(row.createdAt ?? new Date().toISOString()),
    updatedAt: String(row.updatedAt ?? new Date().toISOString()),
  };
}

function mapRequestDoc(id: string, row: Record<string, unknown>): TableRequest {
  return {
    id,
    cafeId: String(row.cafeId ?? ""),
    tableNumber: String(row.tableNumber ?? "Dine-In"),
    orderId: row.orderId ? String(row.orderId) : null,
    requestType: row.requestType as TableRequestType,
    resolved: Boolean(row.resolved),
    createdAt: String(row.createdAt ?? new Date().toISOString()),
  };
}

// ---------- Data Operations ----------

async function ensureStaffAuthSession(): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  const auth = getFirebaseAuth();
  if (!auth) return false;
  if (auth.currentUser) return true;

  if (isDemoModeEnabled()) {
    try {
      await signInAnonymously(auth);
      return Boolean(auth.currentUser);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Anonymous sign-in failed";
      throw new Error(
        `Firebase Auth session required (${msg}). Sign in with Email/Google or check Anonymous Auth in Firebase Console.`
      );
    }
  }

  throw new Error(
    "Please sign in with your Firebase staff Email or Google account to save changes."
  );
}

export async function seedCafeToFirestore(
  cafe: CafeConfig = SEED_CAFE,
  categories: MenuCategory[] = SEED_CATEGORIES,
  items: MenuItem[] = SEED_MENU_ITEMS
): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  const db = getFirebaseDb();
  if (!db) return false;

  await ensureStaffAuthSession();

  const ops: Array<{
    col: string;
    id: string;
    data: Record<string, unknown>;
  }> = [
    {
      col: "cafes",
      id: cafe.id,
      data: sanitizeForFirestore(cafe) as unknown as Record<string, unknown>,
    },
    ...categories.map((c) => ({
      col: "categories",
      id: c.id,
      data: sanitizeForFirestore(c) as unknown as Record<string, unknown>,
    })),
    ...items.map((m) => ({
      col: "menu_items",
      id: m.id,
      data: sanitizeForFirestore(m) as unknown as Record<string, unknown>,
    })),
  ];

  // Commit in small batches (5 writes) so Firestore security rule checks stay under per-batch limits
  const CHUNK_SIZE = 5;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((op) => {
      batch.set(doc(db, op.col, op.id), op.data, { merge: true });
    });
    await batch.commit();
  }

  broadcast({ type: "cafe_changed", slug: cafe.slug });
  broadcast({ type: "menu_changed", cafeId: cafe.id });
  return true;
}

export async function fetchAllCafes(): Promise<CafeConfig[]> {
  const bySlug = new Map<string, CafeConfig>();

  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const snap = await getDocs(collection(db, "cafes"));
        snap.docs.forEach((d) => {
          const mapped = mapCafeDoc(d.id, d.data());
          bySlug.set(mapped.slug, mapped);
        });
      } catch {
        // Fallback to local cache when offline or unauthenticated
      }
    }
  }

  if (typeof window !== "undefined") {
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("techlifa_cafe_")) {
          const raw = window.localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw) as CafeConfig;
            if (parsed?.slug && !bySlug.has(parsed.slug)) {
              bySlug.set(parsed.slug, parsed);
            }
          }
        }
      }
    } catch {
      // Ignore localStorage scan errors
    }
  }

  if (!bySlug.has(SEED_CAFE.slug)) {
    bySlug.set(SEED_CAFE.slug, SEED_CAFE);
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

export interface CreateCafeInput {
  name: string;
  slug: string;
  tagline?: string;
  address?: string;
  whatsappNumber?: string;
  upiId?: string;
  gstPercent?: number;
  skin?: CafeConfig["skin"];
  wifiSsid?: string;
  wifiPassword?: string;
  googleReviewUrl?: string;
  ownerEmail?: string;
  seedStarterMenu?: boolean;
}

export async function createCafeInStore(input: CreateCafeInput): Promise<{
  cafe: CafeConfig;
  categories: MenuCategory[];
  items: MenuItem[];
  persistedToFirestore: boolean;
}> {
  const cleanSlug = normalizeCafeSlug(input.slug || input.name);
  if (!isValidCafeSlug(cleanSlug)) {
    throw new Error(
      "Choose a valid URL slug (letters, numbers, hyphens; avoid reserved words like admin, kitchen, master)."
    );
  }

  const existing = await fetchAllCafes();
  if (existing.some((c) => c.slug === cleanSlug)) {
    throw new Error(`A cafe with slug "/${cleanSlug}" already exists.`);
  }

  const starter = buildStarterBundleForSlug(cleanSlug, {
    name: input.name.trim(),
    tagline: input.tagline?.trim() || "Specialty Coffee & All-Day Kitchen",
    address: input.address?.trim() || "",
    whatsappNumber:
      input.whatsappNumber?.replace(/\D/g, "") || SEED_CAFE.whatsappNumber,
    upiId: input.upiId?.trim() || `${cleanSlug.replace(/-/g, "")}@okaxis`,
    gstPercent:
      typeof input.gstPercent === "number" ? input.gstPercent : SEED_CAFE.gstPercent,
    skin: input.skin || "espresso",
    wifiSsid: input.wifiSsid?.trim(),
    wifiPassword: input.wifiPassword?.trim() || SEED_CAFE.wifiPassword,
    googleReviewUrl: input.googleReviewUrl?.trim(),
    ownerEmail: input.ownerEmail?.trim().toLowerCase() || undefined,
  });

  const categories = starter.categories;
  const items = input.seedStarterMenu === false ? [] : starter.items;

  let persistedToFirestore = false;
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      await seedCafeToFirestore(starter.cafe, categories, items);
      persistedToFirestore = true;
    }
  }

  writeLocal(STORAGE_KEYS.cafe(starter.cafe.slug), starter.cafe);
  writeLocal(STORAGE_KEYS.categories(starter.cafe.id), categories);
  writeLocal(STORAGE_KEYS.items(starter.cafe.id), items);
  broadcast({ type: "cafe_changed", slug: starter.cafe.slug });
  broadcast({ type: "menu_changed", cafeId: starter.cafe.id });

  return {
    cafe: starter.cafe,
    categories,
    items,
    persistedToFirestore,
  };
}

export async function fetchCafeBundle(slug: string): Promise<{
  cafe: CafeConfig;
  categories: MenuCategory[];
  items: MenuItem[];
  fromCache?: boolean;
}> {
  const normalizedSlug = normalizeCafeSlug(slug) || SEED_CAFE.slug;
  const starter = buildStarterBundleForSlug(normalizedSlug);
  const fallbackCafe = starter.cafe;

  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const cafeSnap = await getDocs(
          query(
            collection(db, "cafes"),
            where("slug", "==", normalizedSlug),
            limit(1)
          )
        );

        if (!cafeSnap.empty) {
          const cafeDoc = cafeSnap.docs[0];
          const cafe = mapCafeDoc(cafeDoc.id, cafeDoc.data());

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

          const categories = catSnap.docs
            .map((d) => mapCategoryDoc(d.id, d.data()))
            .sort((a, b) => a.sortOrder - b.sortOrder);

          const items = itemSnap.docs
            .map((d) => mapMenuItemDoc(d.id, d.data()))
            .sort((a, b) => a.sortOrder - b.sortOrder);

          if (
            categories.length > 0 ||
            items.length > 0 ||
            cafe.slug !== SEED_CAFE.slug
          ) {
            writeLocal(STORAGE_KEYS.cafe(normalizedSlug), cafe);
            writeLocal(STORAGE_KEYS.categories(cafe.id), categories);
            writeLocal(STORAGE_KEYS.items(cafe.id), items);
            return { cafe, categories, items };
          }
        }
      } catch {
        // Offline or Firestore rules restricted -> fallback to local cache
      }
    }
  }

  const cafe = readLocal<CafeConfig>(
    STORAGE_KEYS.cafe(normalizedSlug),
    fallbackCafe
  );
  const categories = readLocal<MenuCategory[]>(
    STORAGE_KEYS.categories(cafe.id),
    starter.categories
  ).sort((a, b) => a.sortOrder - b.sortOrder);
  const items = readLocal<MenuItem[]>(
    STORAGE_KEYS.items(cafe.id),
    starter.items
  ).sort((a, b) => a.sortOrder - b.sortOrder);

  return { cafe, categories, items, fromCache: true };
}

export async function saveCafeBranding(
  cafe: CafeConfig
): Promise<CafeConfig> {
  const normalizedCafe: CafeConfig = {
    ...cafe,
    ownerEmail: cafe.ownerEmail?.trim().toLowerCase() || undefined,
  };
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await setDoc(
          doc(db, "cafes", normalizedCafe.id),
          sanitizeForFirestore(normalizedCafe),
          {
            merge: true,
          }
        );
      } catch {
        // Fallback to local if unauthenticated in demo mode
      }
    }
  }

  writeLocal(STORAGE_KEYS.cafe(normalizedCafe.slug), normalizedCafe);
  broadcast({ type: "cafe_changed", slug: normalizedCafe.slug });
  return normalizedCafe;
}

export async function saveMenuItem(
  item: MenuItem,
  isNew = false
): Promise<MenuItem> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await setDoc(
          doc(db, "menu_items", item.id),
          sanitizeForFirestore(item),
          { merge: true }
        );
      } catch {
        // Fallback to local if unauthenticated in demo mode
      }
    }
  }

  const current = readLocal<MenuItem[]>(
    STORAGE_KEYS.items(item.cafeId),
    item.cafeId === SEED_CAFE.id ? SEED_MENU_ITEMS : []
  );
  const exists = current.some((m) => m.id === item.id);
  const updated =
    isNew && !exists
      ? [...current, item]
      : current.map((m) => (m.id === item.id ? item : m));
  writeLocal(STORAGE_KEYS.items(item.cafeId), updated);
  broadcast({ type: "menu_changed", cafeId: item.cafeId });
  return item;
}

export async function deleteMenuItem(
  cafeId: string,
  itemId: string
): Promise<void> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await deleteDoc(doc(db, "menu_items", itemId));
      } catch {
        // Fallback to local
      }
    }
  }

  const current = readLocal<MenuItem[]>(
    STORAGE_KEYS.items(cafeId),
    cafeId === SEED_CAFE.id ? SEED_MENU_ITEMS : []
  );
  writeLocal(
    STORAGE_KEYS.items(cafeId),
    current.filter((m) => m.id !== itemId)
  );
  broadcast({ type: "menu_changed", cafeId });
}

export async function reorderCategories(
  cafeId: string,
  categories: MenuCategory[]
): Promise<MenuCategory[]> {
  const reordered = categories.map((cat, idx) => ({
    ...cat,
    sortOrder: idx + 1,
  }));

  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const batch = writeBatch(db);
        reordered.forEach((c) => {
          batch.set(
            doc(db, "categories", c.id),
            { ...c, sortOrder: c.sortOrder },
            { merge: true }
          );
        });
        await batch.commit();
      } catch {
        // Fallback to local
      }
    }
  }

  writeLocal(STORAGE_KEYS.categories(cafeId), reordered);
  broadcast({ type: "menu_changed", cafeId });
  return reordered;
}

export async function uploadCafeImage(
  file: File,
  cafeId: string
): Promise<string> {
  if (isFirebaseConfigured()) {
    const storage = getFirebaseStorage();
    if (storage) {
      try {
        const ext = file.name.split(".").pop() || "jpg";
        const fileRef = ref(
          storage,
          `cafe-media/${cafeId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
        );
        await uploadBytes(fileRef, file);
        return await getDownloadURL(fileRef);
      } catch {
        // Fallback to local compressed data URL if storage rules block unauthenticated demo
      }
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.readAsDataURL(file);
  });
}

// ---------- Orders & Live Tracker ----------

export async function fetchOrders(cafeId: string): Promise<CafeOrder[]> {
  const defaultOrders = cafeId === SEED_CAFE.id ? SEED_DEMO_ORDERS : [];
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const snap = await getDocs(
          query(collection(db, "orders"), where("cafeId", "==", cafeId))
        );
        if (!snap.empty || cafeId !== SEED_CAFE.id) {
          const mapped = snap.docs
            .map((d) => mapOrderDoc(d.id, d.data()))
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .slice(0, 50);
          writeLocal(STORAGE_KEYS.orders(cafeId), mapped);
          return mapped;
        }
      } catch {
        // Fallback to local
      }
    }
  }

  return readLocal<CafeOrder[]>(
    STORAGE_KEYS.orders(cafeId),
    defaultOrders
  ).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function fetchOrderById(
  cafeId: string,
  orderId: string
): Promise<CafeOrder | null> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const snap = await getDoc(doc(db, "orders", orderId));
        if (snap.exists()) {
          return mapOrderDoc(snap.id, snap.data());
        }
      } catch {
        // Fallback to local
      }
    }
  }
  const orders = readLocal<CafeOrder[]>(
    STORAGE_KEYS.orders(cafeId),
    cafeId === SEED_CAFE.id ? SEED_DEMO_ORDERS : []
  );
  return orders.find((o) => o.id === orderId) ?? null;
}

export async function placeOrder(order: CafeOrder): Promise<CafeOrder> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await setDoc(
          doc(db, "orders", order.id),
          sanitizeForFirestore({
            ...order,
            customerNote: order.customerNote ?? null,
            couponCode: order.couponCode ?? null,
          })
        );
      } catch (err) {
        console.error("[Firestore placeOrder]", err);
      }
    }
  }

  const existing = readLocal<CafeOrder[]>(
    STORAGE_KEYS.orders(order.cafeId),
    order.cafeId === SEED_CAFE.id ? SEED_DEMO_ORDERS : []
  );
  writeLocal(STORAGE_KEYS.orders(order.cafeId), [order, ...existing]);
  broadcast({ type: "orders_changed", cafeId: order.cafeId });
  return order;
}

export async function updateOrderStatus(
  cafeId: string,
  orderId: string,
  status: OrderStatus
): Promise<{ order: CafeOrder | null; remoteSynced: boolean; error?: string }> {
  const now = new Date().toISOString();
  const existing = readLocal<CafeOrder[]>(
    STORAGE_KEYS.orders(cafeId),
    cafeId === SEED_CAFE.id ? SEED_DEMO_ORDERS : []
  );
  let updatedOrder: CafeOrder | null = null;
  const next = existing.map((o) => {
    if (o.id === orderId) {
      updatedOrder = { ...o, status, updatedAt: now };
      return updatedOrder;
    }
    return o;
  });

  let remoteSynced = false;
  let errorMsg: string | undefined;

  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await updateDoc(doc(db, "orders", orderId), {
          status,
          updatedAt: now,
        });
        remoteSynced = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        // If this was a seeded local order not yet in Firestore, create it
        if (msg.includes("No document to update") || msg.includes("not-found")) {
          const seedTarget = updatedOrder ?? existing.find((o) => o.id === orderId);
          if (seedTarget) {
            try {
              await setDoc(
                doc(db, "orders", orderId),
                sanitizeForFirestore({ ...seedTarget, status, updatedAt: now })
              );
              remoteSynced = true;
            } catch (err2) {
              errorMsg = err2 instanceof Error ? err2.message : String(err2);
              console.error("[Firestore updateOrderStatus upsert]", err2);
            }
          }
        } else {
          console.error("[Firestore updateOrderStatus]", err);
          errorMsg = msg;
        }
      }
    }
  }

  writeLocal(STORAGE_KEYS.orders(cafeId), next);
  broadcast({ type: "orders_changed", cafeId });
  return { order: updatedOrder, remoteSynced, error: errorMsg };
}

// ---------- Table Requests (Call Waiter / Request Bill) ----------

export async function fetchTableRequests(
  cafeId: string
): Promise<TableRequest[]> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const snap = await getDocs(
          query(
            collection(db, "table_requests"),
            where("cafeId", "==", cafeId)
          )
        );
        if (!snap.empty) {
          return snap.docs
            .map((d) => mapRequestDoc(d.id, d.data()))
            .filter((r) => !r.resolved)
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            );
        }
      } catch {
        // Fallback to local
      }
    }
  }

  return readLocal<TableRequest[]>(STORAGE_KEYS.requests(cafeId), []).filter(
    (r) => !r.resolved
  );
}

export async function sendTableRequest(
  cafeId: string,
  tableNumber: string,
  requestType: TableRequestType,
  orderId?: string | null
): Promise<TableRequest> {
  const req: TableRequest = {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `req-${Date.now()}`,
    cafeId,
    tableNumber,
    orderId: orderId ?? null,
    requestType,
    resolved: false,
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await setDoc(
          doc(db, "table_requests", req.id),
          sanitizeForFirestore(req)
        );
      } catch (err) {
        console.error("[Firestore sendTableRequest]", err);
      }
    }
  }

  const existing = readLocal<TableRequest[]>(STORAGE_KEYS.requests(cafeId), []);
  writeLocal(STORAGE_KEYS.requests(cafeId), [req, ...existing]);
  broadcast({ type: "requests_changed", cafeId });
  return req;
}

export async function resolveTableRequest(
  cafeId: string,
  requestId: string
): Promise<void> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await updateDoc(doc(db, "table_requests", requestId), {
          resolved: true,
        });
      } catch {
        // Fallback to local
      }
    }
  }

  const existing = readLocal<TableRequest[]>(STORAGE_KEYS.requests(cafeId), []);
  writeLocal(
    STORAGE_KEYS.requests(cafeId),
    existing.map((r) => (r.id === requestId ? { ...r, resolved: true } : r))
  );
  broadcast({ type: "requests_changed", cafeId });
}

// ---------- Post-Order Reviews ----------

function mapReviewDoc(id: string, row: Record<string, unknown>): OrderReview {
  return {
    id,
    cafeId: String(row.cafeId ?? ""),
    orderId: String(row.orderId ?? ""),
    orderNumber: String(row.orderNumber ?? ""),
    tableNumber: String(row.tableNumber ?? "Dine-In"),
    customerName: String(row.customerName ?? "Guest"),
    rating: Number(row.rating ?? 5),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    comment: String(row.comment ?? ""),
    createdAt: String(row.createdAt ?? new Date().toISOString()),
  };
}

export async function fetchCafeReviews(cafeId: string): Promise<OrderReview[]> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        const snap = await getDocs(
          query(collection(db, "reviews"), where("cafeId", "==", cafeId))
        );
        if (!snap.empty) {
          const mapped = snap.docs
            .map((d) => mapReviewDoc(d.id, d.data()))
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            );
          writeLocal(STORAGE_KEYS.reviews(cafeId), mapped);
          return mapped;
        }
      } catch {
        // Fallback to local
      }
    }
  }

  return readLocal<OrderReview[]>(STORAGE_KEYS.reviews(cafeId), []).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function fetchOrderReview(
  cafeId: string,
  orderId: string
): Promise<OrderReview | null> {
  const reviews = await fetchCafeReviews(cafeId);
  return reviews.find((r) => r.orderId === orderId) ?? null;
}

export async function submitOrderReview(
  review: OrderReview
): Promise<OrderReview> {
  if (isFirebaseConfigured()) {
    const db = getFirebaseDb();
    if (db) {
      try {
        await setDoc(
          doc(db, "reviews", review.id),
          sanitizeForFirestore(review),
          { merge: true }
        );
      } catch (err) {
        console.error("[Firestore submitOrderReview]", err);
      }
    }
  }

  const existing = readLocal<OrderReview[]>(
    STORAGE_KEYS.reviews(review.cafeId),
    []
  );
  const filtered = existing.filter((r) => r.orderId !== review.orderId);
  writeLocal(STORAGE_KEYS.reviews(review.cafeId), [review, ...filtered]);
  broadcast({ type: "reviews_changed", cafeId: review.cafeId });
  return review;
}

// ---------- Realtime Subscription Hook Helper ----------

export function subscribeToOrderById(
  cafeId: string,
  orderId: string,
  onOrderUpdate: (order: CafeOrder) => void
): () => void {
  const cleanups: Array<() => void> = [];

  if (isFirebaseConfigured() && typeof window !== "undefined") {
    const db = getFirebaseDb();
    if (db) {
      const unsub = onSnapshot(
        doc(db, "orders", orderId),
        (snap) => {
          if (snap.exists()) {
            const mapped = mapOrderDoc(snap.id, snap.data());
            onOrderUpdate(mapped);
          }
        },
        (err) => {
          console.error("[Firestore subscribeToOrderById]", err);
        }
      );
      cleanups.push(unsub);
    }
  }

  if (typeof window !== "undefined") {
    const syncLocal = async () => {
      const fresh = await fetchOrderById(cafeId, orderId);
      if (fresh) onOrderUpdate(fresh);
    };

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (msg) => {
        const ev = msg.data as RealtimeEvent;
        if (ev?.type === "orders_changed" && ev.cafeId === cafeId) {
          syncLocal();
        }
      };
    } catch {
      bc = null;
    }

    const onCustom = (e: Event) => {
      const ev = (e as CustomEvent<RealtimeEvent>).detail;
      if (ev?.type === "orders_changed" && ev.cafeId === cafeId) {
        syncLocal();
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.includes("orders_")) syncLocal();
    };

    window.addEventListener(CHANNEL_NAME, onCustom);
    window.addEventListener("storage", onStorage);
    cleanups.push(() => {
      bc?.close();
      window.removeEventListener(CHANNEL_NAME, onCustom);
      window.removeEventListener("storage", onStorage);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

export function subscribeToCafeRealtime(
  cafeId: string,
  callbacks: {
    onOrdersChange?: () => void;
    onRequestsChange?: () => void;
    onMenuChange?: () => void;
    onCafeChange?: () => void;
    onReviewsChange?: () => void;
  }
): () => void {
  const cleanups: Array<() => void> = [];

  if (isFirebaseConfigured() && typeof window !== "undefined") {
    const db = getFirebaseDb();
    if (db) {
      if (callbacks.onOrdersChange) {
        const unsub = onSnapshot(
          query(collection(db, "orders"), where("cafeId", "==", cafeId)),
          () => {
            callbacks.onOrdersChange?.();
          },
          (err) => {
            console.error("[Firestore orders snapshot]", err);
          }
        );
        cleanups.push(unsub);
      }

      if (callbacks.onRequestsChange) {
        let first = true;
        const unsub = onSnapshot(
          query(
            collection(db, "table_requests"),
            where("cafeId", "==", cafeId)
          ),
          () => {
            if (first) {
              first = false;
              return;
            }
            callbacks.onRequestsChange?.();
          },
          () => {}
        );
        cleanups.push(unsub);
      }

      if (callbacks.onMenuChange) {
        let firstItems = true;
        const unsubItems = onSnapshot(
          query(collection(db, "menu_items"), where("cafeId", "==", cafeId)),
          () => {
            if (firstItems) {
              firstItems = false;
              return;
            }
            callbacks.onMenuChange?.();
          },
          () => {}
        );
        let firstCats = true;
        const unsubCats = onSnapshot(
          query(collection(db, "categories"), where("cafeId", "==", cafeId)),
          () => {
            if (firstCats) {
              firstCats = false;
              return;
            }
            callbacks.onMenuChange?.();
          },
          () => {}
        );
        cleanups.push(unsubItems, unsubCats);
      }

      if (callbacks.onCafeChange) {
        let firstCafe = true;
        const unsubCafe = onSnapshot(
          doc(db, "cafes", cafeId),
          () => {
            if (firstCafe) {
              firstCafe = false;
              return;
            }
            callbacks.onCafeChange?.();
          },
          () => {}
        );
        cleanups.push(unsubCafe);
      }

      if (callbacks.onReviewsChange) {
        let firstReviews = true;
        const unsubReviews = onSnapshot(
          query(collection(db, "reviews"), where("cafeId", "==", cafeId)),
          () => {
            if (firstReviews) {
              firstReviews = false;
              return;
            }
            callbacks.onReviewsChange?.();
          },
          () => {}
        );
        cleanups.push(unsubReviews);
      }
    }
  }

  if (typeof window !== "undefined") {
    const handleEvent = (ev: RealtimeEvent) => {
      if (ev.type === "orders_changed" && ev.cafeId === cafeId) {
        callbacks.onOrdersChange?.();
      } else if (ev.type === "requests_changed" && ev.cafeId === cafeId) {
        callbacks.onRequestsChange?.();
      } else if (ev.type === "menu_changed" && ev.cafeId === cafeId) {
        callbacks.onMenuChange?.();
      } else if (ev.type === "cafe_changed") {
        callbacks.onCafeChange?.();
      } else if (ev.type === "reviews_changed" && ev.cafeId === cafeId) {
        callbacks.onReviewsChange?.();
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (msg) => handleEvent(msg.data as RealtimeEvent);
    } catch {
      bc = null;
    }

    const onCustom = (e: Event) => {
      const ce = e as CustomEvent<RealtimeEvent>;
      if (ce.detail) handleEvent(ce.detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key.includes("orders_")) callbacks.onOrdersChange?.();
      if (e.key.includes("requests_")) callbacks.onRequestsChange?.();
      if (e.key.includes("items_") || e.key.includes("categories_")) {
        callbacks.onMenuChange?.();
      }
      if (e.key.includes("cafe_")) callbacks.onCafeChange?.();
      if (e.key.includes("reviews_")) callbacks.onReviewsChange?.();
    };

    window.addEventListener(CHANNEL_NAME, onCustom);
    window.addEventListener("storage", onStorage);

    cleanups.push(() => {
      bc?.close();
      window.removeEventListener(CHANNEL_NAME, onCustom);
      window.removeEventListener("storage", onStorage);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
