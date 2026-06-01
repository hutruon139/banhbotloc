import { useState, type FormEvent } from "react";
import { formatVnd, useCart } from "../context/CartContext";
import { apiPost, ApiError } from "../lib/api";
import type { AddressType, Order } from "../types";
import { AddressSelector } from "./AddressSelector";

const VN_PHONE_REGEX = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: (order: Order) => void;
};

type FormState = {
  customerName: string;
  phone: string;
  addressType: AddressType;
  building: string;
  deliveryDate: string;
  note: string;
};

type Errors = Partial<Record<keyof FormState | "submit", string>>;

export function CheckoutModal({ open, onClose, onSuccess }: Props) {
  const { items, totalQuantity, totalAmount } = useCart();
  const [form, setForm] = useState<FormState>({
    customerName: "",
    phone: "",
    addressType: "MITEK",
    building: "",
    deliveryDate: todayIsoDate(),
    note: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!form.customerName.trim()) next.customerName = "Vui lòng nhập họ tên.";
    if (!form.phone.trim()) {
      next.phone = "Vui lòng nhập số điện thoại.";
    } else if (!VN_PHONE_REGEX.test(form.phone.trim())) {
      next.phone = "Số điện thoại không hợp lệ.";
    }
    if (form.addressType === "VINHOMES" && !form.building.trim()) {
      next.building = "Vui lòng nhập toà / căn hộ Vinhomes.";
    }
    if (!form.deliveryDate) {
      next.deliveryDate = "Vui lòng chọn ngày giao.";
    } else if (form.deliveryDate < todayIsoDate()) {
      next.deliveryDate = "Ngày giao không thể ở quá khứ.";
    }
    if (items.length === 0) next.submit = "Giỏ hàng đang trống.";
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const order = await apiPost<Order>("/api/orders", {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        addressType: form.addressType,
        building: form.addressType === "VINHOMES" ? form.building.trim() : undefined,
        deliveryDate: form.deliveryDate,
        note: form.note.trim() || undefined,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      });
      onSuccess(order);
    } catch (err) {
      let message = "Đặt hàng thất bại.";
      if (err instanceof ApiError) {
        if (err.body?.code === "CAPACITY_EXCEEDED") {
          const r = err.body.remaining;
          message = `Hết suất ngày này! Còn lại: ${r.banh} Bánh, ${r.cha} Chả. Vui lòng chọn ngày khác.`;
        } else if (err.message) {
          message = err.message;
        }
      } else if (err instanceof Error) {
        message = err.message;
      }
      setErrors({ submit: message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-stone-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-stone-800">Xác nhận đơn hàng</h2>
            <p className="text-sm text-stone-500">
              {totalQuantity} món · {formatVnd(totalAmount)}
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

        <div className="max-h-32 overflow-y-auto border-b border-stone-200 bg-stone-50 px-6 py-3 text-sm">
          {items.map((i) => (
            <div
              key={i.product.id}
              className="flex justify-between py-1 text-stone-700"
            >
              <span>
                {i.product.name}{" "}
                <span className="text-stone-400">× {i.quantity}</span>
              </span>
              <span className="font-medium tabular-nums">
                {formatVnd(i.product.price * i.quantity)}
              </span>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-4"
        >
          <Field
            label="Họ và tên"
            required
            value={form.customerName}
            onChange={(v) => update("customerName", v)}
            error={errors.customerName}
          />
          <Field
            label="Số điện thoại"
            required
            value={form.phone}
            onChange={(v) => update("phone", v)}
            error={errors.phone}
            placeholder="0912345678"
            inputMode="tel"
          />
          <AddressSelector
            addressType={form.addressType}
            building={form.building}
            onAddressTypeChange={(t) => update("addressType", t)}
            onBuildingChange={(v) => update("building", v)}
            buildingError={errors.building}
          />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-stone-700">
              Ngày giao<span className="ml-0.5 text-red-500">*</span>
            </span>
            <input
              type="date"
              min={todayIsoDate()}
              value={form.deliveryDate}
              onChange={(e) => update("deliveryDate", e.target.value)}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200 ${
                errors.deliveryDate ? "border-red-400" : "border-stone-300"
              }`}
            />
            {errors.deliveryDate && (
              <span className="text-xs text-red-600">{errors.deliveryDate}</span>
            )}
          </label>

          <Field
            label="Ghi chú (tuỳ chọn)"
            value={form.note}
            onChange={(v) => update("note", v)}
            multiline
          />

          {errors.submit && (
            <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              {errors.submit}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded-full bg-amber-600 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-amber-700 disabled:opacity-60"
          >
            {submitting
              ? "Đang gửi..."
              : form.addressType === "VINHOMES"
                ? `Tiếp tục thanh toán · ${formatVnd(totalAmount)}`
                : `Xác nhận · ${formatVnd(totalAmount)}`}
          </button>
        </form>
      </div>
    </div>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  error?: string;
  multiline?: boolean;
  inputMode?: "text" | "tel";
};

function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
  error,
  multiline,
  inputMode,
}: FieldProps) {
  const base =
    "w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200";
  const borderClass = error ? "border-red-400" : "border-stone-300";
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-stone-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          placeholder={placeholder}
          className={`${base} ${borderClass}`}
        />
      ) : (
        <input
          type="text"
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${base} ${borderClass}`}
        />
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}
