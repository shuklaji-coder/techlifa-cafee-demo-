"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Clock, Minus, Plus, Sparkles, Star, X } from "lucide-react";
import {
  CartItem,
  ItemAddonOption,
  ItemSizeOption,
  MenuItem,
} from "@/types/cafe";
import {
  AnimatedPrice,
  DietaryMark,
  RippleButton,
  ShimmerImage,
} from "@/components/ui/MotionPrimitives";
import { formatMoney } from "@/lib/format";

interface ItemSheetProps {
  item: MenuItem | null;
  allItems?: MenuItem[];
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: (cartItem: CartItem) => void;
}

export function ItemSheet({
  item,
  allItems = [],
  currencySymbol,
  onClose,
  onAddToCart,
}: ItemSheetProps) {
  const [selectedSize, setSelectedSize] = useState<ItemSizeOption | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<ItemAddonOption[]>([]);
  const [note, setNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [addedPairingIds, setAddedPairingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (item) {
      setSelectedSize(item.sizes[0] ?? null);
      setSelectedAddons([]);
      setNote("");
      setQuantity(1);
      setAddedPairingIds({});
    }
  }, [item]);

  // Smart Barista Pairing Upsells based on category & dietary preference
  const pairings = useMemo(() => {
    if (!item || allItems.length === 0) return [];
    const preferredCategories =
      item.categoryId === "cat-coffee" || item.categoryId === "cat-coolers"
        ? ["cat-desserts", "cat-kitchen"]
        : item.categoryId === "cat-kitchen"
          ? ["cat-coffee", "cat-coolers"]
          : ["cat-coffee", "cat-coolers"];

    return allItems
      .filter(
        (candidate) =>
          candidate.id !== item.id &&
          candidate.inStock &&
          (!item.isVeg || candidate.isVeg) &&
          preferredCategories.includes(candidate.categoryId)
      )
      .sort((a, b) => Number(b.isChefsPick) - Number(a.isChefsPick))
      .slice(0, 2);
  }, [item, allItems]);

  const handleAddPairing = (paired: MenuItem) => {
    const defaultSize = paired.sizes[0] ?? null;
    const unitPrice = paired.price + (defaultSize?.priceDelta ?? 0);
    onAddToCart({
      cartItemId: `${paired.id}::${defaultSize?.id ?? "std"}::::`,
      menuItemId: paired.id,
      name: paired.name,
      imageUrl: paired.imageUrl,
      isVeg: paired.isVeg,
      basePrice: paired.price,
      selectedSize: defaultSize,
      selectedAddons: [],
      note: "",
      quantity: 1,
      unitPrice,
    });
    setAddedPairingIds((prev) => ({ ...prev, [paired.id]: true }));
    setTimeout(() => {
      setAddedPairingIds((prev) => ({ ...prev, [paired.id]: false }));
    }, 1800);
  };

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  const unitPrice = useMemo(() => {
    if (!item) return 0;
    const sizeDelta = selectedSize?.priceDelta ?? 0;
    const addonsSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    return item.price + sizeDelta + addonsSum;
  }, [item, selectedSize, selectedAddons]);

  const totalPrice = unitPrice * quantity;

  const toggleAddon = (addon: ItemAddonOption) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleConfirm = () => {
    if (!item || !item.inStock) return;
    const addonKey = selectedAddons
      .map((a) => a.id)
      .sort()
      .join(",");
    const cartItemId = `${item.id}::${selectedSize?.id ?? "std"}::${addonKey}::${note.trim()}`;

    onAddToCart({
      cartItemId,
      menuItemId: item.id,
      name: item.name,
      imageUrl: item.imageUrl,
      isVeg: item.isVeg,
      basePrice: item.price,
      selectedSize,
      selectedAddons,
      note: note.trim(),
      quantity,
      unitPrice,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-sheet-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Spring Bottom Sheet */}
          <motion.div
            initial={{ y: "100%", opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{
              type: "spring",
              stiffness: 350,
              damping: 34,
              mass: 0.9,
            }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-sheet sm:rounded-3xl"
          >
            {/* Top Gold Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-gradient-to-r from-transparent via-accent/80 to-transparent"
            />
            {/* Drag Handle */}
            <div className="pointer-events-none absolute left-1/2 top-2.5 z-20 -translate-x-1/2 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-white/40" />
            </div>

            {/* Close button (>=44px tap target) */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close item details"
              className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Shared-element photo */}
            <motion.div
              layoutId={`item-photo-${item.id}`}
              className="relative h-60 w-full shrink-0 sm:h-68"
            >
              <ShimmerImage
                src={item.imageUrl}
                alt={item.imageAlt}
                sizes="(max-width: 640px) 100vw, 512px"
                priority
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-transparent to-black/30" />
            </motion.div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 pb-6 pt-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <DietaryMark isVeg={item.isVeg} size="md" />
                  {item.badges.map((badge) => (
                    <span
                      key={badge}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                        badge === "Spicy"
                          ? "bg-nonveg/15 text-nonveg"
                          : "bg-accent/15 text-accent"
                      }`}
                    >
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-xs font-medium text-muted">
                  <span className="inline-flex items-center gap-1 text-ink">
                    <Star
                      className="h-3.5 w-3.5 fill-accent text-accent"
                      aria-hidden="true"
                    />
                    {item.rating.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.prepTimeMins} min
                  </span>
                </div>
              </div>

              <h2
                id="item-sheet-title"
                className="mt-2.5 font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl"
              >
                {item.name}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {item.description}
              </p>

              {/* Size Options */}
              {item.sizes.length > 0 && (
                <fieldset className="mt-5">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Choose Size
                  </legend>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {item.sizes.map((size) => {
                      const active = selectedSize?.id === size.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          aria-pressed={active}
                          className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                            active
                              ? "border-accent bg-accent/12 text-ink shadow-sm"
                              : "border-border bg-surface-elevated/60 text-muted hover:border-accent/40 hover:text-ink"
                          }`}
                        >
                          <span className="font-medium">{size.name}</span>
                          <span className="text-xs font-semibold text-accent">
                            {size.priceDelta === 0
                              ? "Included"
                              : `+${formatMoney(size.priceDelta, currencySymbol)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* Add-ons */}
              {item.addons.length > 0 && (
                <fieldset className="mt-5">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Enhance Your Order
                  </legend>
                  <div className="mt-2.5 space-y-2">
                    {item.addons.map((addon) => {
                      const checked = selectedAddons.some(
                        (a) => a.id === addon.id
                      );
                      return (
                        <label
                          key={addon.id}
                          className={`flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                            checked
                              ? "border-accent bg-accent/12 text-ink"
                              : "border-border bg-surface-elevated/50 text-ink/90 hover:border-accent/40"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAddon(addon)}
                              className="h-4 w-4 rounded border-border accent-[rgb(var(--skin-accent))]"
                            />
                            <span className="font-medium">{addon.name}</span>
                          </span>
                          <span className="text-xs font-semibold text-accent">
                            +{formatMoney(addon.price, currencySymbol)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* Special Note */}
              <div className="mt-5">
                <label
                  htmlFor="item-special-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Kitchen Note (Optional)
                </label>
                <textarea
                  id="item-special-note"
                  rows={2}
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="E.g. Extra hot, less sugar, no chili flakes..."
                  className="mt-2 w-full rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
                />
              </div>

              {/* Smart Pairing Upsell ("Barista Recommends With This") */}
              {pairings.length > 0 && (
                <div className="mt-5 rounded-2xl border border-accent/25 bg-surface-elevated/55 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pairs Best With</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {pairings.map((paired) => {
                      const justAdded = Boolean(addedPairingIds[paired.id]);
                      return (
                        <div
                          key={paired.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/90 p-2"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                              <ShimmerImage
                                src={paired.imageUrl}
                                alt={paired.imageAlt}
                                sizes="48px"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <DietaryMark isVeg={paired.isVeg} />
                                <p className="truncate text-xs font-semibold text-ink">
                                  {paired.name}
                                </p>
                              </div>
                              <p className="mt-0.5 text-xs font-bold text-accent">
                                {formatMoney(paired.price, currencySymbol)}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddPairing(paired)}
                            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-bold transition ${
                              justAdded
                                ? "border-veg bg-veg/15 text-veg"
                                : "border-accent/60 bg-accent/15 text-accent hover:bg-accent hover:text-accent-ink"
                            }`}
                          >
                            {justAdded ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Bottom Bar */}
            <div className="flex items-center gap-3 border-t border-border bg-surface/95 px-5 py-3.5 backdrop-blur-md">
              {/* Quantity stepper */}
              <div className="flex h-12 items-center rounded-xl border border-border bg-surface-elevated px-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-11 w-10 items-center justify-center rounded-lg text-ink transition hover:bg-white/5"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-7 text-center text-sm font-semibold tabular-nums text-ink">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-11 w-10 items-center justify-center rounded-lg text-ink transition hover:bg-white/5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <RippleButton
                type="button"
                disabled={!item.inStock}
                onClick={handleConfirm}
                className="flex h-12 flex-1 items-center justify-between rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{item.inStock ? "Add to Order" : "Currently Sold Out"}</span>
                <AnimatedPrice
                  value={totalPrice}
                  symbol={currencySymbol}
                  className="tabular-nums font-bold"
                />
              </RippleButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
