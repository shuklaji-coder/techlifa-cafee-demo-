"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer, QrCode } from "lucide-react";
import { CafeConfig } from "@/types/cafe";
import { CafeLogo } from "@/components/ui/MotionPrimitives";

interface QrGeneratorPanelProps {
  cafe: CafeConfig;
}

interface GeneratedCard {
  tableNumber: number;
  url: string;
  dataUrl: string;
}

export function QrGeneratorPanel({ cafe }: QrGeneratorPanelProps) {
  const [baseUrl, setBaseUrl] = useState("https://cafewala.vercel.app");
  const [startTable, setStartTable] = useState(1);
  const [endTable, setEndTable] = useState(8);
  const [cards, setCards] = useState<GeneratedCard[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function buildAll() {
      const safeStart = Math.max(1, Math.min(startTable, 99));
      const safeEnd = Math.max(safeStart, Math.min(endTable, safeStart + 23));
      const cleanBase = baseUrl.replace(/\/+$/, "");

      const results: GeneratedCard[] = [];
      for (let t = safeStart; t <= safeEnd; t++) {
        const url = `${cleanBase}/${cafe.slug}?table=${t}`;
        try {
          const dataUrl = await QRCode.toDataURL(url, {
            width: 420,
            margin: 2,
            color: {
              dark: "#1B130E",
              light: "#FFFDF9",
            },
          });
          results.push({ tableNumber: t, url, dataUrl });
        } catch {
          // Ignore QR generation error
        }
      }
      if (active) setCards(results);
    }
    buildAll();
    return () => {
      active = false;
    };
  }, [baseUrl, cafe.slug, startTable, endTable]);

  const downloadCardPng = async (card: GeneratedCard) => {
    // Draw a crisp printable card canvas with cafe name + QR + Table number
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm espresso background
    ctx.fillStyle = "#16100C";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Gold border frame
    ctx.strokeStyle = "#D4A857";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    // Header text
    ctx.fillStyle = "#D4A857";
    ctx.font = "600 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCAN TO ORDER", canvas.width / 2, 108);

    ctx.fillStyle = "#F5EDE2";
    ctx.font = "600 44px Georgia, serif";
    ctx.fillText(cafe.name, canvas.width / 2, 165);

    // QR Code white card
    const img = new Image();
    img.src = card.dataUrl;
    await new Promise((res) => {
      img.onload = res;
      img.onerror = res;
    });

    const qrSize = 440;
    const qrX = (canvas.width - qrSize) / 2;
    const qrY = 230;
    ctx.fillStyle = "#FFFDF9";
    ctx.fillRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
    ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

    // Table badge
    ctx.fillStyle = "#D4A857";
    ctx.font = "bold 46px Georgia, serif";
    ctx.fillText(`Table ${card.tableNumber}`, canvas.width / 2, 790);

    ctx.fillStyle = "#B4A494";
    ctx.font = "22px sans-serif";
    ctx.fillText(
      "Point camera · Browse menu · Order in seconds",
      canvas.width / 2,
      848
    );

    ctx.fillStyle = "#D4A857";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("TECHLIFA PRESENTS", canvas.width / 2, 896);

    const link = document.createElement("a");
    link.download = `${cafe.slug}-table-${card.tableNumber}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="no-print rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Print-Ready Table QR Generator
            </h2>
            <p className="text-xs text-muted">
              Each QR opens{" "}
              <code className="rounded bg-surface-elevated px-1.5 py-0.5 text-accent">
                /{cafe.slug}?table=N
              </code>{" "}
              with zero app download or login.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 text-xs font-bold uppercase tracking-wider text-accent-ink shadow-glow"
          >
            <Printer className="h-4 w-4" />
            <span>Print All Cards</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="qr-base-url"
              className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              Cafe Menu Base URL
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="qr-start-table"
              className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              From Table
            </label>
            <input
              id="qr-start-table"
              type="number"
              min={1}
              max={99}
              value={startTable}
              onChange={(e) => setStartTable(Number(e.target.value) || 1)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="qr-end-table"
              className="block text-[11px] font-semibold uppercase tracking-wider text-muted"
            >
              To Table
            </label>
            <input
              id="qr-end-table"
              type="number"
              min={1}
              max={99}
              value={endTable}
              onChange={(e) => setEndTable(Number(e.target.value) || 1)}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Print-Ready Card Grid */}
      <div className="print-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.tableNumber}
            className="print-card flex flex-col items-center rounded-3xl border border-accent/40 bg-surface p-5 text-center shadow-lg"
          >
            <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} size={46} />
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.25em] text-accent">
              Scan to Order
            </p>
            <h3 className="mt-0.5 font-serif text-lg font-semibold text-ink">
              {cafe.name}
            </h3>

            <div className="mt-4 overflow-hidden rounded-2xl bg-[#FFFDF9] p-3 shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.dataUrl}
                alt={`QR code for ${cafe.name} Table ${card.tableNumber}`}
                className="h-44 w-44"
              />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-4 py-1 text-sm font-bold text-accent">
              <QrCode className="h-3.5 w-3.5" />
              <span>Table {card.tableNumber}</span>
            </div>

            <p className="mt-2 text-[11px] text-muted">
              Instant menu · No app needed
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent/80">
              Techlifa Presents
            </p>

            <button
              type="button"
              onClick={() => downloadCardPng(card)}
              className="no-print mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-elevated px-3 text-xs font-semibold text-ink transition hover:border-accent"
            >
              <Download className="h-3.5 w-3.5 text-accent" />
              <span>Download Card PNG</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
