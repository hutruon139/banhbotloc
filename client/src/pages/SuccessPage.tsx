import { formatVnd } from "../context/CartContext";
import type { Order } from "../types";

type Props = {
  order: Order;
  onContinue: () => void;
};

export function SuccessScreen({ order, onContinue }: Props) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-12 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-4xl">
        ✓
      </div>
      <h1 className="mt-4 text-2xl font-bold text-stone-800">
        Đã đặt hàng thành công!
      </h1>
      <p className="mt-1 text-sm text-stone-500">
        Mã đơn:{" "}
        <span className="font-mono text-stone-700">{order.id.slice(0, 8)}</span>
      </p>

      <div className="mt-6 w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
          Thông tin giao hàng
        </h2>
        <p className="font-medium text-stone-800">{order.customerName}</p>
        <p className="text-sm text-stone-600">{order.phone}</p>
        <p className="text-sm text-stone-600">
          <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
            {order.addressType}
          </span>
          {order.building && (
            <span className="ml-2 text-stone-700">{order.building}</span>
          )}
        </p>
        <p className="mt-2 text-sm text-stone-600">
          <span className="font-medium text-stone-700">Ngày giao: </span>
          {new Date(order.deliveryDate).toLocaleDateString("vi-VN", {
            timeZone: "UTC",
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
        {order.note && (
          <p className="mt-2 text-sm italic text-stone-500">"{order.note}"</p>
        )}
      </div>

      <div className="mt-4 w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
          Chi tiết đơn
        </h2>
        <ul className="divide-y divide-stone-100">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2 text-sm">
              <span className="text-stone-700">
                {i.product.name}{" "}
                <span className="text-stone-400">× {i.quantity}</span>
              </span>
              <span className="font-medium tabular-nums">
                {formatVnd(i.price * i.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-stone-200 pt-3 text-base font-bold">
          <span>Tổng cộng</span>
          <span className="text-amber-700">{formatVnd(order.totalAmount)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="mt-8 rounded-full bg-amber-600 px-8 py-3 font-semibold text-white shadow-md transition hover:bg-amber-700"
      >
        Đặt thêm đơn khác
      </button>
    </div>
  );
}
