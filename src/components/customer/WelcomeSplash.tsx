"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { QrCode } from "lucide-react";
import { CafeConfig } from "@/types/cafe";
import { CafeLogo } from "@/components/ui/MotionPrimitives";

interface WelcomeSplashProps {
  cafe: CafeConfig;
  tableNumber: string;
  visible: boolean;
  onComplete: () => void;
}

export function WelcomeSplash({
  cafe,
  tableNumber,
  visible,
  onComplete,
}: WelcomeSplashProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const duration = prefersReduced ? 350 : 1750;
    const timer = setTimeout(onComplete, duration);
    return () => clearTimeout(timer);
  }, [visible, onComplete, prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label={
            tableNumber
              ? `Welcome to ${cafe.name}, Table ${tableNumber}`
              : `Welcome to ${cafe.name}`
          }
          initial={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
          exit={
            prefersReduced
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  clipPath: "inset(0% 0% 100% 0%)",
                }
          }
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          onClick={onComplete}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-bg px-6 text-center"
        >
          {/* Ambient radial glow */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgb(var(--skin-accent)/0.22),transparent_62%)]"
          />

          <div className="relative flex flex-col items-center">
            {/* Techlifa Presents — Editorial Mask Cut Reveal */}
            <div className="mb-4 overflow-hidden">
              <motion.p
                initial={prefersReduced ? false : { y: "110%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{
                  duration: 0.48,
                  delay: 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="text-[11px] font-semibold uppercase tracking-[0.32em] text-accent"
              >
                Techlifa Presents
              </motion.p>
            </div>

            {/* Logo Cut-Reveal Emblem */}
            <div className="relative mb-5 flex items-center justify-center">
              {/* Horizontal golden razor cut-line */}
              {!prefersReduced && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 1 }}
                  animate={{ scaleX: 1, opacity: 0 }}
                  transition={{
                    scaleX: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                    opacity: { delay: 0.48, duration: 0.3 },
                  }}
                  className="pointer-events-none absolute z-20 h-[1.5px] w-44 origin-center bg-gradient-to-r from-transparent via-accent to-transparent"
                />
              )}

              {/* Animated scan-check SVG ring */}
              <svg
                viewBox="0 0 120 120"
                className="h-32 w-32 text-accent"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="55"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeOpacity="0.22"
                />
                <motion.circle
                  cx="60"
                  cy="60"
                  r="55"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    delay: 0.25,
                    duration: 0.78,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </svg>

              {/* Center Logo unveiled by vertical clip-path cut reveal */}
              <motion.div
                initial={
                  prefersReduced
                    ? false
                    : {
                        clipPath: "inset(50% 0% 50% 0%)",
                        scale: 0.88,
                      }
                }
                animate={{
                  clipPath: "inset(0% 0% 0% 0%)",
                  scale: 1,
                }}
                transition={{
                  delay: 0.22,
                  duration: 0.62,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} size={76} />
              </motion.div>

              {/* Scan-check badge */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{
                  delay: 0.58,
                  type: "spring",
                  stiffness: 420,
                  damping: 22,
                }}
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-bg bg-accent text-accent-ink shadow-glow"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                  <motion.path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.68, duration: 0.36 }}
                  />
                </svg>
              </motion.div>
            </div>

            {/* Cafe Name Cut-Reveal from overflow mask */}
            <div className="overflow-hidden py-0.5">
              <motion.h1
                initial={prefersReduced ? false : { y: "105%" }}
                animate={{ y: "0%" }}
                transition={{
                  delay: 0.34,
                  duration: 0.58,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-serif text-4xl font-semibold tracking-tight text-ink sm:text-5xl"
              >
                {cafe.name}
              </motion.h1>
            </div>

            {/* Tagline cut-reveal */}
            <div className="mt-2 overflow-hidden">
              <motion.p
                initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{
                  delay: 0.48,
                  duration: 0.5,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="max-w-xs text-sm text-muted"
              >
                {cafe.tagline}
              </motion.p>
            </div>

            {/* Expanding gold rule */}
            <motion.div
              aria-hidden="true"
              initial={prefersReduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                delay: 0.55,
                duration: 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-5 h-[1px] w-24 origin-center bg-gradient-to-r from-transparent via-accent/70 to-transparent"
            />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.42 }}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-surface-elevated/90 px-4 py-2 text-sm font-semibold text-ink shadow-glow"
            >
              <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>{tableNumber ? `Table ${tableNumber}` : "Dine-In Menu"}</span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
