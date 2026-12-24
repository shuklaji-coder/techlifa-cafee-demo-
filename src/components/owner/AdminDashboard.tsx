"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  ExternalLink,
  FileDown,
  ImagePlus,
  Palette,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Save,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Utensils,
} from "lucide-react";
import {
  BadgeType,
  CafeConfig,
  CafeOrder,
  CafeSkin,
  MenuCategory,
  MenuItem,
  OrderReview,
  OrderStatus,
} from "@/types/cafe";
import { CAFE_SKINS, getSkinStyleVars } from "@/lib/skins";
import { formatMoney } from "@/lib/format";
import { generateOrderBillPdf } from "@/lib/bill-pdf";
import {
  deleteMenuItem,
  fetchCafeBundle,
  fetchCafeReviews,
  fetchOrders,
  reorderCategories,
  saveCafeBranding,
  saveMenuItem,
  seedCafeToFirestore,
  subscribeToCafeRealtime,
  updateOrderStatus,
  uploadCafeImage,
} from "@/lib/store";
import {
  DEFAULT_CAFE_SLUG,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import {
  CafeLogo,
  DietaryMark,
  ShimmerImage,
} from "@/components/ui/MotionPrimitives";
import { QrGeneratorPanel } from "./QrGeneratorPanel";

type AdminTab = "orders" | "menu" | "analytics" | "branding" | "qr" | "reviews";

const EMPTY_ITEM = (cafeId: string, categoryId: string): MenuItem => ({
  id:
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `item-${Date.now()}`,
  cafeId,
  categoryId,
  name: "",
  description: "",
  price: 250,
  imageUrl: "/images/menu/pour-over.jpg",
  imageAlt: "Specialty cafe dish",
  isVeg: true,
  rating: 4.8,
  prepTimeMins: 8,
  badges: [],
  isChefsPick: false,
  inStock: true,
  sizes: [],
  addons: [],
  sortOrder: 99,
});

export function AdminDashboard({
  cafeSlug = DEFAULT_CAFE_SLUG,
}: {
  cafeSlug?: string;
}) {
  const [tab, setTab] = useState<AdminTab>("menu");
  const [cafe, setCafe] = useState<CafeConfig | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [reviews, setReviews] = useState<OrderReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Item editor state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [syncingFirestore, setSyncingFirestore] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadAll = useCallback(async () => {
    const bundle = await fetchCafeBundle(cafeSlug);
    setCafe(bundle.cafe);
    setCategories(bundle.categories);
    setItems(bundle.items);
    const [rev, ord] = await Promise.all([
      fetchCafeReviews(bundle.cafe.id),
      fetchOrders(bundle.cafe.id),
    ]);
    setReviews(rev);
    setOrders(ord);
    setLoading(false);
  }, [cafeSlug]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const cafeId = cafe?.id;
  useEffect(() => {
    if (!cafeId) return;
    return subscribeToCafeRealtime(cafeId, {
      onReviewsChange: async () => {
        const rev = await fetchCafeReviews(cafeId);
        setReviews(rev);
      },
      onOrdersChange: async () => {
        const ord = await fetchOrders(cafeId);
        setOrders(ord);
      },
    });
  }, [cafeId]);

  const analytics = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayOrders = orders.filter(
      (o) => new Date(o.createdAt).toDateString() === todayStr
    );
    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    const avgOrderValue =
      orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;

    const onlineOrders = orders.filter((o) => o.paymentMethod === "upi");
    const counterOrders = orders.filter((o) => o.paymentMethod === "counter");
    const onlineRevenue = onlineOrders.reduce((sum, o) => sum + o.total, 0);
    const counterRevenue = counterOrders.reduce((sum, o) => sum + o.total, 0);
    const onlinePct =
      orders.length > 0
        ? Math.round((onlineOrders.length / orders.length) * 100)
        : 0;

    const dishMap = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();
    orders.forEach((order) => {
      order.items.forEach((line) => {
        const prev = dishMap.get(line.name) ?? {
          name: line.name,
          qty: 0,
          revenue: 0,
        };
        dishMap.set(line.name, {
          name: line.name,
          qty: prev.qty + line.quantity,
          revenue: prev.revenue + line.lineTotal,
        });
      });
    });

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 3);

    return {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      totalOrdersCount: orders.length,
      totalRevenue,
      avgOrderValue,
      onlineCount: onlineOrders.length,
      counterCount: counterOrders.length,
      onlineRevenue,
      counterRevenue,
      onlinePct,
      topDishes,
    };
  }, [orders]);

  const handleToggleStock = async (item: MenuItem) => {
    const updated = { ...item, inStock: !item.inStock };
    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
    await saveMenuItem(updated, false);
    showToast(
      `${item.name} marked ${updated.inStock ? "In Stock" : "Out of Stock"}`
    );
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!cafe) return;
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    await deleteMenuItem(cafe.id, item.id);
    showToast(`Deleted "${item.name}"`);
  };

  const handleMoveCategory = async (index: number, dir: -1 | 1) => {
    if (!cafe) return;
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const saved = await reorderCategories(cafe.id, copy);
    setCategories(saved);
    showToast("Category order updated");
  };

  const handlePhotoUpload = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    if (!cafe) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadCafeImage(file, cafe.id);
      onDone(url);
      showToast("Photo uploaded");
    } catch {
      showToast("Could not upload photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSyncToFirestore = async () => {
    if (!cafe || syncingFirestore) return;
    setSyncingFirestore(true);
    try {
      const ok = await seedCafeToFirestore(cafe, categories, items);
      showToast(
        ok
          ? "Synced menu & branding to Firebase Firestore!"
          : "Firestore sync requires Firebase permissions or sign-in."
      );
    } catch {
      showToast("Firestore write blocked by security rules. Sign in or enable test mode.");
    } finally {
      setSyncingFirestore(false);
    }
  };

  const handleSaveItemForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const cleanItem: MenuItem = {
      ...editingItem,
      name: editingItem.name.trim(),
      description: editingItem.description.trim(),
      imageAlt: editingItem.imageAlt.trim() || editingItem.name.trim(),
    };
    const saved = await saveMenuItem(cleanItem, isNewItem);
    setItems((prev) =>
      isNewItem
        ? [...prev, saved]
        : prev.map((i) => (i.id === saved.id ? saved : i))
    );
    setEditingItem(null);
    showToast(isNewItem ? "Menu item added" : "Menu item saved");
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafe) return;
    const saved = await saveCafeBranding(cafe);
    setCafe(saved);
    showToast("Cafe branding saved & synced live!");
  };

  const toggleBadge = (badge: BadgeType) => {
    if (!editingItem) return;
    const exists = editingItem.badges.includes(badge);
    setEditingItem({
      ...editingItem,
      badges: exists
        ? editingItem.badges.filter((b) => b !== badge)
        : [...editingItem.badges, badge],
    });
  };

  if (loading || !cafe) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg text-ink">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  const skinVars = getSkinStyleVars(cafe.skin, cafe.accentOverride);

  return (
    <div
      style={skinVars as React.CSSProperties}
      className="min-h-dvh bg-bg text-ink"
    >
      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-accent/50 bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-ink shadow-glow"
        >
          <Check className="h-4 w-4 text-accent" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface/90 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} size={42} />
            <div>
              <h1 className="font-serif text-xl font-semibold sm:text-2xl">
                {cafe.name} · Studio
              </h1>
              <p className="text-xs text-muted">
                Menu CMS, Branding Skins & Table QR Cards
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${cafe.slug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Preview Guest Menu</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </Link>

            <Link
              href={`/${cafe.slug}/kitchen`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-ink"
            >
              <ChefHat className="h-3.5 w-3.5" />
              <span>Kitchen Board</span>
            </Link>

            <Link
              href="/master"
              className="inline-flex h-10 items-center rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/50"
            >
              All Cafes
            </Link>

            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event("techlifa_staff_signout"));
              }}
              className="inline-flex h-10 items-center rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-muted hover:text-ink"
            >
              Switch Auth
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto mt-3 flex max-w-6xl gap-2 overflow-x-auto pb-0.5">
          {(
            [
              {
                id: "orders",
                label: `Live Orders (${orders.length})`,
                icon: Receipt,
              },
              { id: "menu", label: "Menu & Stock", icon: Utensils },
              { id: "analytics", label: "Sales Analytics", icon: BarChart3 },
              { id: "branding", label: "Cafe Branding", icon: Palette },
              { id: "qr", label: "Table QR Cards", icon: QrCode },
              {
                id: "reviews",
                label: `Guest Reviews (${reviews.length})`,
                icon: Star,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
                  active
                    ? "bg-accent text-accent-ink"
                    : "border border-border bg-surface-elevated text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* TAB 0: LIVE ORDERS */}
        {tab === "orders" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">
                  All Cafe Orders ({orders.length})
                </h2>
                <p className="text-xs text-muted">
                  Synced live from Firestore. Tap status to update customer
                  tracker &amp; kitchen board.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ord = await fetchOrders(cafe.id);
                  setOrders(ord);
                  showToast("Orders refreshed");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3.5 text-xs font-semibold text-ink hover:border-accent"
              >
                <RefreshCw className="h-3.5 w-3.5 text-accent" />
                <span>Refresh Orders</span>
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center">
                <Receipt className="mx-auto h-9 w-9 text-muted" />
                <h3 className="mt-3 font-serif text-xl font-semibold text-ink">
                  No orders yet
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Orders placed from the QR menu appear here instantaneously.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {orders.map((order) => {
                  const nextMap: Record<OrderStatus, OrderStatus | null> = {
                    received: "preparing",
                    preparing: "ready",
                    ready: "served",
                    served: null,
                  };
                  const nextLabelMap: Record<OrderStatus, string> = {
                    received: "Accept & Prepare",
                    preparing: "Mark Ready",
                    ready: "Mark Served",
                    served: "Completed",
                  };
                  const nextStatus = nextMap[order.status];
                  return (
                    <article
                      key={order.id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-ink">
                                {order.tableNumber === "Dine-In"
                                  ? "Dine-In"
                                  : `Table ${order.tableNumber}`}
                              </span>
                              <span className="text-sm font-bold text-ink">
                                #{order.orderNumber}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-muted">
                              {order.customerName} ·{" "}
                              <span className="uppercase">
                                {order.paymentMethod === "upi"
                                  ? "Pay Online"
                                  : "Counter"}
                              </span>
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="inline-block rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-accent">
                              {order.status}
                            </span>
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                              <Clock className="h-3 w-3" />
                              {new Date(order.createdAt).toLocaleTimeString(
                                "en-IN",
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </p>
                          </div>
                        </div>

                        <ul className="mt-3 space-y-1.5 text-xs">
                          {order.items.map((line, i) => (
                            <li
                              key={i}
                              className="flex items-start justify-between gap-2"
                            >
                              <span className="text-ink">
                                <strong>{line.quantity}x</strong> {line.name}
                                {line.sizeName ? ` (${line.sizeName})` : ""}
                              </span>
                              <span className="tabular-nums text-muted">
                                {formatMoney(line.lineTotal, cafe.currencySymbol)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                        <span className="text-sm font-bold tabular-nums text-ink">
                          {formatMoney(order.total, cafe.currencySymbol)}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => generateOrderBillPdf(cafe, order)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent"
                          >
                            <FileDown className="h-3.5 w-3.5 text-accent" />
                            <span>Bill PDF</span>
                          </button>

                          {nextStatus ? (
                            <button
                              type="button"
                              onClick={async () => {
                                setOrders((prev) =>
                                  prev.map((o) =>
                                    o.id === order.id
                                      ? { ...o, status: nextStatus }
                                      : o
                                  )
                                );
                                const res = await updateOrderStatus(
                                  cafe.id,
                                  order.id,
                                  nextStatus
                                );
                                if (isFirebaseConfigured() && !res.remoteSynced) {
                                  showToast(
                                    "Updated locally only — Sign in with Firebase Auth (not Demo Portal) or allow orders update in Firestore Rules to sync live!"
                                  );
                                } else {
                                  showToast(
                                    `Order #${order.orderNumber} marked ${nextStatus}`
                                  );
                                }
                              }}
                              className="min-h-[38px] rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink"
                            >
                              {nextLabelMap[order.status]}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-400">
                              Served
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: MENU & STOCK */}
        {tab === "menu" && (
          <div className="space-y-8">
            {/* Category Order Bar */}
            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-ink">
                    Category Sequence
                  </h2>
                  <p className="text-xs text-muted">
                    Reorder how categories appear on the customer menu.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isFirebaseConfigured() && (
                    <button
                      type="button"
                      disabled={syncingFirestore}
                      onClick={handleSyncToFirestore}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-accent/50 bg-accent/10 px-4 text-xs font-semibold text-accent transition hover:bg-accent/20 disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {syncingFirestore
                          ? "Syncing..."
                          : "Sync Menu to Firestore"}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewItem(true);
                      setEditingItem(
                        EMPTY_ITEM(cafe.id, categories[0]?.id ?? "")
                      );
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Menu Item</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5"
                  >
                    <span className="text-sm font-semibold text-ink">
                      {idx + 1}. {cat.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveCategory(idx, -1)}
                        aria-label={`Move ${cat.name} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted hover:text-ink disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMoveCategory(idx, 1)}
                        aria-label={`Move ${cat.name} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted hover:text-ink disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Menu Items List */}
            <section className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink">
                Menu Items ({items.length})
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {items.map((item) => {
                  const catName =
                    categories.find((c) => c.id === item.categoryId)?.name ??
                    "Menu";
                  return (
                    <div
                      key={item.id}
                      className="flex gap-3.5 rounded-2xl border border-border bg-surface p-3.5"
                    >
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                        <ShimmerImage
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          sizes="96px"
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <DietaryMark isVeg={item.isVeg} />
                              <h3 className="truncate font-serif text-base font-semibold text-ink">
                                {item.name}
                              </h3>
                            </div>
                            <span className="shrink-0 text-sm font-bold text-accent">
                              {formatMoney(item.price, cafe.currencySymbol)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {catName} · {item.prepTimeMins}m
                            {item.isChefsPick ? " · Chef's Pick" : ""}
                          </p>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          {/* Out of Stock Switch */}
                          <button
                            type="button"
                            onClick={() => handleToggleStock(item)}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                              item.inStock
                                ? "border-veg/40 bg-veg/10 text-veg"
                                : "border-nonveg/40 bg-nonveg/10 text-nonveg"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.inStock ? "bg-veg" : "bg-nonveg"
                              }`}
                            />
                            {item.inStock ? "In Stock" : "Out of Stock"}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewItem(false);
                                setEditingItem(item);
                              }}
                              className="h-8 rounded-lg border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${item.name}`}
                              onClick={() => handleDeleteItem(item)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-nonveg hover:bg-nonveg/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: BRANDING & CONFIG */}
        {tab === "branding" && (
          <form
            onSubmit={handleSaveBranding}
            className="grid grid-cols-1 gap-6 lg:grid-cols-3"
          >
            <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 lg:col-span-2">
              <h2 className="font-serif text-xl font-semibold text-ink">
                Cafe Identity & Tax Configuration
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="brand-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Cafe Name
                  </label>
                  <input
                    id="brand-name"
                    type="text"
                    required
                    value={cafe.name}
                    onChange={(e) =>
                      setCafe({ ...cafe, name: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-whatsapp"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    WhatsApp Order Number
                  </label>
                  <input
                    id="brand-whatsapp"
                    type="text"
                    required
                    value={cafe.whatsappNumber}
                    onChange={(e) =>
                      setCafe({ ...cafe, whatsappNumber: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="brand-tagline"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Tagline
                  </label>
                  <input
                    id="brand-tagline"
                    type="text"
                    value={cafe.tagline}
                    onChange={(e) =>
                      setCafe({ ...cafe, tagline: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-upi"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    UPI ID
                  </label>
                  <input
                    id="brand-upi"
                    type="text"
                    value={cafe.upiId}
                    onChange={(e) =>
                      setCafe({ ...cafe, upiId: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="brand-currency"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted"
                    >
                      Symbol
                    </label>
                    <input
                      id="brand-currency"
                      type="text"
                      value={cafe.currencySymbol}
                      onChange={(e) =>
                        setCafe({ ...cafe, currencySymbol: e.target.value })
                      }
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="brand-gst"
                      className="block text-xs font-semibold uppercase tracking-wider text-muted"
                    >
                      GST %
                    </label>
                    <input
                      id="brand-gst"
                      type="number"
                      step="0.5"
                      min={0}
                      max={28}
                      value={cafe.gstPercent}
                      onChange={(e) =>
                        setCafe({
                          ...cafe,
                          gstPercent: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="brand-address"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Cafe Address
                  </label>
                  <input
                    id="brand-address"
                    type="text"
                    value={cafe.address}
                    onChange={(e) =>
                      setCafe({ ...cafe, address: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-wifi-ssid"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Guest Wi-Fi Name (SSID)
                  </label>
                  <input
                    id="brand-wifi-ssid"
                    type="text"
                    value={cafe.wifiSsid ?? ""}
                    onChange={(e) =>
                      setCafe({ ...cafe, wifiSsid: e.target.value })
                    }
                    placeholder="Cafewala_Guest"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-wifi-pass"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Guest Wi-Fi Password
                  </label>
                  <input
                    id="brand-wifi-pass"
                    type="text"
                    value={cafe.wifiPassword ?? ""}
                    onChange={(e) =>
                      setCafe({ ...cafe, wifiPassword: e.target.value })
                    }
                    placeholder="brew@2026"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="brand-google-review"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Google Review Link (4–5★ Booster)
                  </label>
                  <input
                    id="brand-google-review"
                    type="url"
                    value={cafe.googleReviewUrl ?? ""}
                    onChange={(e) =>
                      setCafe({ ...cafe, googleReviewUrl: e.target.value })
                    }
                    placeholder="https://g.page/r/your-cafe/review"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-muted">
                    Guests giving 4★ or 5★ see a 1-tap button to post on Google
                    Maps; 1–3★ stay private here.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="brand-owner-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Owner Access Email (optional lock)
                  </label>
                  <input
                    id="brand-owner-email"
                    type="email"
                    value={cafe.ownerEmail ?? ""}
                    onChange={(e) =>
                      setCafe({ ...cafe, ownerEmail: e.target.value })
                    }
                    placeholder="owner@cafe.in"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-muted">
                    When set, only this email (or Techlifa Super Admins) can open
                    this cafe&apos;s Admin &amp; Kitchen panels.
                  </p>
                </div>
              </div>

              {/* Logo Upload */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  Cafe Logo
                </span>
                <div className="mt-2 flex items-center gap-4">
                  <CafeLogo
                    name={cafe.name}
                    logoUrl={cafe.logoUrl}
                    size={54}
                  />
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3.5 text-xs font-semibold text-ink hover:border-accent">
                    <ImagePlus className="h-4 w-4 text-accent" />
                    <span>{uploadingPhoto ? "Uploading..." : "Upload Logo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handlePhotoUpload(f, (url) =>
                            setCafe({ ...cafe, logoUrl: url })
                          );
                        }
                      }}
                    />
                  </label>
                  {cafe.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setCafe({ ...cafe, logoUrl: null })}
                      className="text-xs text-muted hover:text-nonveg"
                    >
                      Use Monogram
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Skin Picker */}
            <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Atmosphere Skin
                </h2>
              </div>

              <div className="space-y-2.5">
                {Object.values(CAFE_SKINS).map((skin) => {
                  const selected = cafe.skin === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() =>
                        setCafe({
                          ...cafe,
                          skin: skin.id as CafeSkin,
                          accentOverride: null,
                        })
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-accent bg-accent/15"
                          : "border-border bg-surface-elevated/60 hover:border-accent/40"
                      }`}
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15"
                        style={{ background: skin.previewBg }}
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ background: skin.previewAccent }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">
                          {skin.label}
                        </p>
                        <p className="truncate text-[11px] text-muted">
                          {skin.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-accent-ink shadow-glow"
              >
                <Save className="h-4 w-4" />
                <span>Save Branding</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: QR GENERATOR */}
        {tab === "qr" && <QrGeneratorPanel cafe={cafe} />}

        {/* TAB 4: GUEST REVIEWS */}
        {tab === "reviews" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">
                  Guest Reviews &amp; Ratings
                </h2>
                <p className="text-xs text-muted">
                  Collected automatically from guests after their order is
                  marked Served.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-2.5">
                <Star className="h-5 w-5 fill-accent text-accent" />
                <div>
                  <p className="text-lg font-bold tabular-nums text-ink">
                    {reviews.length > 0
                      ? (
                          reviews.reduce((sum, r) => sum + r.rating, 0) /
                          reviews.length
                        ).toFixed(1)
                      : "5.0"}
                    <span className="text-xs font-normal text-muted"> / 5</span>
                  </p>
                  <p className="text-[11px] text-muted">
                    {reviews.length}{" "}
                    {reviews.length === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center">
                <Star className="mx-auto h-9 w-9 text-muted" />
                <h3 className="mt-3 font-serif text-xl font-semibold text-ink">
                  No guest reviews yet
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Mark an order as <strong>Served</strong> on the Kitchen Board
                  and submit a rating from the customer tracker to see it here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-2xl border border-border bg-surface p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">
                          {rev.customerName}
                        </p>
                        <p className="text-[11px] text-muted">
                          #{rev.orderNumber} ·{" "}
                          {rev.tableNumber === "Dine-In"
                            ? "Dine-In"
                            : `Table ${rev.tableNumber}`}{" "}
                          ·{" "}
                          {new Date(rev.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating
                                ? "fill-accent text-accent"
                                : "text-muted/30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {rev.tags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {rev.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-medium text-accent"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {rev.comment && (
                      <p className="mt-2.5 text-sm leading-relaxed text-ink/90">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SALES ANALYTICS */}
        {tab === "analytics" && (
          <div className="space-y-6">
            {/* Top KPI Grid */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/15 via-surface to-surface p-4 shadow-glow">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Today&apos;s Revenue
                </p>
                <p className="mt-2 font-serif text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {formatMoney(analytics.todayRevenue, cafe.currencySymbol)}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {analytics.todayOrdersCount} orders today
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Total Revenue
                </p>
                <p className="mt-2 font-serif text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {formatMoney(analytics.totalRevenue, cafe.currencySymbol)}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Across {analytics.totalOrdersCount} orders
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Avg Order Value
                </p>
                <p className="mt-2 font-serif text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {formatMoney(analytics.avgOrderValue, cafe.currencySymbol)}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                  <TrendingUp className="h-3 w-3" />
                  <span>With pairings &amp; add-ons</span>
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Guest Rating
                </p>
                <p className="mt-2 font-serif text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {reviews.length > 0
                    ? (
                        reviews.reduce((sum, r) => sum + r.rating, 0) /
                        reviews.length
                      ).toFixed(1)
                    : "5.0"}
                  <span className="text-base text-accent"> ★</span>
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {reviews.length} guest{" "}
                  {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Online vs Counter Payment Split */}
              <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Payment Split
                  </h2>
                  <span className="text-xs font-medium text-muted">
                    {analytics.totalOrdersCount} total orders
                  </span>
                </div>

                <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-500"
                    style={{ width: `${analytics.onlinePct}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-accent/30 bg-accent/10 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                      <Smartphone className="h-4 w-4" />
                      <span>Pay Online (UPI)</span>
                    </div>
                    <p className="mt-2 text-lg font-bold tabular-nums text-ink">
                      {formatMoney(
                        analytics.onlineRevenue,
                        cafe.currencySymbol
                      )}
                    </p>
                    <p className="text-[11px] text-muted">
                      {analytics.onlineCount} orders ({analytics.onlinePct}%)
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-elevated/70 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <CreditCard className="h-4 w-4 text-muted" />
                      <span>Pay at Counter</span>
                    </div>
                    <p className="mt-2 text-lg font-bold tabular-nums text-ink">
                      {formatMoney(
                        analytics.counterRevenue,
                        cafe.currencySymbol
                      )}
                    </p>
                    <p className="text-[11px] text-muted">
                      {analytics.counterCount} orders (
                      {analytics.totalOrdersCount > 0
                        ? 100 - analytics.onlinePct
                        : 0}
                      %)
                    </p>
                  </div>
                </div>
              </section>

              {/* Top 3 Bestselling Dishes */}
              <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Top 3 Bestselling Dishes
                  </h2>
                  <ShoppingBag className="h-4 w-4 text-accent" />
                </div>

                {analytics.topDishes.length === 0 ? (
                  <p className="mt-6 text-center text-sm text-muted">
                    Place an order to see live dish rankings.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-2.5">
                    {analytics.topDishes.map((dish, idx) => (
                      <li
                        key={dish.name}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated/60 px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-xs font-bold text-accent">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {dish.name}
                            </p>
                            <p className="text-[11px] text-muted">
                              {dish.qty} {dish.qty === 1 ? "unit" : "units"}{" "}
                              ordered
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-accent">
                          {formatMoney(dish.revenue, cafe.currencySymbol)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Edit / Add Item Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-editor-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveItemForm}
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-border bg-surface p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2
                id="item-editor-title"
                className="font-serif text-2xl font-semibold text-ink"
              >
                {isNewItem ? "Add Menu Item" : "Edit Menu Item"}
              </h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Photo Upload */}
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-border">
                  <ShimmerImage
                    src={editingItem.imageUrl}
                    alt={editingItem.imageAlt}
                    sizes="96px"
                  />
                </div>
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-elevated px-3.5 text-xs font-semibold text-ink hover:border-accent">
                  <ImagePlus className="h-4 w-4 text-accent" />
                  <span>
                    {uploadingPhoto ? "Uploading..." : "Upload Dish Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handlePhotoUpload(f, (url) =>
                          setEditingItem({ ...editingItem, imageUrl: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, name: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                    Category
                  </label>
                  <select
                    value={editingItem.categoryId}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        categoryId: e.target.value,
                      })
                    }
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                    Price ({cafe.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingItem.price}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        price: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      description: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                    Prep (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={editingItem.prepTimeMins}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        prepTimeMins: Number(e.target.value) || 5,
                      })
                    }
                    className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                    Diet
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        ...editingItem,
                        isVeg: !editingItem.isVeg,
                      })
                    }
                    className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated text-xs font-semibold text-ink"
                  >
                    <DietaryMark isVeg={editingItem.isVeg} />
                    <span>{editingItem.isVeg ? "Veg" : "Non-Veg"}</span>
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                    Highlight
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        ...editingItem,
                        isChefsPick: !editingItem.isChefsPick,
                      })
                    }
                    className={`mt-1 flex h-11 w-full items-center justify-center rounded-xl border text-xs font-semibold ${
                      editingItem.isChefsPick
                        ? "border-accent bg-accent/15 text-accent"
                        : "border-border bg-surface-elevated text-muted"
                    }`}
                  >
                    Chef&apos;s Pick
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  Badges
                </span>
                <div className="mt-1.5 flex gap-2">
                  {(["Bestseller", "Spicy", "New"] as BadgeType[]).map((b) => {
                    const active = editingItem.badges.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBadge(b)}
                        className={`h-9 rounded-full border px-3.5 text-xs font-semibold ${
                          active
                            ? "border-accent bg-accent text-accent-ink"
                            : "border-border bg-surface-elevated text-muted"
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-accent-ink shadow-glow"
            >
              <Save className="h-4 w-4" />
              <span>{isNewItem ? "Publish Item" : "Save Changes"}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
