"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { animate, useReducedMotion } from "framer-motion";
import { getWarmBlurDataUrl } from "@/lib/format";

/**
 * Smooth 60fps animated number counter for INR prices.
 */
export function AnimatedPrice({
  value,
  symbol = "₹",
  className = "",
}: {
  value: number;
  symbol?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(Math.round(value));
  const prevRef = useRef(Math.round(value));

  useEffect(() => {
    const target = Math.round(value);
    if (prefersReduced) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }
    const from = prevRef.current;
    const controls = animate(from, target, {
      duration: 0.35,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    prevRef.current = target;
    return () => controls.stop();
  }, [value, prefersReduced]);

  return (
    <span className={className}>
      {symbol}
      {display.toLocaleString("en-IN")}
    </span>
  );
}

/**
 * Accessible button (>= 44px touch friendly) with expanding tactile ink ripple.
 */
interface RippleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export function RippleButton({
  children,
  className = "",
  onClick,
  ...props
}: RippleButtonProps) {
  const prefersReduced = useReducedMotion();
  const [ripples, setRipples] = useState<
    Array<{ id: number; x: number; y: number; size: number }>
  >([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!prefersReduced) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 550);
    }
    onClick?.(e);
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      className={`relative overflow-hidden select-none active:scale-[0.98] transition-transform ${className}`}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="ripple-circle"
          style={{
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
          }}
        />
      ))}
    </button>
  );
}

/**
 * Food photo with shimmer skeleton loading state and warm blur-up placeholder.
 */
export function ShimmerImage({
  src,
  alt,
  fill = true,
  sizes = "(max-width: 768px) 50vw, 33vw",
  className = "",
  priority = false,
}: {
  src: string;
  alt: string;
  fill?: boolean;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const isDataUrl = src.startsWith("data:");
  const resolvedSrc = errored ? "/images/menu/pour-over.jpg" : src;

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface-elevated">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 overflow-hidden bg-surface-elevated"
        >
          <div className="h-full w-full -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>
      )}
      {isDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
          className={`h-full w-full object-cover transition-opacity duration-500 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${className}`}
        />
      ) : (
        <Image
          src={resolvedSrc}
          alt={alt}
          fill={fill}
          sizes={sizes}
          priority={priority}
          placeholder="blur"
          blurDataURL={getWarmBlurDataUrl()}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
          className={`object-cover transition-all duration-500 ${
            loaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.02]"
          } ${className}`}
        />
      )}
    </div>
  );
}

/**
 * Authentic Indian dietary classification symbol (Veg green dot / Non-Veg red mark).
 */
export function DietaryMark({
  isVeg,
  size = "sm",
}: {
  isVeg: boolean;
  size?: "sm" | "md";
}) {
  const box = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const dot = size === "md" ? "h-2 w-2" : "h-1.5 w-1.5";
  return (
    <span
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      title={isVeg ? "Pure Veg" : "Non-Veg"}
      className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border-[1.5px] ${box} ${
        isVeg ? "border-veg bg-veg/10" : "border-nonveg bg-nonveg/10"
      }`}
    >
      <span
        className={`rounded-full ${dot} ${isVeg ? "bg-veg" : "bg-nonveg"}`}
      />
    </span>
  );
}

/**
 * Bespoke cafe crest or uploaded logo image.
 */
export function CafeLogo({
  name,
  logoUrl,
  size = 44,
  className = "",
}: {
  name: string;
  logoUrl?: string | null;
  size?: number;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  if (logoUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 overflow-hidden rounded-full border border-accent/40 bg-surface ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full border border-accent/50 bg-surface-elevated text-accent shadow-glow ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 h-full w-full opacity-35"
        fill="none"
      >
        <circle
          cx="24"
          cy="24"
          r="20"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
      </svg>
      <span
        className="font-serif font-semibold tracking-wider"
        style={{ fontSize: Math.max(13, Math.round(size * 0.38)) }}
      >
        {initials || "NR"}
      </span>
    </div>
  );
}
