import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiPatch } from "../lib/api";
import { useOrderEvents } from "../lib/realtime";
import { formatVnd } from "../context/CartContext";
import type { Capacity, Order, OrderItem, OrderStatus } from "../types";
import { ORDER_STATUSES, StatusBadge, statusBorderClass } from "../components/StatusBadge";
import { PrepPlanner } from "../components/PrepPlanner";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterDate, setFilterDate] = useState<string>(todayIsoDate());
  const [capacity, setCapacity] = useState<Capacity | null>(null);

  const fetchOrders = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = date ? `?date=${date}` : "";
      const data = await apiGet<Order[]>(`/api/orders${qs}`);
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được đơn hàng.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders(filterDate);
  }, [fetchOrders, filterDate]);

  useOrderEvents((event) => {
    if (!filterDate || event.deliveryDate === filterDate) {
      fetchOrders(filterDate);
    }
  });

  useEffect(() => {
    if (!filterDate) {
      setCapacity(null);
      return;
    }
    let cancelled = false;
    apiGet<Capacity>(`/api/orders/capacity?date=${filterDate}`)
      .then((c) => {
        if (!cancelled) setCapacity(c);
      })
      .catch(() => {
        if (!cancelled) setCapacity(null);
      });
    return () => {
      cancelled = true;
    };
  }, [filterDate, orders]);

  const metrics = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();

    let pending = 0;
    let itemsSoldToday = 0;
    let expectedRevenue = 0;

    for (const o of orders) {
      if (o.status === "PENDING") pending += 1;
      if (o.status !== "CANCELLED") expectedRevenue += o.totalAmount;
      if (new Date(o.createdAt).getTime() >= todayMs && o.status !== "CANCELLED") {
        for (const item of o.items) itemsSoldToday += item.quantity;
      }
    }
    return { pending, itemsSoldToday, expectedRevenue };
  }, [orders]);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    const previous = orders;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    setUpdatingId(orderId);
    try {
      const updated = await apiPatch<Order>(`/api/orders/${orderId}/status`, {
        status,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      setOrders(previous);
      alert(err instanceof Error ? err.message : "Cập nhật thất bại.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold text-stone-800 sm:text-3xl">
            Quản lý đơn hàng
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Tổng quan đơn Bánh Bột Lọc Huế Ơi — cập nhật theo thời gian thực.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Đơn chờ xử lý"
            value={metrics.pending.toString()}
            tone="yellow"
          />
          <MetricCard
            label="Món bán hôm nay"
            value={metrics.itemsSoldToday.toString()}
            tone="blue"
          />
          <MetricCard
            label="Doanh thu dự kiến"
            value={formatVnd(metrics.expectedRevenue)}
            tone="emerald"
          />
        </section>

        <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-semibold uppercase tracking-wide text-stone-500">
              Lọc theo ngày giao
            </span>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
            />
          </label>
          <button
            type="button"
            onClick={() => setFilterDate(todayIsoDate())}
            className="rounded border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => setFilterDate("")}
            className="rounded border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Tất cả
          </button>
        </section>

        {capacity && <CapacityRemaining capacity={capacity} />}

        <PrepPlanner />

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {loading && (
            <p className="px-6 py-8 text-center text-stone-500">Đang tải...</p>
          )}
          {error && (
            <p className="m-4 rounded bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {!loading && !error && orders.length === 0 && (
            <p className="px-6 py-8 text-center text-stone-500">
              Chưa có đơn hàng nào.
            </p>
          )}
          {!loading && !error && orders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-stone-200 text-sm">
                <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Mã đơn</th>
                    <th className="px-4 py-3">Ngày đặt</th>
                    <th className="px-4 py-3">Ngày giao</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3 text-right">Tổng tiền</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="align-top">
                      <td className="px-4 py-3 font-mono text-xs text-stone-600">
                        {o.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {new Date(o.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">
                        {new Date(o.deliveryDate).toLocaleDateString("vi-VN", {
                          timeZone: "UTC",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-800">
                          {o.customerName}
                        </div>
                        <div className="text-xs text-stone-500">{o.phone}</div>
                        <div className="text-xs text-stone-500">
                          <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 font-semibold uppercase text-amber-800">
                            {o.addressType}
                          </span>
                          {o.building && (
                            <span className="ml-1.5">{o.building}</span>
                          )}
                        </div>
                        {o.note && (
                          <div className="mt-1 text-xs italic text-stone-400">
                            "{o.note}"
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <ul className="space-y-1 text-xs text-stone-700">
                          {o.items.map((i) => (
                            <li key={i.id}>
                              <div>
                                {i.product.name}{" "}
                                <span className="text-stone-400">
                                  × {i.quantity}
                                </span>
                              </div>
                              <ItemBreakdown item={i} />
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-amber-700">
                        {formatVnd(o.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-2">
                          <StatusBadge status={o.status} />
                          <select
                            value={o.status}
                            disabled={updatingId === o.id}
                            onChange={(e) =>
                              handleStatusChange(o.id, e.target.value as OrderStatus)
                            }
                            className={`rounded-md border bg-white px-2 py-1 text-xs font-medium outline-none transition focus:ring-2 focus:ring-amber-200 disabled:opacity-60 ${statusBorderClass(
                              o.status
                            )}`}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

type MetricCardProps = {
  label: string;
  value: string;
  tone: "yellow" | "blue" | "emerald";
};

const TONE_STYLES: Record<MetricCardProps["tone"], string> = {
  yellow: "bg-yellow-50 border-yellow-200 text-yellow-800",
  blue: "bg-blue-50 border-blue-200 text-blue-800",
  emerald: "bg-emerald-50 border-emerald-200 text-emerald-800",
};

function MetricCard({ label, value, tone }: MetricCardProps) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${TONE_STYLES[tone]}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

function ItemBreakdown({ item }: { item: OrderItem }) {
  const banh = (item.product.banhUnits ?? 0) * item.quantity;
  const cha = (item.product.chaUnits ?? 0) * item.quantity;
  if (banh === 0 && cha === 0) return null;
  const parts: string[] = [];
  if (banh > 0) parts.push(`${banh}× Bánh`);
  if (cha > 0) parts.push(`${cha}× Chả`);
  return (
    <div className="font-semibold text-stone-600">→ {parts.join(" + ")}</div>
  );
}

function CapacityRemaining({ capacity }: { capacity: Capacity }) {
  const banhPct = capacity.banhRemaining / capacity.banhLimit;
  const chaPct = capacity.chaRemaining / capacity.chaLimit;
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Suất còn lại — {capacity.date}
        </h2>
        <span className="text-xs text-stone-400">
          Đã đặt: {capacity.banhUsed} Bánh / {capacity.chaUsed} Chả
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <RemainingBar
          label="Bánh"
          remaining={capacity.banhRemaining}
          limit={capacity.banhLimit}
          pct={banhPct}
        />
        <RemainingBar
          label="Chả"
          remaining={capacity.chaRemaining}
          limit={capacity.chaLimit}
          pct={chaPct}
        />
      </div>
    </section>
  );
}

function RemainingBar({
  label,
  remaining,
  limit,
  pct,
}: {
  label: string;
  remaining: number;
  limit: number;
  pct: number;
}) {
  const danger = remaining === 0;
  const warn = !danger && pct <= 0.1;
  const barColor = danger
    ? "bg-red-500"
    : warn
      ? "bg-amber-500"
      : "bg-emerald-500";
  const tone = danger
    ? "text-red-700"
    : warn
      ? "text-amber-700"
      : "text-emerald-700";
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-stone-700">{label}</span>
        <span className={`text-2xl font-bold tabular-nums ${tone}`}>
          {remaining}
          <span className="ml-1 text-sm font-normal text-stone-400">
            / {limit} còn lại
          </span>
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full transition-all ${barColor}`}
          style={{ width: `${Math.max(0, Math.min(100, pct * 100))}%` }}
        />
      </div>
    </div>
  );
}
