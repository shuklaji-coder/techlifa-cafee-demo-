"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BellRing,
  Check,
  ChefHat,
  Clock,
  FileDown,
  LayoutDashboard,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CafeConfig,
  CafeOrder,
  OrderStatus,
  TableRequest,
} from "@/types/cafe";
import { formatMoney } from "@/lib/format";
import { generateOrderBillPdf } from "@/lib/bill-pdf";
import { getSkinStyleVars } from "@/lib/skins";
import {
  fetchCafeBundle,
  fetchOrders,
  fetchTableRequests,
  resolveTableRequest,
  subscribeToCafeRealtime,
  updateOrderStatus,
} from "@/lib/store";
import {
  DEFAULT_CAFE_SLUG,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import { CafeLogo, DietaryMark } from "@/components/ui/MotionPrimitives";

const STATUS_META: Record<
  OrderStatus,
  { label: string; next?: OrderStatus; nextLabel?: string; badgeClass: string }
> = {
  received: {
    label: "Received",
    next: "preparing",
    nextLabel: "Accept & Prepare",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  preparing: {
    label: "Preparing",
    next: "ready",
    nextLabel: "Mark Ready",
    badgeClass: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  },
  ready: {
    label: "Ready",
    next: "served",
    nextLabel: "Mark Served",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  served: {
    label: "Served",
    badgeClass: "bg-white/10 text-muted border-border",
  },
};

function playChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 warm bell interval
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        0.16,
        ctx.currentTime + i * 0.14 + 0.02
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + i * 0.14 + 0.45
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.5);
    });
  } catch {
    // AudioContext may require user interaction first
  }
}

function formatAge(iso: string): string {
  const diffMins = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  return `${hrs}h ${diffMins % 60}m ago`;
}

