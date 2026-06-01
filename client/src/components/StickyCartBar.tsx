import { formatVnd, useCart } from "../context/CartContext";

type Props = {
  onCheckout: () => void;
};

export function StickyCartBar({ onCheckout }: Props) {
  const { totalQuantity, totalAmount } = useCart();

  if (totalQuantity === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-wide text-stone-500">
            {totalQuantity} item{totalQuantity > 1 ? "s" : ""}
          </span>
          <span className="text-xl font-bold text-amber-700">
            {formatVnd(totalAmount)}
          </span>
        </div>
        <button
          type="button"
          onClick={onCheckout}
          className="rounded-full bg-amber-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-amber-700"
        >
          Đặt hàng →
        </button>
      </div>
    </div>
  );
}
