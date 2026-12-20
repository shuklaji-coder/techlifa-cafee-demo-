import { CafeConfig, CafeOrder, CartItem, CouponConfig } from "@/types/cafe";

export function formatMoney(amount: number, symbol = "₹"): string {
  const rounded = Math.round(amount);
  return `${symbol}${rounded.toLocaleString("en-IN")}`;
}

export function calculateOrderTotals(
  items: CartItem[],
  gstPercent: number,
  coupon: CouponConfig | null
) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  let discount = 0;
  if (coupon && subtotal >= coupon.minOrder) {
    discount =
      coupon.type === "percent"
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(coupon.value, subtotal);
  }

  const taxable = Math.max(0, subtotal - discount);
  const gstAmount = Math.round((taxable * gstPercent) / 100);
  const cgst = Math.round((gstAmount / 2) * 100) / 100;
  const sgst = Math.round((gstAmount - cgst) * 100) / 100;
  const total = Math.round(taxable + gstAmount);

  return {
    subtotal,
    discount,
    taxable,
    gstAmount,
    cgst,
    sgst,
    total,
  };
}

export function buildOrderNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `CW-${num}`;
}

export function buildWhatsAppOrderUrl(
  cafe: CafeConfig,
  order: CafeOrder
): string {
  const cleanPhone = cafe.whatsappNumber.replace(/[^0-9]/g, "");
  const lines = [
    `*New Table Order — ${cafe.name}*`,
    `Order: *#${order.orderNumber}*`,
    `Table: *${order.tableNumber}*`,
    `Guest: ${order.customerName}`,
    "",
    "*Items:*",
    ...order.items.map((item) => {
      const details = [
        item.sizeName,
        ...(item.addonNames || []),
        item.note ? `Note: ${item.note}` : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `• ${item.quantity}x ${item.name}${details ? ` (${details})` : ""} — ${formatMoney(item.lineTotal, cafe.currencySymbol)}`;
    }),
    "",
    `Subtotal: ${formatMoney(order.subtotal, cafe.currencySymbol)}`,
    order.discount > 0
      ? `Discount (${order.couponCode}): -${formatMoney(order.discount, cafe.currencySymbol)}`
      : null,
    `GST (${cafe.gstPercent}%): ${formatMoney(order.gstAmount, cafe.currencySymbol)}`,
    `*Total: ${formatMoney(order.total, cafe.currencySymbol)}*`,
    `Payment: ${order.paymentMethod === "upi" ? "Pay Online (UPI)" : "Pay at Counter"}`,
  ].filter(Boolean);

  const text = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${cleanPhone}?text=${text}`;
}

export function buildUpiDeepLink(
  cafe: CafeConfig,
  orderNumber: string,
  amount: number
): string {
  const params = new URLSearchParams({
    pa: cafe.upiId || "cafe@upi",
    pn: cafe.name,
    tn: `Order ${orderNumber}`,
    am: String(Math.round(amount)),
    cu: cafe.currency || "INR",
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Generates a lightweight warm SVG blur placeholder data URL for food photos.
 */
export function getWarmBlurDataUrl(accentHex = "#2A1F18"): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 6"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1D1510"/><stop offset="100%" stop-color="${accentHex}"/></linearGradient></defs><rect width="8" height="6" fill="url(#g)"/></svg>`;
  if (typeof window === "undefined") {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  }
  return `data:image/svg+xml;base64,${window.btoa(svg)}`;
}
