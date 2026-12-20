"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Coffee,
  ExternalLink,
  FileDown,
  MessageCircle,
  Receipt,
  Sparkles,
  X,
} from "lucide-react";
import { CafeConfig, CafeOrder, OrderStatus } from "@/types/cafe";
import {
  buildUpiDeepLink,
  buildWhatsAppOrderUrl,
  formatMoney,
} from "@/lib/format";
import { generateOrderBillPdf } from "@/lib/bill-pdf";
import {
  fetchOrderById,
  sendTableRequest,
  subscribeToCafeRealtime,
} from "@/lib/store";
import { RippleButton } from "@/components/ui/MotionPrimitives";

interface OrderTrackerSheetProps {
  open: boolean;
  cafe: CafeConfig;
  order: CafeOrder | null;
  onOrderUpdate: (updated: CafeOrder) => void;
  onClose: () => void;
}

const STAGES: Array<{
  id: OrderStatus;
  label: string;
  subtitle: string;
  icon: typeof CheckCircle2;
}> = [
  {
    id: "received",
    label: "Received",
    subtitle: "Order synced to kitchen screen",
    icon: CheckCircle2,
  },
  {
    id: "preparing",
    label: "Preparing",
    subtitle: "Barista & kitchen are crafting your order",
    icon: ChefHat,
  },
  {
    id: "ready",
    label: "Ready",
    subtitle: "Plated & coming to your table shortly",
    icon: Sparkles,
  },
  {
    id: "served",
    label: "Served",
    subtitle: "Enjoy your time at our table",
    icon: Coffee,
  },
];

