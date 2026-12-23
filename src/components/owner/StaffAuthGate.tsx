"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase/client";
import {
  DEFAULT_CAFE_SLUG,
  isDemoModeEnabled,
  isFirebaseConfigured,
} from "@/lib/firebase/config";
import { CafeLogo } from "@/components/ui/MotionPrimitives";
import { SEED_CAFE } from "@/data/seed";

interface StaffAuthGateProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function StaffAuthGate({
  title,
  subtitle,
  children,
}: StaffAuthGateProps) {
  const demoAllowed = isDemoModeEnabled();
  const firebaseReady = isFirebaseConfigured();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      demoAllowed &&
      window.sessionStorage.getItem("techlifa_demo_staff") === "1"
    ) {
      setAuthorized(true);
      setChecking(false);
      return;
    }

    if (firebaseReady) {
      const auth = getFirebaseAuth();
      if (auth) {
        const unsub = onAuthStateChanged(auth, (user) => {
          if (user) {
            setAuthorized(true);
          }
          setChecking(false);
        });
        return () => unsub();
      }
    }

    setChecking(false);
  }, [demoAllowed, firebaseReady]);

  useEffect(() => {
    const handleSignOut = async () => {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("techlifa_demo_staff");
      }
      const auth = getFirebaseAuth();
      if (auth) {
        try {
          await signOut(auth);
        } catch {
          // Ignore signout error
        }
      }
      setAuthorized(false);
    };
    window.addEventListener("techlifa_staff_signout", handleSignOut);
    return () =>
      window.removeEventListener("techlifa_staff_signout", handleSignOut);
  }, []);

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const auth = getFirebaseAuth();
    if (!auth) {
      setError("Firebase Auth is not configured yet. Use Demo Access.");
      return;
    }
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthorized(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg.replace("Firebase: ", ""));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    const auth = getFirebaseAuth();
    if (!auth) return;
    setSubmitting(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      setAuthorized(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google Sign-In failed";
      setError(msg.replace("Firebase: ", ""));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = async () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("techlifa_demo_staff", "1");
    }
    if (firebaseReady) {
      const auth = getFirebaseAuth();
      if (auth && !auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch {
          // Anonymous auth may be disabled in Firebase Console; demo still works
        }
      }
    }
    setAuthorized(true);
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg text-ink">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (authorized) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4 py-12 text-ink">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between">
          <Link
            href={`/${DEFAULT_CAFE_SLUG}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-muted hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Menu
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent">
            <Lock className="h-3 w-3" />
            Staff Portal
          </span>
        </div>

        <div className="mt-6 flex items-center gap-3.5">
          <CafeLogo name={SEED_CAFE.name} size={48} />
          <div>
            <h1 className="font-serif text-2xl font-semibold text-ink">
              {title}
            </h1>
            <p className="text-xs text-muted">{subtitle}</p>
          </div>
        </div>

        {firebaseReady && (
          <div className="mt-6 space-y-3.5">
            <form onSubmit={handleFirebaseLogin} className="space-y-3.5">
              <div>
                <label
                  htmlFor="staff-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Staff Email
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@cafewala.in"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Password
                </label>
                <input
                  id="staff-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-nonveg">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink shadow-glow transition hover:opacity-95 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{submitting ? "Signing in..." : "Sign In with Email"}</span>
              </button>
            </form>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated text-xs font-semibold text-ink transition hover:border-accent/60 disabled:opacity-60"
            >
              <span>Continue with Google (Firebase Auth)</span>
            </button>
          </div>
        )}

        {demoAllowed && (
          <div className="mt-6 rounded-2xl border border-accent/30 bg-accent/10 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div>
                <p className="text-xs font-semibold text-ink">
                  Instant Demo Mode Active
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  Preview the live kitchen display and cafe admin studio
                  immediately without signing in.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemoAccess}
              className="mt-3.5 flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow transition hover:opacity-95"
            >
              Enter Demo Staff Portal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
