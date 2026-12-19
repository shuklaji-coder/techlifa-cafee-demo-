"use client";

import { MotionConfig } from "framer-motion";
import { useEffect } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
    } else if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      // Also register in dev so offline cache demo works out of the box
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
