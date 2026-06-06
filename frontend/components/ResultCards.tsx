"use client";

import { PipelineResult } from "@/types/pipeline";

interface ResultCardsProps {
  result: PipelineResult | null;
}

function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

export default function ResultCards({ result }: ResultCardsProps) {
  if (!result) return null;

  const { research, financial, creative } = result;

  return (
    <div className="mt-8 flex flex-col gap-4 animate-[fade-up_0.4s_ease-out_both]">
      {/* Row 1: Researcher + Financial */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1 — Researcher */}
        <div className="rounded-lg border border-cyan-900/50 bg-zinc-900/80 p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
              AGENT 1
            </span>
            <h2 className="font-mono font-bold text-cyan-300 text-sm tracking-wide">
              Riset Kompetitor
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            {research.competitors.map((c, i) => (
              <div key={i} className="rounded border border-zinc-800 bg-zinc-950 p-3">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-semibold text-zinc-100 text-sm">{c.name}</span>
                  <span className="text-green-400 font-mono text-xs shrink-0">
                    {formatIDR(c.avg_price)}
                  </span>
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">{c.area}</div>
                <div className="text-xs text-zinc-400 mt-1 italic">{c.notes}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2 — Financial */}
        <div className="rounded-lg border border-yellow-900/50 bg-zinc-900/80 p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-yellow-950 text-yellow-400 border border-yellow-800">
              AGENT 2
            </span>
            <h2 className="font-mono font-bold text-yellow-300 text-sm tracking-wide">
              Strategi Keuangan
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            <Row label="Harga Pasar Rata-rata" value={formatIDR(financial.market_avg_price)} />

            <div className="rounded border border-green-800 bg-green-950/30 p-3">
              <div className="text-xs text-green-400 font-mono uppercase tracking-wider mb-1">
                Rekomendasi Harga Jual
              </div>
              <div className="text-2xl font-bold text-green-300 font-mono">
                {formatIDR(financial.recommended_price)}
              </div>
            </div>

            <Row label="Estimasi HPP" value={formatIDR(financial.hpp_estimate)} />
            <Row label="Margin Kotor" value={`${financial.margin_pct.toFixed(1)}%`} highlight />

            <p className="text-xs text-zinc-400 italic border-t border-zinc-800 pt-3">
              {financial.notes}
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Creative Marketer — full width */}
      <div className="rounded-lg border border-purple-900/50 bg-zinc-900/80 p-6 flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800">
            AGENT 3
          </span>
          <h2 className="font-mono font-bold text-purple-300 text-sm tracking-wide">
            Business Starter Kit — Creative Marketer
          </h2>
        </div>

        {/* Tagline — prominent hero */}
        <div className="rounded-lg border border-purple-700/40 bg-gradient-to-r from-purple-950/60 to-zinc-900/60 p-4 text-center">
          <div className="text-xs text-purple-400 font-mono uppercase tracking-widest mb-2">
            Tagline
          </div>
          <div className="text-xl font-bold text-purple-100 italic leading-snug">
            &ldquo;{creative.tagline}&rdquo;
          </div>
        </div>

        {/* Brand Names + Menu Ideas — 2 column */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Brand Names */}
          <div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider mb-3">
              Pilihan Nama Bisnis
            </div>
            <div className="flex flex-col gap-2">
              {creative.brand_names.map((b, i) => (
                <div
                  key={i}
                  className="rounded border border-purple-800/40 bg-purple-950/20 p-3 flex gap-3 items-start"
                >
                  <span className="shrink-0 w-5 h-5 rounded-full bg-purple-800 text-purple-200 text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-bold text-purple-100 text-sm">{b.name}</div>
                    <div className="text-xs text-zinc-400 mt-0.5 leading-relaxed">{b.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Menu Ideas */}
          <div>
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider mb-3">
              Signature Menu
            </div>
            <div className="flex flex-col gap-2">
              {creative.menu_ideas.map((m, i) => (
                <div key={i} className="rounded border border-zinc-800 bg-zinc-950 p-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-zinc-100 text-sm">{m.name}</span>
                    <span className="text-green-400 font-mono text-xs shrink-0 font-semibold">
                      {formatIDR(m.suggested_price)}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400 mt-1 leading-relaxed">{m.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Branding Theme + Opening Promo — 2 column */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Branding Theme */}
          <div className="rounded border border-zinc-700/50 bg-zinc-950/50 p-4 flex flex-col gap-3">
            <div className="text-xs text-zinc-500 font-mono uppercase tracking-wider">
              Konsep Branding
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">{creative.branding_theme.concept}</p>
            <div className="flex flex-col gap-1.5">
              <div className="flex gap-2 items-start">
                <span className="text-xs text-zinc-500 font-mono shrink-0 pt-0.5">PALETTE</span>
                <span className="text-xs text-zinc-300">{creative.branding_theme.color_palette}</span>
              </div>
              <div className="flex gap-2 items-start">
                <span className="text-xs text-zinc-500 font-mono shrink-0 pt-0.5">VIBE</span>
                <span className="text-xs text-zinc-300">{creative.branding_theme.target_vibe}</span>
              </div>
            </div>
          </div>

          {/* Opening Promo */}
          <div className="rounded border border-yellow-800/40 bg-yellow-950/20 p-4 flex flex-col gap-2">
            <div className="text-xs text-yellow-400 font-mono uppercase tracking-wider">
              Strategi Promo Pembukaan
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">{creative.opening_promo}</p>
          </div>
        </div>

        {/* Social Media Caption — full width */}
        <div className="rounded border border-pink-800/40 bg-gradient-to-r from-pink-950/30 to-purple-950/30 p-4">
          <div className="text-xs text-pink-400 font-mono uppercase tracking-wider mb-2">
            Caption IG / TikTok — Hari Pertama Buka
          </div>
          <p className="text-sm text-zinc-100 leading-relaxed whitespace-pre-line">
            {creative.social_media_caption}
          </p>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-zinc-400">{label}</span>
      <span className={`font-mono text-sm font-semibold ${highlight ? "text-yellow-300" : "text-zinc-100"}`}>
        {value}
      </span>
    </div>
  );
}
