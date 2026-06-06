"use client";

import { useState } from "react";
import { useAgentStream } from "@/lib/useAgentStream";
import { useSessions } from "@/lib/useSessions";
import { PipelineResult } from "@/types/pipeline";
import InputForm from "@/components/InputForm";
import ProgressLog from "@/components/ProgressLog";
import ResultCards from "@/components/ResultCards";
import SessionHistory from "@/components/SessionHistory";

export default function Home() {
  const { state, run } = useAgentStream();
  const { sessions, fetchResult } = useSessions(state.completedAt);
  const [displayResult, setDisplayResult] = useState<PipelineResult | null>(null);

  const activeResult = state.result ?? displayResult;

  const handleHistorySelect = (result: PipelineResult) => {
    setDisplayResult(result);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 sm:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-green-400 bg-green-950/50 border border-green-800 px-2 py-0.5 rounded">
              v2.0 · Phase 2
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-mono text-zinc-100 tracking-tight">
            SuroboyoBiz<span className="text-green-400">Agent</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1 font-mono">
            AI-powered market research for Surabaya businesses
          </p>
        </div>

        {/* Input */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-5">
          <InputForm onSubmit={run} disabled={state.running} />
        </div>

        {/* Live log */}
        <ProgressLog
          logs={state.logs}
          running={state.running}
          error={state.error}
        />

        {/* Results */}
        <ResultCards result={activeResult} />

        {/* Session history */}
        <SessionHistory
          sessions={sessions}
          onSelect={handleHistorySelect}
          fetchResult={fetchResult}
        />
      </div>
    </main>
  );
}
