"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BellRing,
  Check,
  ChefHat,
  Clock,
  Copy,
  Eye,
  EyeOff,
  LayoutDashboard,
  MapPin,
  Minus,
  Palette,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import {
  CafeConfig,
  CafeOrder,
  CafeSkin,
  CartItem,
  MenuCategory,
  MenuItem,
} from "@/types/cafe";
import { CAFE_SKINS, getSkinStyleVars } from "@/lib/skins";
import { formatMoney } from "@/lib/format";
import {
  fetchCafeBundle,
  fetchOrderById,
  sendTableRequest,
  subscribeToCafeRealtime,
  subscribeToOrderById,
} from "@/lib/store";
import {
  AnimatedPrice,
  CafeLogo,
  DietaryMark,
  RippleButton,
  ShimmerImage,
} from "@/components/ui/MotionPrimitives";
import { WelcomeSplash } from "./WelcomeSplash";
import { ItemSheet } from "./ItemSheet";
import { CartSheet } from "./CartSheet";
import { OrderTrackerSheet } from "./OrderTrackerSheet";
import { TechlifaPromoBanner } from "./TechlifaPromoBanner";

interface MenuExperienceProps {
  initialCafe: CafeConfig;
  initialCategories: MenuCategory[];
  initialItems: MenuItem[];
  tableNumber: string;
}

interface FlyingOrb {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  imageUrl: string;
}