export function KitchenBoard({
  cafeSlug = DEFAULT_CAFE_SLUG,
}: {
  cafeSlug?: string;
}) {
  const [cafe, setCafe] = useState<CafeConfig | null>(null);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [requests, setRequests] = useState<TableRequest[]>([]);
  const [filter, setFilter] = useState<"active" | OrderStatus>("active");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const prevReceivedIdsRef = useRef<Set<string>>(new Set());
  const prevRequestIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const loadData = useCallback(
    async (playAlertIfNew = false) => {
      const bundle = await fetchCafeBundle(cafeSlug);
      setCafe(bundle.cafe);

      const [freshOrders, freshReqs] = await Promise.all([
        fetchOrders(bundle.cafe.id),
        fetchTableRequests(bundle.cafe.id),
      ]);

      if (initializedRef.current && playAlertIfNew && soundEnabled) {
        const hasNewOrder = freshOrders.some(
          (o) =>
            o.status === "received" && !prevReceivedIdsRef.current.has(o.id)
        );
        const hasNewReq = freshReqs.some(
          (r) => !prevRequestIdsRef.current.has(r.id)
        );
        if (hasNewOrder || hasNewReq) {
          playChime();
        }
      }

      prevReceivedIdsRef.current = new Set(
        freshOrders.filter((o) => o.status === "received").map((o) => o.id)
      );
      prevRequestIdsRef.current = new Set(freshReqs.map((r) => r.id));
      initializedRef.current = true;

      setOrders(freshOrders);
      setRequests(freshReqs);
      setLoading(false);
    },
    [cafeSlug, soundEnabled]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const cafeId = cafe?.id;
  const loadDataRef = useRef(loadData);
  loadDataRef.current = loadData;

  useEffect(() => {
    if (!cafeId) return;
    const unsub = subscribeToCafeRealtime(cafeId, {
      onOrdersChange: () => loadDataRef.current(true),
      onRequestsChange: () => loadDataRef.current(true),
      onCafeChange: () => loadDataRef.current(false),
    });
    return unsub;
  }, [cafeId]);

  const handleAdvanceStatus = async (order: CafeOrder) => {
    if (!cafe) return;
    const next = STATUS_META[order.status].next;
    if (!next) return;
    // Optimistic update
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: next } : o))
    );
    const res = await updateOrderStatus(cafe.id, order.id, next);
    if (isFirebaseConfigured() && !res.remoteSynced) {
      setSyncWarning(
        "Status saved locally only — sign in with Firebase Auth (or allow order updates in Firestore Rules) to sync live to customer phones."
      );
      setTimeout(() => setSyncWarning(null), 6000);
    }
  };

  const handleResolveRequest = async (reqId: string) => {
    if (!cafe) return;
    setRequests((prev) => prev.filter((r) => r.id !== reqId));
    await resolveTableRequest(cafe.id, reqId);
  };

  const filteredOrders = useMemo(() => {
    if (filter === "active") {
      return orders.filter((o) => o.status !== "served");
    }
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const counts = useMemo(
    () => ({
      active: orders.filter((o) => o.status !== "served").length,
      received: orders.filter((o) => o.status === "received").length,
      preparing: orders.filter((o) => o.status === "preparing").length,
      ready: orders.filter((o) => o.status === "ready").length,
      served: orders.filter((o) => o.status === "served").length,
    }),
    [orders]
  );

  const skinVars = cafe
    ? getSkinStyleVars(cafe.skin, cafe.accentOverride)
    : undefined;

  return (
    <div
      style={skinVars as React.CSSProperties}
      className="min-h-dvh bg-bg text-ink"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {cafe && (
              <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} size={42} />
            )}
            <div>
              <div className="flex items-center gap-2">
                <ChefHat className="h-4 w-4 text-accent" />
                <h1 className="font-serif text-xl font-semibold sm:text-2xl">
                  Kitchen Display
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Live
                </span>
              </div>
              <p className="text-xs text-muted">
                {cafe?.name ?? "Loading..."} · One-tap ticket updates sync to
                guest phones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playChime();
              }}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                soundEnabled
                  ? "border-accent/50 bg-accent/15 text-accent"
                  : "border-border bg-surface-elevated text-muted"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span>{soundEnabled ? "Sound On" : "Muted"}</span>
            </button>

            <button
              type="button"
              onClick={() => loadData(false)}
              aria-label="Refresh kitchen orders"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              href={`/${cafe?.slug ?? cafeSlug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Menu</span>
            </Link>

            <Link
              href={`/${cafe?.slug ?? cafeSlug}/admin`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-ink"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>

            <Link
              href="/master"
              className="inline-flex h-10 items-center rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/40"
            >
              All Cafes
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {syncWarning && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-500/50 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-200"
          >
            {syncWarning}
          </div>
        )}
        {/* Live Table Service Alerts (Waiter / Bill Requests) */}
        <AnimatePresence>
          {requests.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              aria-label="Active table service requests"
              className="rounded-2xl border border-accent/50 bg-accent/10 p-4"
            >
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
                <BellRing className="h-4 w-4 animate-bounce" />
                <span>Table Service Alerts ({requests.length})</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-surface px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {req.tableNumber === "Dine-In"
                          ? "Dine-In Guest"
                          : `Table ${req.tableNumber}`}{" "}
                        ·{" "}
                        {req.requestType === "call_waiter"
                          ? "Needs Waiter"
                          : "Requested Bill"}
                      </p>
                      <p className="text-[11px] text-muted">
                        {formatAge(req.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResolveRequest(req.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-ink"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Done
                    </button>
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Status Filter Pills */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "active", label: `Active (${counts.active})` },
              { id: "received", label: `Received (${counts.received})` },
              { id: "preparing", label: `Preparing (${counts.preparing})` },
              { id: "ready", label: `Ready (${counts.ready})` },
              { id: "served", label: `Served (${counts.served})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-accent text-accent-ink"
                  : "border border-border bg-surface text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-border bg-surface"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
            <ChefHat className="mx-auto h-10 w-10 text-muted" />
            <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
              No orders in this queue
            </h2>
            <p className="mt-1 text-sm text-muted">
              Place a test order from the customer QR menu to watch it appear
              here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {filteredOrders.map((order) => {
                const meta = STATUS_META[order.status];
                return (
                  <motion.article
                    key={order.id}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-lg"
                  >
                    <div>
                      {/* Ticket Top */}
                      <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-accent-ink">
                              {order.tableNumber === "Dine-In"
                                ? "Dine-In"
                                : `Table ${order.tableNumber}`}
                            </span>
                            <span className="text-sm font-bold text-ink">
                              #{order.orderNumber}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-muted">
                            Guest:{" "}
                            <span className="font-medium text-ink">
                              {order.customerName}
                            </span>{" "}
                            ·{" "}
                            <span className="uppercase">
                              {order.paymentMethod}
                            </span>
                          </p>
                        </div>

                        <div className="text-right">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-muted">
                            <Clock className="h-3 w-3" />
                            {formatAge(order.createdAt)}
                          </p>
                        </div>
                      </div>

                      {/* Ordered Items */}
                      <ul className="mt-3 space-y-2.5">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="text-sm">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <DietaryMark isVeg={item.isVeg} />
                                <div>
                                  <span className="font-semibold text-ink">
                                    {item.quantity}x {item.name}
                                  </span>
                                  {(item.sizeName ||
                                    item.addonNames.length > 0) && (
                                    <p className="text-xs text-muted">
                                      {[item.sizeName, ...item.addonNames]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </p>
                                  )}
                                  {item.note && (
                                    <p className="mt-0.5 rounded bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">
                                      Note: {item.note}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {order.customerNote && (
                        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                          Table Note: {order.customerNote}
                        </div>
                      )}
                    </div>

                    {/* Footer Action */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="text-sm font-bold tabular-nums text-ink">
                        {formatMoney(
                          order.total,
                          cafe?.currencySymbol ?? "₹"
                        )}
                      </span>

                      <div className="flex items-center gap-2">
                        {cafe && (
                          <button
                            type="button"
                            onClick={() => generateOrderBillPdf(cafe, order)}
                            title="Download PDF Bill"
                            aria-label={`Download PDF bill for order ${order.orderNumber}`}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink transition hover:border-accent"
                          >
                            <FileDown className="h-3.5 w-3.5 text-accent" />
                            <span>Bill PDF</span>
                          </button>
                        )}

                        {meta.next ? (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(order)}
                            className="min-h-[40px] rounded-xl bg-accent px-3.5 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow transition hover:opacity-95 active:scale-[0.98]"
                          >
                            {meta.nextLabel}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-400">
                            Completed
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
