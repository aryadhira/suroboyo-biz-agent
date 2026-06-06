"use client";

import { useState, useCallback } from "react";
import { LogLine, PipelineResult, StreamEvent } from "@/types/pipeline";

interface StreamState {
  logs: LogLine[];
  result: PipelineResult | null;
  error: string | null;
  running: boolean;
  completedAt: number; // increments on each successful run to trigger session refresh
}

const initialState: StreamState = {
  logs: [],
  result: null,
  error: null,
  running: false,
  completedAt: 0,
};

export function useAgentStream() {
  const [state, setState] = useState<StreamState>(initialState);

  const run = useCallback(async (location: string, bizType: string) => {
    setState((prev) => ({
      ...initialState,
      completedAt: prev.completedAt,
      running: true,
    }));

    try {
      const response = await fetch("http://localhost:8000/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location, biz_type: bizType }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Server error: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;

          try {
            const event = JSON.parse(raw) as StreamEvent;

            if (event.type === "log") {
              setState((prev) => ({
                ...prev,
                logs: [...prev.logs, { agent: event.agent, message: event.message }],
              }));
            } else if (event.type === "complete") {
              setState((prev) => ({
                ...prev,
                result: event.results,
                running: false,
                completedAt: prev.completedAt + 1,
              }));
            } else if (event.type === "error") {
              setState((prev) => ({
                ...prev,
                error: event.message,
                running: false,
              }));
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : "Unknown error",
        running: false,
      }));
    }
  }, []);

  return { state, run };
}