export function MenuExperience({
  initialCafe,
  initialCategories,
  initialItems,
  tableNumber,
}: MenuExperienceProps) {
  const prefersReduced = useReducedMotion();

  const [cafe, setCafe] = useState<CafeConfig>(initialCafe);
  const [categories, setCategories] =
    useState<MenuCategory[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [previewSkin, setPreviewSkin] = useState<CafeSkin | null>(null);

  const [showWelcome, setShowWelcome] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    initialCategories[0]?.id ?? ""
  );

  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);
  const [flyingOrbs, setFlyingOrbs] = useState<FlyingOrb[]>([]);

  const [activeOrder, setActiveOrder] = useState<CafeOrder | null>(null);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [waiterToast, setWaiterToast] = useState(false);
  const [skinMenuOpen, setSkinMenuOpen] = useState(false);
  const [showWifiPassword, setShowWifiPassword] = useState(true);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [wifiQrOpen, setWifiQrOpen] = useState(false);
  const [wifiQrDataUrl, setWifiQrDataUrl] = useState<string>("");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const cartBarRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Register GSAP ScrollTrigger once on client
  useEffect(() => {
    if (typeof window !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
    }
  }, []);

  // GSAP Hero Split-Character Wave (runs as the WelcomeSplash curtain lifts)
  useEffect(() => {
    if (prefersReduced || showWelcome || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".gsap-hero-char",
        { yPercent: 115, opacity: 0, rotateX: -35 },
        {
          yPercent: 0,
          opacity: 1,
          rotateX: 0,
          stagger: 0.032,
          duration: 0.72,
          ease: "power4.out",
          clearProps: "transform",
        }
      );
      gsap.fromTo(
        ".gsap-hero-sub",
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.08,
          duration: 0.55,
          delay: 0.16,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [showWelcome, prefersReduced, cafe.name]);

  // Scroll-linked parallax, scale & top reading progress bar
  const { scrollY, scrollYProgress } = useScroll();
  const heroImageY = useTransform(scrollY, [0, 340], [0, 64]);
  const heroImageScale = useTransform(scrollY, [0, 340], [1.06, 1]);
  const heroOpacity = useTransform(scrollY, [0, 260], [1, 0.3]);
  const heroContentY = useTransform(scrollY, [0, 260], [0, -22]);

  // Sync latest local/Supabase state on mount & via Realtime
  const refreshBundle = useCallback(async () => {
    const bundle = await fetchCafeBundle(initialCafe.slug);
    setCafe(bundle.cafe);
    setCategories(bundle.categories);
    setItems(bundle.items);
  }, [initialCafe.slug]);

  useEffect(() => {
    refreshBundle();

    // Restore persisted cart & active order for this cafe/table
    try {
      const savedCart = window.localStorage.getItem(
        `techlifa_cart_${initialCafe.slug}_${tableNumber}`
      );
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedOrder = window.localStorage.getItem(
        `techlifa_active_order_${initialCafe.slug}_${tableNumber}`
      );
      if (savedOrder) {
        const parsed = JSON.parse(savedOrder) as CafeOrder;
        setActiveOrder(parsed);
        // Immediately sync latest status from Firestore in case it changed while closed
        fetchOrderById(initialCafe.id, parsed.id).then((fresh) => {
          if (fresh) setActiveOrder(fresh);
        });
      }
    } catch {
      // Ignore storage errors
    }

    const unsub = subscribeToCafeRealtime(initialCafe.id, {
      onMenuChange: refreshBundle,
      onCafeChange: refreshBundle,
    });
    return unsub;
  }, [initialCafe.id, initialCafe.slug, tableNumber, refreshBundle]);

  // Direct realtime listener on the active order document
  const activeOrderId = activeOrder?.id;
  useEffect(() => {
    if (!activeOrderId) return;
    return subscribeToOrderById(initialCafe.id, activeOrderId, (fresh) => {
      setActiveOrder(fresh);
    });
  }, [initialCafe.id, activeOrderId]);

  // Persist cart & active order locally for resilience
  useEffect(() => {
    try {
      window.localStorage.setItem(
        `techlifa_cart_${initialCafe.slug}_${tableNumber}`,
        JSON.stringify(cart)
      );
    } catch {
      // Ignore
    }
  }, [cart, initialCafe.slug, tableNumber]);

  useEffect(() => {
    if (!activeOrder) return;
    try {
      window.localStorage.setItem(
        `techlifa_active_order_${initialCafe.slug}_${tableNumber}`,
        JSON.stringify(activeOrder)
      );
    } catch {
      // Ignore
    }
  }, [activeOrder, initialCafe.slug, tableNumber]);

  // Online/offline detection
  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Filtered menu items
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.badges.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [items, vegOnly, searchQuery]);

  // GSAP ScrollTrigger.batch staggered reveal for menu dish cards
  useEffect(() => {
    if (prefersReduced || !rootRef.current) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".gsap-menu-card");
      if (cards.length === 0) return;

      gsap.set(cards, { opacity: 0, y: 26, scale: 0.97 });
      ScrollTrigger.batch(cards, {
        start: "top 90%",
        once: true,
          onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.62,
            stagger: 0.075,
            ease: "power3.out",
            overwrite: true,
            clearProps: "transform",
          });
        },
      });
      requestAnimationFrame(() => ScrollTrigger.refresh(true));
    }, rootRef);

    return () => ctx.revert();
  }, [filteredItems, prefersReduced]);

  const chefsPicks = useMemo(
    () =>
      items.filter(
        (i) => i.isChefsPick && i.inStock && (!vegOnly || i.isVeg)
      ),
    [items, vegOnly]
  );

  // Scroll-spy via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          const catId = visible[0].target.getAttribute("data-category-id");
          if (catId) setActiveCategoryId(catId);
        }
      },
      {
        rootMargin: "-140px 0px -60% 0px",
        threshold: 0.05,
      }
    );

    categories.forEach((c) => {
      const el = sectionRefs.current[c.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [categories, filteredItems]);

  const scrollToCategory = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    const el = sectionRefs.current[categoryId];
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 128;
    window.scrollTo({
      top: y,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  // Fly-to-cart animation helper
  const launchFlyOrb = (
    originEl: HTMLElement | null,
    imageUrl: string
  ) => {
    if (prefersReduced || !originEl) return;
    const startRect = originEl.getBoundingClientRect();
    const endRect = cartBarRef.current?.getBoundingClientRect();
    const endX = endRect
      ? endRect.left + endRect.width * 0.25
      : window.innerWidth / 2;
    const endY = endRect ? endRect.top + 20 : window.innerHeight - 44;

    const orbId = Date.now() + Math.random();
    setFlyingOrbs((prev) => [
      ...prev,
      {
        id: orbId,
        startX: startRect.left + startRect.width / 2,
        startY: startRect.top + startRect.height / 2,
        endX,
        endY,
        imageUrl,
      },
    ]);
    setTimeout(() => {
      setFlyingOrbs((prev) => prev.filter((o) => o.id !== orbId));
    }, 560);
  };

  const addCartItem = (newItem: CartItem, originEl?: HTMLElement | null) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.cartItemId === newItem.cartItemId);
      if (existing) {
        return prev.map((c) =>
          c.cartItemId === newItem.cartItemId
            ? { ...c, quantity: c.quantity + newItem.quantity }
            : c
        );
      }
      return [...prev, newItem];
    });
    setCartBounceKey((k) => k + 1);
    if (originEl) launchFlyOrb(originEl, newItem.imageUrl);
  };

  const quickAddMenuItem = (
    item: MenuItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (!item.inStock) return;
    const defaultSize = item.sizes[0] ?? null;
    const unitPrice = item.price + (defaultSize?.priceDelta ?? 0);
    const cartItemId = `${item.id}::${defaultSize?.id ?? "std"}::::`;

    addCartItem(
      {
        cartItemId,
        menuItemId: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        basePrice: item.price,
        selectedSize: defaultSize,
        selectedAddons: [],
        note: "",
        quantity: 1,
        unitPrice,
      },
      e.currentTarget
    );
  };

  const getItemQuantityInCart = (menuItemId: string) =>
    cart
      .filter((c) => c.menuItemId === menuItemId)
      .reduce((sum, c) => sum + c.quantity, 0);

  const adjustMenuItemQty = (
    item: MenuItem,
    delta: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setCart((prev) => {
      // Target the most recently added entry for this menu item
      const idx = [...prev]
        .reverse()
        .findIndex((c) => c.menuItemId === item.id);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== realIdx);
      }
      return prev.map((c, i) =>
        i === realIdx ? { ...c, quantity: nextQty } : c
      );
    });
    if (delta > 0) {
      setCartBounceKey((k) => k + 1);
      launchFlyOrb(e.currentTarget, item.imageUrl);
    }
  };

  const updateCartItemQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartItemId === cartItemId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const totalCartPrice = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const handleQuickCallWaiter = async () => {
    await sendTableRequest(cafe.id, tableNumber || "Dine-In", "call_waiter");
    setWaiterToast(true);
    setTimeout(() => setWaiterToast(false), 4000);
  };

  useEffect(() => {
    if (!wifiQrOpen || !cafe.wifiSsid) return;
    const ssid = cafe.wifiSsid;
    const pass = cafe.wifiPassword ?? "";
    const payload = pass
      ? `WIFI:T:WPA;S:${ssid};P:${pass};;`
      : `WIFI:T:nopass;S:${ssid};;`;
    QRCode.toDataURL(payload, {
      width: 220,
      margin: 1,
      color: { dark: "#120D0A", light: "#FFFDF9" },
    })
      .then(setWifiQrDataUrl)
      .catch(() => {});
  }, [wifiQrOpen, cafe.wifiSsid, cafe.wifiPassword]);

  const handleCopyWifiPassword = async () => {
    if (!cafe.wifiPassword) return;
    try {
      await navigator.clipboard.writeText(cafe.wifiPassword);
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2500);
    } catch {
      // Ignore clipboard failures on insecure origins
    }
  };

  const activeSkin = previewSkin ?? cafe.skin;
  const skinVars = getSkinStyleVars(activeSkin, previewSkin ? null : cafe.accentOverride);

  return (
    <div
      ref={rootRef}
      style={skinVars as React.CSSProperties}
      className="relative min-h-dvh bg-bg text-ink transition-colors duration-300"
    >
      {/* Subtle Ambient Top Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-96 bg-[radial-gradient(ellipse_at_50%_0%,rgb(var(--skin-accent)/0.08),transparent_70%)]"
      />
      {/* Scroll Progress Hairline */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className="fixed left-0 right-0 top-0 z-50 h-[2px] origin-left bg-accent"
        />
      )}

      {/* 1.5s Welcome QR Scan Moment */}
      <WelcomeSplash
        cafe={cafe}
        tableNumber={tableNumber}
        visible={showWelcome}
        onComplete={() => setShowWelcome(false)}
      />

      {/* Flying Item Orbs into Cart Bar */}
      <AnimatePresence>
        {flyingOrbs.map((orb) => (
          <motion.div
            key={orb.id}
            aria-hidden="true"
            initial={{
              position: "fixed",
              left: orb.startX - 18,
              top: orb.startY - 18,
              width: 36,
              height: 36,
              scale: 1,
              opacity: 1,
              zIndex: 60,
            }}
            animate={{
              left: orb.endX - 12,
              top: orb.endY - 12,
              scale: 0.4,
              opacity: 0.25,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none overflow-hidden rounded-full border-2 border-accent shadow-glow"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={orb.imageUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Offline Mode — Browsing cached menu. Reconnect to send order.
          </span>
        </div>
      )}

      {/* Waiter Toast */}
      <AnimatePresence>
        {waiterToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border border-accent/50 bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-ink shadow-glow"
          >
            {tableNumber
              ? `Waiter notified for Table ${tableNumber}`
              : "Waiter notified"}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Header with Subtle Parallax */}
      <header
        ref={heroRef}
        className="relative overflow-hidden border-b border-border/60"
      >
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { y: heroImageY, scale: heroImageScale, opacity: heroOpacity }
          }
          className="absolute inset-0"
          aria-hidden="true"
        >
          <ShimmerImage
            src={cafe.heroImageUrl}
            alt={`${cafe.name} espresso bar interior`}
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-bg" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_35%,rgb(var(--skin-accent)/0.18),transparent_55%)]" />
        </motion.div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6">
          {/* Top Utility Navigation for Owners & Demo Skin Preview */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur-xl">
              <QrCode className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>{tableNumber ? `Table ${tableNumber}` : "Dine-In Menu"}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Live Skin Previewer */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSkinMenuOpen((v) => !v)}
                  aria-expanded={skinMenuOpen}
                  aria-label="Preview color skins"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-xl transition hover:ring-accent/70"
                >
                  <Palette className="h-3.5 w-3.5 text-accent" />
                  <span className="hidden sm:inline">Theme</span>
                </button>

                {skinMenuOpen && (
                  <div className="absolute right-0 top-11 z-40 w-48 rounded-2xl border border-border bg-surface/95 p-2 shadow-2xl backdrop-blur-xl">
                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Preview Cafe Skins
                    </p>
                    {Object.values(CAFE_SKINS).map((skin) => (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => {
                          setPreviewSkin(skin.id);
                          setSkinMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                          activeSkin === skin.id
                            ? "bg-accent/15 font-semibold text-accent"
                            : "text-ink hover:bg-surface-elevated"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25"
                          style={{ background: skin.previewBg }}
                        />
                        <span>{skin.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleQuickCallWaiter}
                aria-label="Call waiter to table"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-xl transition hover:ring-accent/70"
              >
                <BellRing className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Waiter</span>
              </button>

              <Link
                href={`/${cafe.slug}/kitchen`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-xl transition hover:ring-accent/70"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <ChefHat className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Kitchen</span>
              </Link>

              <Link
                href={`/${cafe.slug}/admin`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-xl transition hover:ring-accent/70"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </div>
          </div>

          {/* Cafe Brand Identity */}
          <motion.div
            style={prefersReduced ? undefined : { y: heroContentY }}
            className="mt-8 flex items-end gap-4"
          >
            <CafeLogo
              name={cafe.name}
              logoUrl={cafe.logoUrl}
              size={64}
              className="ring-2 ring-accent/30 ring-offset-2 ring-offset-black/40"
            />
            <div className="min-w-0 flex-1">
              <p className="gsap-hero-sub text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">
                Techlifa Presents
              </p>
              <h1
                aria-label={cafe.name}
                className="mt-0.5 font-serif text-3xl font-semibold tracking-tight text-white sm:text-5xl [perspective:600px]"
              >
                {cafe.name.split("").map((char, idx) => (
                  <span
                    key={`${char}-${idx}`}
                    aria-hidden="true"
                    className="inline-block overflow-hidden align-bottom"
                  >
                    <span className="gsap-hero-char inline-block">
                      {char === " " ? "\u00A0" : char}
                    </span>
                  </span>
                ))}
              </h1>
              <p className="gsap-hero-sub mt-1.5 text-sm text-white/85">
                {cafe.tagline}
              </p>
            </div>
          </motion.div>

          {/* Address & Hospitality Highlights Strip */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {cafe.address && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] text-white/85 ring-1 ring-white/10 backdrop-blur-md">
                <MapPin className="h-3 w-3 shrink-0 text-accent" />
                <span className="truncate">{cafe.address}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/25 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Open · Freshly Brewed
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] text-white/80 ring-1 ring-white/10 backdrop-blur-md">
              <Clock className="h-3 w-3 text-accent" />
              Avg 6–12 min
            </span>
            {cafe.wifiSsid && (
              <a
                href="#cafe-wifi"
                className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-accent ring-1 ring-accent/35 backdrop-blur-md transition hover:bg-accent/15"
              >
                <Wifi className="h-3 w-3" />
                <span>Free Wi-Fi</span>
              </a>
            )}
          </div>
        </div>

        {/* Bottom Gold Hairline Accent */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-accent/45 to-transparent"
        />
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl pb-36">
        {/* Chef's Picks Continuous Left-to-Right Marquee */}
        {chefsPicks.length > 0 && (
          <section
            aria-labelledby="chefs-picks-heading"
            className="pt-6"
          >
            <div className="flex items-center justify-between px-4 sm:px-6">
              <div className="flex items-center gap-2">
                <motion.span
                  animate={prefersReduced ? undefined : { rotate: [0, 12, -12, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-flex"
                >
                  <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                </motion.span>
                <h2
                  id="chefs-picks-heading"
                  className="font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl"
                >
                  Chef&apos;s Picks
                </h2>
              </div>
              <span className="text-[11px] font-medium uppercase tracking-widest text-muted">
                House Signatures
              </span>
            </div>

            <div className="marquee-paused relative mt-3.5 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
              <div
                className={
                  prefersReduced
                    ? "no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-2 sm:px-6"
                    : "animate-marquee-ltr gap-3.5 pb-2"
                }
              >
                {(prefersReduced
                  ? chefsPicks
                  : [...chefsPicks, ...chefsPicks]
                ).map((item, idx) => {
                  const qty = getItemQuantityInCart(item.id);
                  const isDuplicate = idx >= chefsPicks.length;
                  return (
                    <motion.article
                      key={`${item.id}-${idx}`}
                      aria-hidden={isDuplicate ? true : undefined}
                      whileHover={prefersReduced ? undefined : { y: -4 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                      transition={{ type: "spring", stiffness: 360, damping: 24 }}
                      onClick={() => setSelectedItem(item)}
                      className="group w-[240px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-border bg-surface ring-1 ring-inset ring-white/[0.06] shadow-md transition-colors hover:border-accent/60 hover:shadow-glow"
                    >
                      <div className="relative h-36 w-full overflow-hidden">
                        <ShimmerImage
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          sizes="240px"
                          className="transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/20" />
                        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                          <DietaryMark isVeg={item.isVeg} />
                          <span className="rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-accent ring-1 ring-accent/30 backdrop-blur-md">
                            Chef&apos;s Pick
                          </span>
                        </div>
                        <span className="absolute bottom-2 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-md">
                          <Star className="h-3 w-3 fill-accent text-accent" />
                          {item.rating.toFixed(1)}
                        </span>
                      </div>

                      <div className="p-3.5">
                        <h3 className="truncate font-serif text-base font-semibold text-ink">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {item.prepTimeMins} min · House Signature
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold tabular-nums text-ink">
                            {formatMoney(item.price, cafe.currencySymbol)}
                          </span>

                          <AnimatePresence mode="wait" initial={false}>
                            {qty > 0 ? (
                              <motion.div
                                key="stepper"
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.85, opacity: 0 }}
                                transition={{ duration: 0.16 }}
                                onClick={(e) => e.stopPropagation()}
                                className="flex h-9 items-center rounded-xl border border-accent bg-accent/15 px-1 text-accent"
                              >
                                <button
                                  type="button"
                                  tabIndex={isDuplicate ? -1 : 0}
                                  aria-label={`Remove one ${item.name}`}
                                  onClick={(e) => adjustMenuItemQty(item, -1, e)}
                                  className="flex h-8 w-7 items-center justify-center"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-5 text-center text-xs font-bold tabular-nums text-ink">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  tabIndex={isDuplicate ? -1 : 0}
                                  aria-label={`Add one ${item.name}`}
                                  onClick={(e) => adjustMenuItemQty(item, 1, e)}
                                  className="flex h-8 w-7 items-center justify-center"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </motion.div>
                            ) : (
                              <motion.div
                                key="add-btn"
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.85, opacity: 0 }}
                                transition={{ duration: 0.16 }}
                              >
                                <RippleButton
                                  type="button"
                                  tabIndex={isDuplicate ? -1 : 0}
                                  onClick={(e) => quickAddMenuItem(item, e)}
                                  className="h-9 rounded-xl border border-accent/60 bg-accent/15 px-3.5 text-xs font-bold tracking-wider text-accent transition hover:bg-accent hover:text-accent-ink"
                                >
                                  ADD
                                </RippleButton>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Sticky Search + Veg Switch + Scroll-Spy Category Chips */}
        <div className="sticky top-0 z-30 mt-5 border-y border-border/80 bg-bg/85 px-4 py-3 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pour-over, sourdough, cheesecake..."
                aria-label="Search menu items"
                className="h-11 w-full rounded-xl border border-border bg-surface/90 pl-10 pr-9 text-sm text-ink placeholder:text-muted/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Veg-Only Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={vegOnly}
              aria-label="Vegetarian items only"
              onClick={() => setVegOnly((v) => !v)}
              className={`flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
                vegOnly
                  ? "border-veg bg-veg/15 text-veg"
                  : "border-border bg-surface text-muted hover:text-ink"
              }`}
            >
              <DietaryMark isVeg={true} />
              <span>Veg</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  vegOnly ? "bg-veg" : "bg-border"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    vegOnly ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Sticky Category Chips */}
          <nav
            aria-label="Menu categories"
            className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-0.5"
          >
            {categories.map((cat) => {
              const active = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => scrollToCategory(cat.id)}
                  className={`relative min-h-[38px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "text-accent-ink"
                      : "border border-border bg-surface text-muted hover:border-accent/40 hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="active-category-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-accent"
                    />
                  )}
                  <span className="relative z-10">{cat.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Menu Sections */}
        <div className="space-y-9 px-4 pt-6 sm:px-6">
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
              <UtensilsCrossed
                className="h-9 w-9 text-accent/70"
                aria-hidden="true"
              />
              <h3 className="mt-3 font-serif text-xl font-semibold text-ink">
                No matching dishes found
              </h3>
              <p className="mt-1 max-w-xs text-sm text-muted">
                Try clearing your search or turning off the Veg-only filter to
                browse the full menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setVegOnly(false);
                }}
                className="mt-5 min-h-[44px] rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-ink"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            categories.map((category) => {
              const catItems = filteredItems.filter(
                (i) => i.categoryId === category.id
              );
              if (catItems.length === 0) return null;

              return (
                <section
                  key={category.id}
                  data-category-id={category.id}
                  ref={(el) => {
                    sectionRefs.current[category.id] = el;
                  }}
                  aria-labelledby={`cat-heading-${category.id}`}
                >
                  <div className="relative mb-4 pb-2.5">
                    <div className="flex items-baseline justify-between overflow-hidden">
                      <motion.h2
                        id={`cat-heading-${category.id}`}
                        initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
                        whileInView={{ y: "0%", opacity: 1 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{
                          duration: 0.48,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="font-serif text-2xl font-semibold tracking-tight text-ink"
                      >
                        {category.name}
                      </motion.h2>
                      <span className="text-xs font-medium text-muted">
                        {catItems.length}{" "}
                        {catItems.length === 1 ? "selection" : "selections"}
                      </span>
                    </div>
                    <motion.div
                      aria-hidden="true"
                      initial={prefersReduced ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 0.55,
                        delay: 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute bottom-0 left-0 right-0 h-[1px] origin-left bg-gradient-to-r from-accent/60 via-border to-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                    {catItems.map((item) => {
                      const qty = getItemQuantityInCart(item.id);
                      return (
                        <motion.article
                          key={item.id}
                          whileHover={
                            prefersReduced || !item.inStock
                              ? undefined
                              : { y: -4 }
                          }
                          whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                          onClick={() => setSelectedItem(item)}
                          className={`gsap-menu-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-surface ring-1 ring-inset ring-white/[0.06] shadow-md transition-colors ${
                            item.inStock
                              ? "border-border hover:border-accent/60 hover:shadow-glow"
                              : "border-border/50 opacity-70"
                          }`}
                        >
                          {/* Large 4:3 Photo with shared layoutId */}
                          <motion.div
                            layoutId={`item-photo-${item.id}`}
                            className="relative aspect-[4/3] w-full overflow-hidden"
                          >
                            <ShimmerImage
                              src={item.imageUrl}
                              alt={item.imageAlt}
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
                              className={
                                item.inStock
                                  ? "transition-transform duration-500 group-hover:scale-105"
                                  : "grayscale"
                              }
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/25" />

                            {/* Top Badges */}
                            <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                              <DietaryMark isVeg={item.isVeg} size="md" />
                              {item.badges.map((badge) => (
                                <span
                                  key={badge}
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md ${
                                    badge === "Spicy"
                                      ? "bg-nonveg/90 text-white"
                                      : badge === "New"
                                        ? "bg-emerald-700/90 text-white"
                                        : "bg-accent text-accent-ink"
                                  }`}
                                >
                                  {badge}
                                </span>
                              ))}
                            </div>

                            {!item.inStock && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
                                <span className="rounded-full border border-white/25 bg-black/75 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-white">
                                  Sold Out
                                </span>
                              </div>
                            )}

                            {/* Bottom Rating & Prep time */}
                            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-medium text-white">
                              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 backdrop-blur-md">
                                <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                                {item.rating.toFixed(1)}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 backdrop-blur-md">
                                <Clock className="h-3 w-3 text-accent" />
                                {item.prepTimeMins}m
                              </span>
                            </div>
                          </motion.div>

                          {/* Details */}
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <h3 className="font-serif text-xl font-semibold leading-snug text-ink">
                                {item.name}
                              </h3>
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                                {item.description}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/50 pt-3">
                              <div className="flex flex-col">
                                <span className="text-base font-bold tabular-nums text-ink">
                                  {formatMoney(item.price, cafe.currencySymbol)}
                                </span>
                                {(item.sizes.length > 0 ||
                                  item.addons.length > 0) && (
                                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-accent/90">
                                    <SlidersHorizontal className="h-2.5 w-2.5" />
                                    Customizable
                                  </span>
                                )}
                              </div>

                              {!item.inStock ? (
                                <span className="text-xs font-semibold text-muted">
                                  Unavailable
                                </span>
                              ) : (
                                <AnimatePresence mode="wait" initial={false}>
                                  {qty > 0 ? (
                                    <motion.div
                                      key="card-stepper"
                                      initial={{ scale: 0.86, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.86, opacity: 0 }}
                                      transition={{ duration: 0.16 }}
                                      onClick={(e) => e.stopPropagation()}
                                      className="flex h-11 items-center rounded-xl border border-accent bg-accent/15 px-1 text-accent"
                                    >
                                      <button
                                        type="button"
                                        aria-label={`Decrease ${item.name} quantity`}
                                        onClick={(e) =>
                                          adjustMenuItemQty(item, -1, e)
                                        }
                                        className="flex h-10 w-9 items-center justify-center rounded-lg transition hover:bg-accent/20"
                                      >
                                        <Minus className="h-4 w-4" />
                                      </button>
                                      <span className="w-6 text-center text-sm font-bold tabular-nums text-ink">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`Increase ${item.name} quantity`}
                                        onClick={(e) =>
                                          adjustMenuItemQty(item, 1, e)
                                        }
                                        className="flex h-10 w-9 items-center justify-center rounded-lg transition hover:bg-accent/20"
                                      >
                                        <Plus className="h-4 w-4" />
                                      </button>
                                    </motion.div>
                                  ) : (
                                    <motion.div
                                      key="card-add"
                                      initial={{ scale: 0.86, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.86, opacity: 0 }}
                                      transition={{ duration: 0.16 }}
                                    >
                                      <RippleButton
                                        type="button"
                                        onClick={(e) => quickAddMenuItem(item, e)}
                                        className="flex h-11 min-w-[82px] items-center justify-center rounded-xl border border-accent/60 bg-accent/15 px-4 text-xs font-bold tracking-wider text-accent transition hover:bg-accent hover:text-accent-ink"
                                      >
                                        ADD
                                      </RippleButton>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              )}
                            </div>
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>

        {/* Complimentary Cafe Wi-Fi & Password Card */}
        {cafe.wifiSsid && (
          <section
            id="cafe-wifi"
            aria-label="Complimentary cafe Wi-Fi"
            className="mx-4 mt-10 scroll-mt-24 rounded-3xl border border-accent/35 bg-gradient-to-br from-surface via-surface-elevated/80 to-surface p-5 shadow-lg sm:mx-6 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent/40 bg-accent/15 text-accent shadow-glow">
                  <Wifi className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent">
                    Complimentary Guest Wi-Fi
                  </p>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    Stay Connected at {cafe.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWifiQrOpen((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink transition hover:border-accent/60"
              >
                <QrCode className="h-3.5 w-3.5 text-accent" />
                <span>{wifiQrOpen ? "Hide Wi-Fi QR" : "Scan to Connect"}</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-bg/60 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Network Name (SSID)
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-ink">
                  {cafe.wifiSsid}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-bg/60 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Wi-Fi Password
                  </p>
                  <p className="mt-1 truncate font-mono text-sm font-semibold text-accent">
                    {cafe.wifiPassword
                      ? showWifiPassword
                        ? cafe.wifiPassword
                        : "••••••••••"
                      : "Open Network"}
                  </p>
                </div>

                {cafe.wifiPassword && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowWifiPassword((v) => !v)}
                      aria-label={
                        showWifiPassword ? "Hide Wi-Fi password" : "Show Wi-Fi password"
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:text-ink"
                    >
                      {showWifiPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyWifiPassword}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink shadow-glow transition hover:opacity-95"
                    >
                      {wifiCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <AnimatePresence>
              {wifiQrOpen && wifiQrDataUrl && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 flex flex-col items-center rounded-2xl border border-border bg-bg/50 p-4 text-center">
                    <div className="overflow-hidden rounded-xl bg-[#FFFDF9] p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={wifiQrDataUrl}
                        alt={`Wi-Fi QR code for ${cafe.wifiSsid}`}
                        className="h-36 w-36"
                      />
                    </div>
                    <p className="mt-2.5 text-xs text-muted">
                      Scan with a second phone camera to join{" "}
                      <strong className="text-ink">{cafe.wifiSsid}</strong>{" "}
                      instantly.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        <motion.footer
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-4 mt-14 rounded-3xl border border-border/70 bg-surface/60 px-6 py-7 text-center backdrop-blur-md sm:mx-6"
        >
          <div className="mx-auto mb-3 flex justify-center">
            <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} size={42} />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-accent">
            Techlifa Presents
          </p>
          <p className="mt-1 font-serif text-lg font-semibold text-ink">
            {cafe.name}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Instant QR Table Ordering · Freshly Crafted to Order
          </p>
        </motion.footer>
      </main>

      {/* Floating Bottom Action Dock (Active Order Pill + Floating Cart Bar) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-3xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex flex-col gap-2.5">
          {/* Active Order Live Banner */}
          <AnimatePresence>
            {activeOrder && !trackerOpen && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                onClick={() => setTrackerOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-accent/45 bg-surface-elevated/95 px-4 py-2.5 text-left shadow-xl backdrop-blur-xl"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      Order #{activeOrder.orderNumber} ·{" "}
                      <span className="capitalize text-accent">
                        {activeOrder.status}
                      </span>
                    </p>
                    <p className="text-[11px] text-muted">
                      {activeOrder.status === "served"
                        ? "Order completed! Tap to rate your experience & view bill"
                        : "Tap to view live tracker, call waiter or WhatsApp receipt"}
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent">
                  {activeOrder.status === "served" ? "Review" : "Track"}
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Floating Cart Bar with spring bounce */}
          <AnimatePresence>
            {totalCartCount > 0 && (
              <motion.div
                ref={cartBarRef}
                key={cartBounceKey}
                initial={{
                  y: cartBounceKey === 0 ? 28 : 0,
                  opacity: cartBounceKey === 0 ? 0 : 1,
                  scale: 0.94,
                }}
                animate={{
                  y: 0,
                  opacity: 1,
                  scale: 1,
                }}
                exit={{ y: 28, opacity: 0, scale: 0.96 }}
                transition={{
                  type: "spring",
                  stiffness: 460,
                  damping: 20,
                }}
              >
                <RippleButton
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label={`View cart with ${totalCartCount} items`}
                  className="flex min-h-[56px] w-full items-center justify-between rounded-2xl bg-accent px-4 py-3 text-accent-ink shadow-glow"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-ink/15">
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold uppercase tracking-wider">
                        {totalCartCount}{" "}
                        {totalCartCount === 1 ? "Item" : "Items"} added
                      </p>
                      <p className="text-[11px] opacity-85">
                        {tableNumber ? `Table ${tableNumber} · Tap to review` : "Tap to review"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <AnimatedPrice
                      value={totalCartPrice}
                      symbol={cafe.currencySymbol}
                      className="text-base font-bold tabular-nums"
                    />
                    <span className="rounded-xl bg-accent-ink px-3 py-1.5 text-xs font-semibold text-accent">
                      View Cart
                    </span>
                  </div>
                </RippleButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 15s Techlifa Technologies Inquiry Banner */}
      <TechlifaPromoBanner
        hasBottomDockItems={totalCartCount > 0 || Boolean(activeOrder && !trackerOpen)}
      />

      {/* Item Customization Bottom Sheet */}
      <ItemSheet
        item={selectedItem}
        allItems={items}
        currencySymbol={cafe.currencySymbol}
        onClose={() => setSelectedItem(null)}
        onAddToCart={(ci) => addCartItem(ci, cartBarRef.current)}
      />

      {/* Cart & Checkout Sheet */}
      <CartSheet
        open={cartOpen}
        cafe={cafe}
        tableNumber={tableNumber}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartItemQty}
        onClearCart={() => setCart([])}
        onOrderPlaced={(order) => {
          setCartOpen(false);
          setActiveOrder(order);
          setTrackerOpen(true);
        }}
      />

      {/* Live Order Tracker & Confetti Sheet */}
      <OrderTrackerSheet
        open={trackerOpen}
        cafe={cafe}
        order={activeOrder}
        onOrderUpdate={(updated) => setActiveOrder(updated)}
        onClose={() => setTrackerOpen(false)}
      />
    </div>
  );
}
