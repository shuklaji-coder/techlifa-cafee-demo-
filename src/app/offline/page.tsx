import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center text-ink">
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-accent/40 bg-surface-elevated text-accent">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="mt-5 font-serif text-3xl font-semibold">
        You&apos;re Offline
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Cached cafe menus remain available once visited. Reconnect to place
        new table orders.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink"
      >
        Open Cached Menu
      </Link>
    </div>
  );
}
