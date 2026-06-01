import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../lib/api";
import { useOrderEvents } from "../lib/realtime";
import type { PrepSummary } from "../types";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function PrepPlanner() {
  const [date, setDate] = useState<string>(todayIsoDate());
  const [summary, setSummary] = useState<PrepSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    if (!d) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<PrepSummary>(
        `/api/orders/prep-summary?date=${d}`
      );
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được tổng kết.");
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(date);
  }, [date, load]);

  useOrderEvents((event) => {
    if (event.deliveryDate === date) load(date);
  });

  const friendly = date
    ? new Date(`${date}T00:00:00.000Z`).toLocaleDateString("vi-VN", {
        timeZone: "UTC",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-stone-800">
            Kế hoạch chuẩn bị bếp
          </h2>
          <p className="text-sm text-stone-500">
            Tổng số món cần chuẩn bị cho ngày đã chọn.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-stone-700">Ngày giao</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
        </label>
      </div>

      <div className="mt-4">
        {loading && <p className="text-sm text-stone-500">Đang tính...</p>}
        {error && (
          <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && summary && (
          <div className="space-y-3">
            <p className="text-sm text-stone-600">
              <span className="font-medium">{friendly}</span> ·{" "}
              <span className="font-semibold text-amber-700">
                {summary.totalOrders} đơn
              </span>
            </p>
            {summary.items.length === 0 ? (
              <p className="rounded-lg bg-stone-50 px-4 py-3 text-sm text-stone-500">
                Chưa có món nào cần chuẩn bị cho ngày này.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {summary.items.map((i) => (
                  <li
                    key={i.productId}
                    className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm"
                  >
                    <span className="text-stone-700">{i.name}</span>
                    <span className="font-bold tabular-nums text-amber-700">
                      × {i.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
