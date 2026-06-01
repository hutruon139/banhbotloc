import { formatVnd, useCart } from "../context/CartContext";
import type { Product } from "../types";

type Props = {
  product: Product;
};

export function MenuItemCard({ product }: Props) {
  const { getQuantity, addItem, removeItem } = useCart();
  const qty = getQuantity(product.id);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="flex h-40 items-center justify-center bg-gradient-to-br from-amber-100 to-amber-200 text-5xl">
        🥟
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-semibold text-stone-800">{product.name}</h3>
        <p className="mt-1 text-sm font-medium text-amber-700">
          {formatVnd(product.price)}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => removeItem(product.id)}
              disabled={qty === 0}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 bg-white text-lg font-bold text-stone-600 transition hover:border-amber-500 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={`Decrease ${product.name}`}
            >
              −
            </button>
            <span className="w-6 text-center text-base font-semibold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => addItem(product)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-lg font-bold text-white transition hover:bg-amber-600"
              aria-label={`Increase ${product.name}`}
            >
              +
            </button>
          </div>

          {qty > 0 && (
            <span className="text-sm font-semibold text-stone-700">
              {formatVnd(qty * product.price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
