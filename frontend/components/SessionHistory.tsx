"use client";

import { useState } from "react";
import { PipelineResult, SessionSummary } from "@/types/pipeline";

interface SessionHistoryProps {
  sessions: SessionSummary[];
  onSelect: (result: PipelineResult) => void;
  fetchResult: (id: string) => Promise<PipelineResult | null>;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS_STYLES: Record<string, string> = {
  complete: "text-green-400 bg-green-950/50 border-green-800",
  running: "text-yellow-400 bg-yellow-950/50 border-yellow-800",
  error: "text-red-400 bg-red-950/50 border-red-800",
};

export default function SessionHistory({
  sessions,
  onSelect,
  fetchResult,
}: SessionHistoryProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);

  if (sessions.length === 0) return null;

  const handleSelect = async (id: string) => {
    setLoading(id);
    const result = await fetchResult(id);
    setLoading(null);
    if (result) onSelect(result);
  };

  return (
    <div className="mt-6 rounded-lg border border-zinc-800 bg-zinc-900/50">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-3 text-left"
      >
        <span className="text-sm font-mono text-zinc-300 font-semibold">
          Riwayat Riset
          <span className="ml-2 text-xs text-zinc-500 font-normal">
            ({sessions.length} sesi)
          </span>
        </span>
        <span className="text-zinc-500 text-xs font-mono">
          {open ? "▲ sembunyikan" : "▼ tampilkan"}
        </span>
      </button>

      {open && (
        <div className="border-t border-zinc-800 divide-y divide-zinc-800/50">
          {sessions.map((s) => (
            <button
              key={s.id}
              disabled={s.status !== "complete" || loading === s.id}
              onClick={() => handleSelect(s.id)}
              className="w-full flex items-center justify-between px-5 py-3 text-left hover:bg-zinc-800/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm text-zinc-200 font-medium">
                  {s.biz_type}
                  <span className="text-zinc-500 font-normal"> · {s.location}</span>
                </span>
                <span className="text-xs text-zinc-500 font-mono">
                  {formatDate(s.created_at)}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded border ${STATUS_STYLES[s.status] ?? "text-zinc-400"}`}
                >
                  {s.status}
                </span>
                {loading === s.id && (
                  <span className="w-3 h-3 border-2 border-zinc-600 border-t-zinc-300 rounded-full animate-spin" />
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
