# Techlifa Presents: Cafewala — Mobile-First Cafe QR Menu & Ordering Platform

A luxury, multi-tenant QR-code menu, table ordering, live kitchen board, PDF invoice generator, and cafe branding studio built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Firebase (Firestore + Auth + Storage + Analytics)**.

---

## Key Features

### Customer Experience (`/` and `/{cafe-slug}?table=N`)
- **Zero-Login QR Flow:** Opens directly to the cafe menu with a **Logo Cut Reveal** welcome splash (`Techlifa Presents · Cafewala`).
- **4 Curated Atmosphere Skins:** Default **Espresso & Gold**, plus **Ceremonial Matcha**, **Velvet Rose**, and **Travertine Sunlit** — switchable live or via the Admin Studio.
- **Discovery & Filtering:** Hero with scroll parallax, **Chef's Picks** horizontal carousel, sticky glass header with scroll-spy category chips, live search, and an Indian-style **Veg-only toggle** (green/red dietary markers).
- **Rich Item Bottom Sheet:** Shared-element photo transition (`layoutId`), size selection, add-ons (Extra Shot, Oat Milk, etc.), special kitchen notes, and live price count-up.
- **Tactile Cart & Checkout:** Fly-to-cart thumbnail animation, cart-bar spring bounce, coupon codes (`FIRST10`, `ROAST75`), automatic CGST + SGST breakdown, and UPI / Pay at Counter options.
- **Live Order Tracker & PDF Bill:** Confetti burst + animated checkmark, real-time 4-stage progress (`Received → Preparing → Ready → Served`), **Download PDF Bill (Tax Invoice)** with embedded UPI QR code, **Call Waiter**, **Request Bill**, UPI deep-link, and **Send Order on WhatsApp**.
- **Offline PWA Support:** Service Worker (`public/sw.js`) caches the app shell and food photography for seamless browsing even on spotty cafe Wi-Fi.

### Owner & Staff Tools
- **Live Kitchen Board (`/kitchen`):** Real-time Firestore `onSnapshot` order tickets, Web Audio chime alerts for new orders & table service calls, 1-tap PDF bill download, and status progression.
- **Admin & QR Studio (`/admin`):**
  - **Menu & Stock CMS:** Add/edit/delete dishes, upload photos to Firebase Storage, toggle **Out of Stock** in one tap, reorder categories, and 1-click **Sync Menu to Firestore**.
  - **Cafe Branding Editor:** Customize name, tagline, logo, WhatsApp number, currency, GST %, UPI ID, and skin.
  - **Print-Ready Table QR Generator:** Generate branded `"Scan to Order · Table N"` tent cards and download PNGs or print directly.

---

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

1. Open `http://localhost:3000` (or `http://localhost:3000/cafewala?table=7`) to land directly on the guest menu.
2. Open `http://localhost:3000/kitchen` in a second tab and click **Enter Demo Staff Portal** to receive orders live with sound alerts.
3. Open `http://localhost:3000/admin` to edit items, toggle stock, swap skins, sync to Firestore, or print QR table cards.

---

## Onboard a New Cafe in 10 Minutes (Production Firebase + Vercel)

### 1. Configure Firebase Project (3 min)
1. Open [Firebase Console](https://console.firebase.google.com) → **Firestore Database** → Create database.
2. Publish [`firestore.rules`](./firestore.rules) under Firestore → **Rules** and [`storage.rules`](./storage.rules) under Storage → **Rules**.
3. Enable **Email/Password** and/or **Google** in **Authentication → Sign-in method** and create a staff account.

### 2. Seed Menu in 1 Click (1 min)
1. Open `/admin` and sign in with your Firebase staff account.
2. Click **Sync Menu to Firestore** to populate `cafes`, `categories`, and `menu_items` automatically.

### 3. Deploy to Vercel (3 min)
Copy `.env.example` to `.env.local` (or add these in Vercel Project Settings → Environment Variables):

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
NEXT_PUBLIC_DEFAULT_CAFE_SLUG=cafewala
NEXT_PUBLIC_DEMO_MODE=false
```

Deploy with `vercel` or connect your Git repository to Vercel.
