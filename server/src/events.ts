import { EventEmitter } from "events";
import type { Request, Response } from "express";

export type OrderEvent = {
  type: "order.created" | "order.updated" | "order.cancelled";
  orderId: string;
  deliveryDate: string; // YYYY-MM-DD UTC
};

export const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(0);

export function toIsoDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function emitOrderEvent(event: OrderEvent): void {
  orderEvents.emit("event", event);
}

export function sseHandler(req: Request, res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  res.write(`retry: 3000\n\n`);
  res.write(`event: ready\ndata: {}\n\n`);

  const listener = (event: OrderEvent) => {
    res.write(`event: ${event.type}\n`);
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };
  orderEvents.on("event", listener);

  const ping = setInterval(() => {
    res.write(`: ping\n\n`);
  }, 25000);

  req.on("close", () => {
    clearInterval(ping);
    orderEvents.off("event", listener);
  });
}
