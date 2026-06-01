import { useEffect, useState, type FormEvent } from "react";
import { formatVnd } from "../context/CartContext";
import { apiGet, apiPut, ApiError } from "../lib/api";
import { useOrderEvents } from "../lib/realtime";
import type { AddressType, Order } from "../types";
import { AddressSelector } from "./AddressSelector";

const VN_PHONE_REGEX = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;

const STATUS_LABEL: Record<Order["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã huỷ",
};

const STATUS_COLOR: Record<Order["status"], string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  SHIPPING: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-stone-200 text-stone-600",
};

type Props = {
  open: boolean;
  onClose: () => void;
};

export function OrderLookupModal({ open, onClose }: Props) {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function refetch(p: string) {
    try {
      const data = await apiGet<Order[]>(
        `/api/orders/lookup?phone=${encodeURIComponent(p)}`
      );
      setOrders(data);
    } catch {
      /* ignore */
    }
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!VN_PHONE_REGEX.test(phone.trim())) {
      setError("Số điện thoại không hợp lệ.");
      return;
    }
    setLoading(true);
    try {
      const data = await apiGet<Order[]>(
        `/api/orders/lookup?phone=${encodeURIComponent(phone.trim())}`
      );
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tra cứu được.");
    } finally {
      setLoading(false);
    }
  }

  useOrderEvents((event) => {
    if (!open || !orders) return;
    if (orders.some((o) => o.id === event.orderId)) {
      refetch(phone.trim());
    }
  });

  function patchLocal(updated: Order) {
    setOrders((prev) =>
      prev ? prev.map((o) => (o.id === updated.id ? updated : o)) : prev
    );
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lookup-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <h2 id="lookup-title" className="text-lg font-bold text-stone-800">
              Tra cứu đơn hàng
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Nhập số điện thoại để xem và quản lý đơn của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl leading-none text-stone-400 hover:text-stone-600"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4">
          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0912345678"
              autoFocus
              className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-amber-700 disabled:opacity-60"
            >
              {loading ? "..." : "Tra cứu"}
            </button>
          </form>

          {error && (
            <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          {orders && orders.length === 0 && (
            <p className="rounded bg-stone-50 px-3 py-3 text-sm text-stone-600">
              Không tìm thấy đơn nào với số điện thoại này.
            </p>
          )}

          {orders && orders.length > 0 && (
            <ul className="space-y-3">
              {orders.map((o) => (
                <LookupOrderRow key={o.id} order={o} onUpdated={patchLocal} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function LookupOrderRow({
  order,
  onUpdated,
}: {
  order: Order;
  onUpdated: (o: Order) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [addressType, setAddressType] = useState<AddressType>(order.addressType);
  const [building, setBuilding] = useState(order.building ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const canEdit = order.status === "PENDING";

  async function save() {
    setErr(null);
    setBusy(true);
    try {
      const updated = await apiPut<Order>(
        `/api/orders/${order.id}/customer-update`,
        {
          addressType,
          building: addressType === "VINHOMES" ? building : undefined,
        }
      );
      onUpdated(updated);
      setEditing(false);
    } catch (e) {
      setErr(
        e instanceof ApiError ? e.message : e instanceof Error ? e.message : "Lỗi."
      );
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!confirm("Huỷ đơn này?")) return;
    setErr(null);
    setBusy(true);
    try {
      const updated = await apiPut<Order>(
        `/api/orders/${order.id}/customer-update`,
        { action: "CANCEL" }
      );
      onUpdated(updated);
    } catch (e) {
      setErr(
        e instanceof ApiError ? e.message : e instanceof Error ? e.message : "Lỗi."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-stone-500">
            #{order.id.slice(0, 8)}
          </div>
          <div className="font-semibold text-stone-800">
            {new Date(order.deliveryDate).toLocaleDateString("vi-VN", {
              timeZone: "UTC",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}{" "}
            · {formatVnd(order.totalAmount)}
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOR[order.status]}`}
        >
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      <div className="mt-2 text-xs text-stone-600">
        <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold uppercase text-amber-800">
          {order.addressType}
        </span>
        {order.building && <span className="ml-2">{order.building}</span>}
      </div>

      {editing && (
        <div className="mt-3 rounded-lg border border-stone-200 bg-white p-3">
          <AddressSelector
            addressType={addressType}
            building={building}
            onAddressTypeChange={setAddressType}
            onBuildingChange={setBuilding}
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              Lưu
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded bg-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-300"
            >
              Huỷ
            </button>
          </div>
        </div>
      )}

      {err && (
        <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">
          {err}
        </p>
      )}

      {canEdit ? (
        !editing && (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={busy}
              className="rounded border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              Đổi địa chỉ
            </button>
            <button
              type="button"
              onClick={cancel}
              disabled={busy}
              className="rounded border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Huỷ đơn
            </button>
          </div>
        )
      ) : (
        <p className="mt-2 text-xs italic text-stone-400">
          Đơn đã được {STATUS_LABEL[order.status].toLowerCase()} — không thể
          chỉnh sửa.
        </p>
      )}
    </li>
  );
}
