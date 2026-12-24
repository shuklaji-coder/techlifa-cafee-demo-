"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChefHat,
  Coffee,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { CafeConfig, CafeSkin } from "@/types/cafe";
import { CAFE_SKINS, getSkinStyleVars } from "@/lib/skins";
import { normalizeCafeSlug } from "@/lib/cafe-slugs";
import { createCafeInStore, fetchAllCafes } from "@/lib/store";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { CafeLogo } from "@/components/ui/MotionPrimitives";

interface NewCafeFormState {
  name: string;
  slug: string;
  tagline: string;
  address: string;
  whatsappNumber: string;
  upiId: string;
  gstPercent: number;
  skin: CafeSkin;
  wifiSsid: string;
  wifiPassword: string;
  googleReviewUrl: string;
  ownerEmail: string;
  seedStarterMenu: boolean;
}

const INITIAL_FORM: NewCafeFormState = {
  name: "",
  slug: "",
  tagline: "Specialty Coffee & All-Day Kitchen",
  address: "",
  whatsappNumber: "919580849709",
  upiId: "",
  gstPercent: 5,
  skin: "espresso",
  wifiSsid: "",
  wifiPassword: "brew@2026",
  googleReviewUrl: "",
  ownerEmail: "",
  seedStarterMenu: true,
};