export function OrderTrackerSheet({
  open,
  cafe,
  order,
  onOrderUpdate,
  onClose,
}: OrderTrackerSheetProps) {
  const prefersReduced = useReducedMotion();
  const celebratedOrderRef = useRef<string | null>(null);
  const [waiterSent, setWaiterSent] = useState(false);
  const [billRequested, setBillRequested] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  // Fire confetti once per newly placed order
  useEffect(() => {
    if (!open || !order || prefersReduced) return;
    if (celebratedOrderRef.current === order.id) return;
    celebratedOrderRef.current = order.id;

    try {
      confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.65 },
        colors: ["#D4A857", "#F5EDE2", "#A3C985", "#E295A6"],
      });
    } catch {
      // Ignore confetti errors on headless browsers
    }
  }, [open, order, prefersReduced]);

  // Realtime subscription for order status changes
  const orderId = order?.id;
  useEffect(() => {
    if (!orderId) return;
    const syncOrder = async () => {
      const fresh = await fetchOrderById(cafe.id, orderId);
      if (fresh) onOrderUpdate(fresh);
    };

    const unsubscribe = subscribeToCafeRealtime(cafe.id, {
      onOrdersChange: syncOrder,
    });
    return unsubscribe;
  }, [cafe.id, orderId, onOrderUpdate]);

  if (!order) return null;

  const currentStageIndex = Math.max(
    0,
    STAGES.findIndex((s) => s.id === order.status)
  );
  const progressPct = ((currentStageIndex + 1) / STAGES.length) * 100;

  const handleCallWaiter = async () => {
    await sendTableRequest(cafe.id, order.tableNumber, "call_waiter", order.id);
    setWaiterSent(true);
    setTimeout(() => setWaiterSent(false), 5000);
  };

  const handleRequestBill = async () => {
    await sendTableRequest(cafe.id, order.tableNumber, "request_bill", order.id);
    setBillRequested(true);
    setShowReceipt(true);
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await generateOrderBillPdf(cafe, order);
      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 3500);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const whatsappUrl = buildWhatsAppOrderUrl(cafe, order);
  const upiUrl = buildUpiDeepLink(cafe, order.orderNumber, order.total);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-tracker-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-sheet sm:rounded-3xl"
          >
            {/* Top Gold Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none h-[2px] w-full bg-gradient-to-r from-transparent via-accent/80 to-transparent"
            />
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Live Tracker ·{" "}
                  {order.tableNumber === "Dine-In"
                    ? "Dine-In"
                    : `Table ${order.tableNumber}`}
                </p>
                <h2
                  id="order-tracker-title"
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  Order #{order.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Minimize order tracker"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-elevated text-ink transition hover:border-accent/50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Animated Checkmark Confirmation */}
              <div className="flex items-center gap-4 rounded-2xl border border-accent/30 bg-accent/10 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink shadow-glow">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                    <motion.path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Thank you, {order.customerName}!
                  </p>
                  <p className="text-xs text-muted">
                    Your order is live in the kitchen. Status updates appear
                    here automatically.
                  </p>
                </div>
              </div>

              {/* Smooth Tracker Progress */}
              <div className="rounded-2xl border border-border bg-surface-elevated/50 p-4">
                <div className="mb-3 flex items-center justify-between text-xs font-medium text-muted">
                  <span>Order Progress</span>
                  <span className="font-semibold text-accent">
                    {STAGES[currentStageIndex]?.label}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                  <motion.div
                    initial={{ width: "25%" }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ type: "spring", stiffness: 180, damping: 24 }}
                    className="h-full rounded-full bg-accent"
                  />
                </div>

                {/* 4 Stage Steps */}
                <ol className="mt-4 space-y-3">
                  {STAGES.map((stage, idx) => {
                    const done = idx <= currentStageIndex;
                    const active = idx === currentStageIndex;
                    const Icon = stage.icon;
                    return (
                      <li key={stage.id} className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            done
                              ? "border-accent bg-accent text-accent-ink"
                              : "border-border bg-surface text-muted"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                done ? "text-ink" : "text-muted"
                              }`}
                            >
                              {stage.label}
                            </span>
                            {active && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                                Live
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted">{stage.subtitle}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Service Actions: Call Waiter + Request Bill */}
              <div className="grid grid-cols-2 gap-2.5">
                <RippleButton
                  type="button"
                  onClick={handleCallWaiter}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-ink transition hover:border-accent/50"
                >
                  <BellRing className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>{waiterSent ? "Waiter Notified!" : "Call Waiter"}</span>
                </RippleButton>

                <RippleButton
                  type="button"
                  onClick={handleRequestBill}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-xs font-semibold text-ink transition hover:border-accent/50"
                >
                  <Receipt className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>
                    {billRequested ? "Bill Requested" : "Request Bill"}
                  </span>
                </RippleButton>
              </div>

              {/* WhatsApp, PDF Bill & UPI Deep Link */}
              <div className="space-y-2.5">
                <RippleButton
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-ink shadow-glow transition hover:opacity-95 disabled:opacity-60"
                >
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {downloadingPdf
                      ? "Generating PDF Bill..."
                      : pdfDownloaded
                        ? "PDF Bill Downloaded!"
                        : "Download PDF Bill (Tax Invoice)"}
                  </span>
                </RippleButton>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366]/15 px-4 py-3 text-sm font-semibold text-[#4CE582] ring-1 ring-[#25D366]/40 transition hover:bg-[#25D366]/25"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Send Order on WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                </a>

                {order.paymentMethod === "upi" && (
                  <a
                    href={upiUrl}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-xs font-semibold text-accent transition hover:bg-accent/20"
                  >
                    <span>
                      Pay {formatMoney(order.total, cafe.currencySymbol)} via
                      UPI ({cafe.upiId})
                    </span>
                  </a>
                )}
              </div>

              {/* Itemized Receipt (expandable or always toggleable) */}
              <div className="rounded-2xl border border-border bg-surface-elevated/40 p-4">
                <button
                  type="button"
                  onClick={() => setShowReceipt((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  <span>Order Summary ({order.items.length} items)</span>
                  <span className="text-accent">
                    {showReceipt ? "Hide" : "View Bill"} ·{" "}
                    {formatMoney(order.total, cafe.currencySymbol)}
                  </span>
                </button>

                {showReceipt && (
                  <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span className="text-ink">
                          {item.quantity}x {item.name}
                          {item.sizeName ? ` (${item.sizeName})` : ""}
                        </span>
                        <span className="tabular-nums text-muted">
                          {formatMoney(item.lineTotal, cafe.currencySymbol)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-border pt-2 text-muted">
                      <span>Subtotal</span>
                      <span>
                        {formatMoney(order.subtotal, cafe.currencySymbol)}
                      </span>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between text-veg">
                        <span>Discount</span>
                        <span>
                          -{formatMoney(order.discount, cafe.currencySymbol)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted">
                      <span>GST ({cafe.gstPercent}%)</span>
                      <span>
                        {formatMoney(order.gstAmount, cafe.currencySymbol)}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold text-ink">
                      <span>Total ({order.paymentMethod.toUpperCase()})</span>
                      <span className="text-accent">
                        {formatMoney(order.total, cafe.currencySymbol)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
