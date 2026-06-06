"use client";

import { useCallback, useEffect, useState } from "react";
import { PipelineResult, SessionSummary } from "@/types/pipeline";

export function useSessions(refreshTrigger: number) {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch("http://localhost:8000/api/sessions?limit=20");
      if (res.ok) setSessions(await res.json());
    } catch {
      // DB may not be running; silently ignore
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions, refreshTrigger]);

  const fetchResult = async (sessionId: string): Promise<PipelineResult | null> => {
    try {
      const res = await fetch(`http://localhost:8000/api/sessions/${sessionId}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data.result ?? null;
    } catch {
      return null;
    }
  };

  return { sessions, fetchResult };
}