export function MasterDashboard() {
  const [cafes, setCafes] = useState<CafeConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<NewCafeFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://cafewala.vercel.app");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const loadCafes = useCallback(async () => {
    setLoading(true);
    const list = await fetchAllCafes();
    setCafes(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCafes();
  }, [loadCafes]);

  const filteredCafes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cafes;
    return cafes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [cafes, search]);

  const handleNameChange = (value: string) => {
    const nextSlug = slugTouched ? form.slug : normalizeCafeSlug(value);
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: nextSlug,
    }));
  };

  const handleCopyUrl = async (slug: string) => {
    const url = `${origin}/${slug}?table=1`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied ${url}`);
    } catch {
      showToast(url);
    }
  };

  const handleCreateCafe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createCafeInStore({
        name: form.name,
        slug: form.slug || form.name,
        tagline: form.tagline,
        address: form.address,
        whatsappNumber: form.whatsappNumber,
        upiId: form.upiId,
        gstPercent: form.gstPercent,
        skin: form.skin,
        wifiSsid: form.wifiSsid,
        wifiPassword: form.wifiPassword,
        googleReviewUrl: form.googleReviewUrl,
        ownerEmail: form.ownerEmail,
        seedStarterMenu: form.seedStarterMenu,
      });

      setCafes((prev) =>
        [...prev, res.cafe].sort((a, b) => a.name.localeCompare(b.name))
      );
      setShowCreate(false);
      setSlugTouched(false);
      setForm(INITIAL_FORM);
      showToast(
        res.persistedToFirestore
          ? `${res.cafe.name} launched live in Firestore!`
          : `${res.cafe.name} created in local demo store!`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create cafe."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const skinVars = getSkinStyleVars("espresso");

  return (
    <div
      style={skinVars as React.CSSProperties}
      className="min-h-dvh bg-bg text-ink"
    >
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-accent/50 bg-surface-elevated px-4 py-2.5 text-xs font-semibold text-ink shadow-glow"
        >
          <Check className="h-4 w-4 text-accent" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/40 bg-accent/15 text-accent">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-semibold sm:text-2xl">
                  Techlifa Multi-Cafe Hub
                </h1>
                <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                  {cafes.length} {cafes.length === 1 ? "Cafe" : "Cafes"}
                </span>
              </div>
              <p className="text-xs text-muted">
                One platform · Unlimited client cafes (`/{`cafe-slug`}` · Admin
                · Kitchen)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadCafes}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink hover:border-accent/50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-accent" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setShowCreate(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow"
            >
              <Plus className="h-4 w-4" />
              <span>Launch New Cafe</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Search & Status Banner */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cafes by name, slug or area..."
              className="h-10 w-full rounded-xl border border-border bg-surface-elevated pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <p className="text-xs text-muted">
            {isFirebaseConfigured()
              ? "Connected to Firebase Firestore — new cafes go live immediately."
              : "Demo Mode — cafes saved locally in this browser."}
          </p>
        </div>

        {/* Cafe Cards Grid */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </div>
        ) : filteredCafes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center">
            <Coffee className="mx-auto h-9 w-9 text-muted" />
            <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
              No matching cafes
            </h2>
            <p className="mt-1 text-sm text-muted">
              Click &ldquo;Launch New Cafe&rdquo; to onboard your next client in
              under 30 seconds.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCafes.map((cafe) => {
              const skinMeta = CAFE_SKINS[cafe.skin] ?? CAFE_SKINS.espresso;
              return (
                <article
                  key={cafe.id}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition hover:border-accent/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <CafeLogo
                          name={cafe.name}
                          logoUrl={cafe.logoUrl}
                          size={44}
                        />
                        <div className="min-w-0">
                          <h2 className="truncate font-serif text-lg font-semibold text-ink">
                            {cafe.name}
                          </h2>
                          <code className="text-[11px] font-semibold text-accent">
                            /{cafe.slug}
                          </code>
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-[10px] font-semibold text-muted">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: skinMeta.previewAccent }}
                        />
                        {skinMeta.label.split(" ")[0]}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs text-muted">
                      {cafe.tagline || "Digital QR Menu & Table Ordering"}
                    </p>

                    <dl className="mt-4 space-y-1.5 border-t border-border/70 pt-3 text-[11px] text-muted">
                      <div className="flex justify-between gap-2">
                        <dt>UPI ID</dt>
                        <dd className="truncate font-medium text-ink">
                          {cafe.upiId || "Not set"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>WhatsApp</dt>
                        <dd className="font-medium text-ink">
                          +{cafe.whatsappNumber}
                        </dd>
                      </div>
                      {cafe.ownerEmail && (
                        <div className="flex justify-between gap-2">
                          <dt>Owner</dt>
                          <dd className="truncate font-medium text-accent">
                            {cafe.ownerEmail}
                          </dd>
                        </div>
                      )}
                      {cafe.address && (
                        <div className="flex justify-between gap-2">
                          <dt>Location</dt>
                          <dd className="truncate font-medium text-ink">
                            {cafe.address}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <Link
                        href={`/${cafe.slug}?table=1`}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-surface-elevated text-[11px] font-semibold text-ink hover:border-accent"
                      >
                        <ExternalLink className="h-3 w-3 text-accent" />
                        <span>Menu</span>
                      </Link>
                      <Link
                        href={`/${cafe.slug}/admin`}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-accent text-[11px] font-bold text-accent-ink"
                      >
                        <LayoutDashboard className="h-3 w-3" />
                        <span>Admin</span>
                      </Link>
                      <Link
                        href={`/${cafe.slug}/kitchen`}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-surface-elevated text-[11px] font-semibold text-ink hover:border-accent"
                      >
                        <ChefHat className="h-3 w-3 text-accent" />
                        <span>Kitchen</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(cafe.slug)}
                      className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-surface-elevated/60 text-[11px] font-semibold text-muted hover:text-ink"
                    >
                      <Copy className="h-3 w-3 text-accent" />
                      <span>Copy Table 1 QR URL</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Launch New Cafe Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Launch new cafe"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Launch New Client Cafe
                </h2>
                <p className="text-xs text-muted">
                  Creates an isolated menu, kitchen board, admin studio & QR
                  generator URL.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreate(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCafe} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-cafe-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Cafe Name *
                  </label>
                  <input
                    id="new-cafe-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. OT's Cafe & Bar"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-slug"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    URL Slug *
                  </label>
                  <input
                    id="new-cafe-slug"
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm({
                        ...form,
                        slug: normalizeCafeSlug(e.target.value),
                      });
                    }}
                    placeholder="ots-cafe"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-accent focus:border-accent focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-muted">
                    QR URL:{" "}
                    <span className="text-ink">
                      /{form.slug || "cafe-slug"}?table=1
                    </span>
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="new-cafe-tagline"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Tagline
                  </label>
                  <input
                    id="new-cafe-tagline"
                    type="text"
                    value={form.tagline}
                    onChange={(e) =>
                      setForm({ ...form, tagline: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="new-cafe-address"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Address
                  </label>
                  <input
                    id="new-cafe-address"
                    type="text"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="14, Chapel Road, Bandra West, Mumbai"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-wa"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    WhatsApp Number (with 91)
                  </label>
                  <input
                    id="new-cafe-wa"
                    type="text"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      setForm({ ...form, whatsappNumber: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-upi"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Cafe UPI ID
                  </label>
                  <input
                    id="new-cafe-upi"
                    type="text"
                    value={form.upiId}
                    onChange={(e) =>
                      setForm({ ...form, upiId: e.target.value })
                    }
                    placeholder="otscafe@okicici"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-gst"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    GST %
                  </label>
                  <input
                    id="new-cafe-gst"
                    type="number"
                    min={0}
                    max={28}
                    value={form.gstPercent}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gstPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-skin"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Theme Skin
                  </label>
                  <select
                    id="new-cafe-skin"
                    value={form.skin}
                    onChange={(e) =>
                      setForm({ ...form, skin: e.target.value as CafeSkin })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    {Object.entries(CAFE_SKINS).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-wifi-ssid"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Guest Wi-Fi Name
                  </label>
                  <input
                    id="new-cafe-wifi-ssid"
                    type="text"
                    value={form.wifiSsid}
                    onChange={(e) =>
                      setForm({ ...form, wifiSsid: e.target.value })
                    }
                    placeholder="OTsCafe_Guest"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-cafe-wifi-pass"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Guest Wi-Fi Password
                  </label>
                  <input
                    id="new-cafe-wifi-pass"
                    type="text"
                    value={form.wifiPassword}
                    onChange={(e) =>
                      setForm({ ...form, wifiPassword: e.target.value })
                    }
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="new-cafe-owner-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Cafe Owner Login Email (locks Admin &amp; Kitchen)
                  </label>
                  <input
                    id="new-cafe-owner-email"
                    type="email"
                    value={form.ownerEmail}
                    onChange={(e) =>
                      setForm({ ...form, ownerEmail: e.target.value })
                    }
                    placeholder="owner@otscafe.in"
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="new-cafe-review"
                    className="block text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Google Maps Review URL (optional)
                  </label>
                  <input
                    id="new-cafe-review"
                    type="url"
                    value={form.googleReviewUrl}
                    onChange={(e) =>
                      setForm({ ...form, googleReviewUrl: e.target.value })
                    }
                    placeholder="https://g.page/r/..."
                    className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface-elevated/60 p-3.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={form.seedStarterMenu}
                  onChange={(e) =>
                    setForm({ ...form, seedStarterMenu: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#D4A857]"
                />
                <span>
                  <strong className="font-semibold text-accent">
                    Seed 16 starter dishes &amp; 4 categories
                  </strong>{" "}
                  (recommended — cafe can go live immediately and customize items
                  in Admin)
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-nonveg/40 bg-nonveg/15 px-3.5 py-2.5 text-xs font-semibold text-nonveg"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-11 rounded-xl border border-border px-4 text-xs font-semibold text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !form.name.trim()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{submitting ? "Creating..." : "Create Live Cafe"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
