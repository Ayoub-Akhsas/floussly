"use client";

import { useEffect, useRef } from "react";

export interface StreamEvent {
  type: string;
  data: unknown;
}

export function useEventStream(handler: (event: StreamEvent) => void) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const es = new EventSource("/api/stream");

    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as StreamEvent;
        handlerRef.current(parsed);
      } catch {
        // Ignore malformed events
      }
    };

    es.onerror = () => {
      // EventSource auto-reconnects
    };

    return () => {
      es.close();
    };
  }, []);
}
