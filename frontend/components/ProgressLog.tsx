"use client";

import { useEffect, useRef } from "react";
import { LogLine } from "@/types/pipeline";

interface ProgressLogProps {
  logs: LogLine[];
  running: boolean;
  error: string | null;
}

const AGENT_COLORS: Record<number, string> = {
  1: "text-cyan-400",
  2: "text-yellow-400",
  3: "text-purple-400",
};

const AGENT_LABELS: Record<number, string> = {
  1: "RESEARCHER",
  2: "FINANCIAL",
  3: "MARKETER",
};

function colorLine(message: string): string {
  if (message.includes("[SUCCESS]")) return "text-green-400 font-bold";
  if (message.includes("[ERROR]")) return "text-red-400";
  return "text-green-300";
}

export default function ProgressLog({ logs, running, error }: ProgressLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  if (logs.length === 0 && !running && !error) return null;

  return (
    <div className="mt-6 rounded border border-zinc-800 bg-black overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800 bg-zinc-950">
        <span className="w-3 h-3 rounded-full bg-red-500" />
        <span className="w-3 h-3 rounded-full bg-yellow-500" />
        <span className="w-3 h-3 rounded-full bg-green-500" />
        <span className="ml-2 text-xs font-mono text-zinc-500">agent-pipeline.log</span>
      </div>

      <pre className="p-4 font-mono text-sm leading-6 min-h-32 max-h-72 overflow-y-auto">
        {logs.length === 0 && running && (
          <span className="text-zinc-500">Initializing pipeline...</span>
        )}

        {logs.map((log, i) => (
          <div key={i} className="flex gap-2">
            <span className={`shrink-0 text-xs mt-0.5 ${AGENT_COLORS[log.agent] ?? "text-zinc-400"}`}>
              [{AGENT_LABELS[log.agent] ?? `AGENT-${log.agent}`}]
            </span>
            <span className={colorLine(log.message)}>{log.message}</span>
          </div>
        ))}

        {error && (
          <div className="flex gap-2 mt-1">
            <span className="shrink-0 text-xs mt-0.5 text-red-400">[ERROR]</span>
            <span className="text-red-300">{error}</span>
          </div>
        )}

        {running && (
          <span className="text-green-400 animate-pulse">█</span>
        )}

        <div ref={bottomRef} />
      </pre>
    </div>
  );
}
