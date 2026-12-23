"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  CafeConfig,
  CafeOrder,
  CartItem,
  CouponConfig,
  PaymentMethod,
} from "@/types/cafe";
import {
  AnimatedPrice,
  DietaryMark,
  RippleButton,
} from "@/components/ui/MotionPrimitives";
import {
  buildOrderNumber,
  calculateOrderTotals,
  formatMoney,
} from "@/lib/format";
import { placeOrder } from "@/lib/store";

interface CartSheetProps {
  open: boolean;
  cafe: CafeConfig;
  tableNumber: string;
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: CafeOrder) => void;
}

export function CartSheet({
  open,
  cafe,
  tableNumber,
  cart,
  onClose,
  onUpdateQty,
  onClearCart,
  onOrderPlaced,
}: CartSheetProps) {
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponConfig | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [manualTable, setManualTable] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const totals = calculateOrderTotals(cart, cafe.gstPercent, appliedCoupon);

  const handleApplyCoupon = (codeRaw?: string) => {
    const code = (codeRaw ?? couponInput).trim().toUpperCase();
    setCouponError(null);
    if (!code) return;

    const found = cafe.coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setCouponError("Coupon code not recognized.");
      return;
    }
    if (totals.subtotal < found.minOrder) {
      setCouponError(
        `Add ${formatMoney(found.minOrder - totals.subtotal, cafe.currencySymbol)} more to use ${found.code}.`
      );
      return;
    }
    setAppliedCoupon(found);
    setCouponInput(found.code);
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0 || submitting) return;
    const cleanName = customerName.trim();
    if (!cleanName) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setSubmitting(true);

    try {
      const orderId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `ord-${Date.now()}`;
      const now = new Date().toISOString();
      const order: CafeOrder = {
        id: orderId,
        orderNumber: buildOrderNumber(),
        cafeId: cafe.id,
        tableNumber: tableNumber || manualTable.trim() || "Dine-In",
        customerName: cleanName,
        customerNote: customerNote.trim() || undefined,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          isVeg: c.isVeg,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
          lineTotal: c.unitPrice * c.quantity,
          sizeName: c.selectedSize?.name ?? null,
          addonNames: c.selectedAddons.map((a) => a.name),
          ...(c.note.trim() ? { note: c.note.trim() } : {}),
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        couponCode: appliedCoupon && totals.discount > 0 ? appliedCoupon.code : null,
        gstAmount: totals.gstAmount,
        total: totals.total,
        paymentMethod,
        status: "received",
        createdAt: now,
        updatedAt: now,
      };

      const saved = await placeOrder(order);
      onClearCart();
      onOrderPlaced(saved);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 350, damping: 35 }}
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
                  {tableNumber ? `Table ${tableNumber}` : "Dine-In Order"}
                </p>
                <h2
                  id="cart-sheet-title"
                  className="font-serif text-2xl font-semibold text-ink"
                >
                  Your Order
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-elevated text-ink transition hover:border-accent/50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface-elevated text-accent">
                  <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-ink">
                  Your tray is empty
                </h3>
                <p className="mt-1.5 max-w-xs text-sm text-muted">
                  Explore our pour-overs, all-day sourdough plates, and desserts
                  to start your table order.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 min-h-[44px] rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-accent-ink"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
                  {/* Items */}
                  <ul className="space-y-3" aria-label="Cart items">
                    {cart.map((item) => (
                      <li
                        key={item.cartItemId}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface-elevated/60 p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <DietaryMark isVeg={item.isVeg} />
                            <h3 className="truncate text-sm font-semibold text-ink">
                              {item.name}
                            </h3>
                          </div>
                          {(item.selectedSize ||
                            item.selectedAddons.length > 0 ||
                            item.note) && (
                            <p className="mt-1 text-xs text-muted">
                              {[
                                item.selectedSize?.name,
                                ...item.selectedAddons.map((a) => a.name),
                                item.note ? `"${item.note}"` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                          <p className="mt-1.5 text-sm font-semibold text-accent">
                            {formatMoney(
                              item.unitPrice * item.quantity,
                              cafe.currencySymbol
                            )}
                          </p>
                        </div>

                        <div className="flex h-10 items-center rounded-xl border border-border bg-surface px-1">
                          <button
                            type="button"
                            aria-label={`Remove one ${item.name}`}
                            onClick={() => onUpdateQty(item.cartItemId, -1)}
                            className="flex h-9 w-8 items-center justify-center text-ink transition hover:text-accent"
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5 text-nonveg" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one ${item.name}`}
                            onClick={() => onUpdateQty(item.cartItemId, 1)}
                            className="flex h-9 w-8 items-center justify-center text-ink transition hover:text-accent"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Coupon Section */}
                  <div className="rounded-2xl border border-border bg-surface-elevated/45 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                      <Tag className="h-3.5 w-3.5 text-accent" />
                      <span>Promo Code</span>
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code (e.g. FIRST10)"
                        aria-label="Coupon code"
                        className="h-11 flex-1 rounded-xl border border-border bg-surface px-3.5 text-sm uppercase text-ink placeholder:normal-case placeholder:text-muted/60 focus:border-accent focus:outline-none"
                      />
                      {appliedCoupon ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput("");
                            setCouponError(null);
                          }}
                          className="h-11 rounded-xl border border-border px-4 text-xs font-semibold text-muted hover:text-ink"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApplyCoupon()}
                          className="h-11 rounded-xl bg-accent/15 px-4 text-xs font-semibold text-accent transition hover:bg-accent/25"
                        >
                          Apply
                        </button>
                      )}
                    </div>

                    {couponError && (
                      <p className="mt-2 text-xs text-nonveg">{couponError}</p>
                    )}
                    {appliedCoupon && totals.discount > 0 && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-veg">
                        <Check className="h-3.5 w-3.5" />
                        {appliedCoupon.code} applied — saving{" "}
                        {formatMoney(totals.discount, cafe.currencySymbol)}
                      </p>
                    )}

                    {cafe.coupons.length > 0 && !appliedCoupon && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {cafe.coupons.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => handleApplyCoupon(c.code)}
                            className="rounded-lg border border-dashed border-accent/40 bg-accent/5 px-2.5 py-1 text-[11px] font-medium text-accent transition hover:bg-accent/15"
                          >
                            {c.code} · {c.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Guest Name & Note */}
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="guest-name-input"
                        className="block text-xs font-semibold uppercase tracking-wider text-muted"
                      >
                        Your Name *
                      </label>
                      <input
                        id="guest-name-input"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (nameError) setNameError(false);
                        }}
                        placeholder="Enter your name"
                        className={`mt-1.5 h-11 w-full rounded-xl border bg-surface-elevated px-3.5 text-sm text-ink placeholder:text-muted/60 focus:outline-none ${
                          nameError
                            ? "border-nonveg"
                            : "border-border focus:border-accent"
                        }`}
                      />
                      {nameError && (
                        <p className="mt-1 text-xs text-nonveg">
                          Please enter your name to place the order.
                        </p>
                      )}
                    </div>

                    {!tableNumber && (
                      <div>
                        <label
                          htmlFor="table-number-input"
                          className="block text-xs font-semibold uppercase tracking-wider text-muted"
                        >
                          Table Number (Optional)
                        </label>
                        <input
                          id="table-number-input"
                          type="text"
                          value={manualTable}
                          onChange={(e) => setManualTable(e.target.value)}
                          placeholder="Leave blank for Dine-In / Counter"
                          className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="order-note-input"
                        className="block text-xs font-semibold uppercase tracking-wider text-muted"
                      >
                        Table Note (Optional)
                      </label>
                      <input
                        id="order-note-input"
                        type="text"
                        value={customerNote}
                        onChange={(e) => setCustomerNote(e.target.value)}
                        placeholder="Serve coffee with food, extra napkins..."
                        className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Payment Choice */}
                  <fieldset>
                    <legend className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Payment Option
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("upi")}
                        aria-pressed={paymentMethod === "upi"}
                        className={`flex min-h-[58px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          paymentMethod === "upi"
                            ? "border-accent bg-accent/12 text-ink shadow-sm"
                            : "border-border bg-surface-elevated/60 text-muted hover:text-ink"
                        }`}
                      >
                        <Smartphone className="h-4 w-4 shrink-0 text-accent" />
                        <div>
                          <div className="text-xs font-semibold">
                            Pay Online
                          </div>
                          <div className="text-[11px] text-muted">
                            UPI / GPay / PhonePe
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("counter")}
                        aria-pressed={paymentMethod === "counter"}
                        className={`flex min-h-[58px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          paymentMethod === "counter"
                            ? "border-accent bg-accent/12 text-ink shadow-sm"
                            : "border-border bg-surface-elevated/60 text-muted hover:text-ink"
                        }`}
                      >
                        <CreditCard className="h-4 w-4 shrink-0 text-accent" />
                        <div>
                          <div className="text-xs font-semibold">
                            Pay at Counter
                          </div>
                          <div className="text-[11px] text-muted">
                            Cash / Card at Desk
                          </div>
                        </div>
                      </button>
                    </div>
                    {paymentMethod === "upi" && cafe.upiId && (
                      <p className="mt-2 rounded-xl border border-accent/25 bg-accent/5 px-3 py-2 text-[11px] text-muted">
                        Instant UPI pay option ({cafe.upiId}) &amp; scannable
                        QR invoice open right after placing your order.
                      </p>
                    )}
                  </fieldset>

                  {/* Bill / GST Breakdown */}
                  <div className="space-y-2 rounded-2xl border border-border bg-surface-elevated/45 p-4 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>Item Subtotal</span>
                      <span className="tabular-nums text-ink">
                        {formatMoney(totals.subtotal, cafe.currencySymbol)}
                      </span>
                    </div>
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-veg">
                        <span>Coupon ({appliedCoupon?.code})</span>
                        <span className="tabular-nums">
                          -{formatMoney(totals.discount, cafe.currencySymbol)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-muted">
                      <span>CGST ({(cafe.gstPercent / 2).toFixed(1)}%)</span>
                      <span className="tabular-nums">
                        {cafe.currencySymbol}
                        {totals.cgst.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted">
                      <span>SGST ({(cafe.gstPercent / 2).toFixed(1)}%)</span>
                      <span className="tabular-nums">
                        {cafe.currencySymbol}
                        {totals.sgst.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-ink">
                      <span>Grand Total</span>
                      <AnimatedPrice
                        value={totals.total}
                        symbol={cafe.currencySymbol}
                        className="tabular-nums text-accent"
                      />
                    </div>
                  </div>
                </div>

                {/* Place Order CTA */}
                <div className="border-t border-border bg-surface/95 px-5 py-3.5 backdrop-blur-md">
                  <RippleButton
                    type="button"
                    disabled={submitting}
                    onClick={handlePlaceOrder}
                    className="flex h-12 w-full items-center justify-between rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink shadow-glow disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? "Sending to Kitchen..."
                        : tableNumber
                          ? `Place Order · Table ${tableNumber}`
                          : "Place Order"}
                    </span>
                    <AnimatedPrice
                      value={totals.total}
                      symbol={cafe.currencySymbol}
                      className="tabular-nums font-bold"
                    />
                  </RippleButton>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
