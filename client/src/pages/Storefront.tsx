import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { apiGet } from "../lib/api";
import type { Order, Product } from "../types";
import { MenuItemCard } from "../components/MenuItemCard";
import { StickyCartBar } from "../components/StickyCartBar";
import { CheckoutModal } from "../components/CheckoutModal";
import { VietQrModal } from "../components/VietQrModal";
import { SuccessScreen } from "./SuccessPage";

export function Storefront() {
  const { clear } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [qrOrder, setQrOrder] = useState<Order | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiGet<Product[]>("/api/products")
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Không tải được menu.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (completedOrder) {
    return (
      <SuccessScreen
        order={completedOrder}
        onContinue={() => {
          setCompletedOrder(null);
        }}
      />
    );
  }

  return (
    <div className="pb-32">
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {loading && (
          <p className="py-12 text-center text-stone-500">Đang tải menu...</p>
        )}
        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {!loading && !error && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <MenuItemCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>

      <StickyCartBar onCheckout={() => setCheckoutOpen(true)} />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={(order) => {
          setCheckoutOpen(false);
          clear();
          if (order.addressType === "VINHOMES") {
            setQrOrder(order);
          } else {
            setCompletedOrder(order);
          }
        }}
      />

      <VietQrModal
        open={!!qrOrder}
        amount={qrOrder?.totalAmount ?? 0}
        orderId={qrOrder?.id ?? ""}
        onClose={() => {
          const o = qrOrder;
          setQrOrder(null);
          if (o) setCompletedOrder(o);
        }}
      />
    </div>
  );
}
