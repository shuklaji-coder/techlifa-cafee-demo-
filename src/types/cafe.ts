export type CafeSkin = "espresso" | "matcha" | "rose" | "light";

export type BadgeType = "Bestseller" | "Spicy" | "New";

export type OrderStatus = "received" | "preparing" | "ready" | "served";

export type PaymentMethod = "upi" | "counter";

export type TableRequestType = "call_waiter" | "request_bill";

export interface CouponConfig {
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  label: string;
}

export interface CafeConfig {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logoUrl: string | null;
  heroImageUrl: string;
  skin: CafeSkin;
  accentOverride?: string | null;
  whatsappNumber: string;
  currency: string;
  currencySymbol: string;
  gstPercent: number;
  upiId: string;
  address: string;
  wifiSsid?: string;
  wifiPassword?: string;
  googleReviewUrl?: string;
  ownerEmail?: string;
  coupons: CouponConfig[];
}

export interface MenuCategory {
  id: string;
  cafeId: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface ItemSizeOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface ItemAddonOption {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  cafeId: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  imageAlt: string;
  isVeg: boolean;
  rating: number;
  prepTimeMins: number;
  badges: BadgeType[];
  isChefsPick: boolean;
  inStock: boolean;
  sizes: ItemSizeOption[];
  addons: ItemAddonOption[];
  sortOrder: number;
}

export interface CartItem {
  cartItemId: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  basePrice: number;
  selectedSize: ItemSizeOption | null;
  selectedAddons: ItemAddonOption[];
  note: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderedItemSnapshot {
  menuItemId: string;
  name: string;
  isVeg: boolean;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  sizeName?: string | null;
  addonNames: string[];
  note?: string;
}

export interface CafeOrder {
  id: string;
  orderNumber: string;
  cafeId: string;
  tableNumber: string;
  customerName: string;
  customerNote?: string;
  items: OrderedItemSnapshot[];
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  gstAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TableRequest {
  id: string;
  cafeId: string;
  tableNumber: string;
  orderId?: string | null;
  requestType: TableRequestType;
  resolved: boolean;
  createdAt: string;
}

export interface OrderReview {
  id: string;
  cafeId: string;
  orderId: string;
  orderNumber: string;
  tableNumber: string;
  customerName: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
}
