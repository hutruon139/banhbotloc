import { useEffect, useRef } from "react";
import { API_BASE } from "./api";

export type RealtimeEventType =
  | "order.created"
  | "order.updated"
  | "order.cancelled";

export type RealtimeEvent = {
  type: RealtimeEventType;
  orderId: string;
  deliveryDate: string;
};

type Handler = (event: RealtimeEvent) => void;

/**
 * Subscribe to server-sent order events.
 * Single shared EventSource per page; auto-reconnects via the browser.
 */
let shared: EventSource | null = null;
const handlers = new Set<Handler>();

function ensureSource() {
  if (shared) return shared;
  const src = new EventSource(`${API_BASE}/api/events`);
  const dispatch = (e: MessageEvent) => {
    try {
      const data = JSON.parse(e.data) as RealtimeEvent;
      for (const h of handlers) h(data);
    } catch {
      /* ignore parse errors */
    }
  };
  src.addEventListener("order.created", dispatch);
  src.addEventListener("order.updated", dispatch);
  src.addEventListener("order.cancelled", dispatch);
  shared = src;
  return src;
}

export function useOrderEvents(handler: Handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    ensureSource();
    const wrapped: Handler = (e) => ref.current(e);
    handlers.add(wrapped);
    return () => {
      handlers.delete(wrapped);
    };
  }, []);
}
