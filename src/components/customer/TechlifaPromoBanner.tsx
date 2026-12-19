"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Phone, Sparkles, X } from "lucide-react";

const PHONE_DISPLAY = "9580849709";
const PHONE_INTL = "919580849709";
const DISMISS_KEY = "techlifa_promo_dismissed";

export function TechlifaPromoBanner({
  hasBottomDockItems,
}: {
  hasBottomDockItems: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.sessionStorage.getItem(DISMISS_KEY) === "1") return;

    const timer = setTimeout(() => {
      setVisible(true);
    }, 15000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    }
  };

  const whatsappHref = `https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(
    "Hi Techlifa Technologies, I saw the Cafewala QR Menu demo and want this type of website for my cafe!"
  )}`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Contact Techlifa Technologies"
          initial={
            prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, y: 24, scale: 0.96 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, y: 18, scale: 0.96 }
          }
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className={`pointer-events-auto fixed left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-accent/55 bg-surface/95 p-3.5 shadow-2xl backdrop-blur-xl transition-[bottom] duration-300 sm:left-auto sm:right-6 sm:w-[370px] ${
            hasBottomDockItems
              ? "bottom-[calc(env(safe-area-inset-bottom)+5.5rem)]"
              : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
                Techlifa Technologies
              </p>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss Techlifa contact banner"
              className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-surface-elevated hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-1.5 font-serif text-base font-semibold leading-snug text-ink">
            Want this type of website for your cafe?
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Contact <strong className="text-ink">Techlifa Technologies</strong>{" "}
            ·{" "}
            <span className="font-semibold tabular-nums text-accent">
              {PHONE_DISPLAY}
            </span>
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink shadow-glow transition hover:opacity-95"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href={`tel:+${PHONE_INTL}`}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink transition hover:border-accent/60"
            >
              <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Call {PHONE_DISPLAY}</span>
            </a>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
