import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Product } from "../types";

type CartContextValue = {
  items: CartItem[];
  totalQuantity: number;
  totalAmount: number;
  getQuantity: (productId: string) => number;
  addItem: (product: Product, amount?: number) => void;
  removeItem: (productId: string, amount?: number) => void;
  setQuantity: (product: Product, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const setQuantity = useCallback((product: Product, quantity: number) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.product.id !== product.id);
      if (quantity > 0) {
        next.push({ product, quantity });
      }
      return next;
    });
  }, []);

  const addItem = useCallback((product: Product, amount = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + amount }
            : i
        );
      }
      return [...prev, { product, quantity: Math.max(1, amount) }];
    });
  }, []);

  const removeItem = useCallback((productId: string, amount = 1) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: i.quantity - amount }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const { totalQuantity, totalAmount } = useMemo(() => {
    return items.reduce(
      (acc, i) => {
        acc.totalQuantity += i.quantity;
        acc.totalAmount += i.quantity * i.product.price;
        return acc;
      },
      { totalQuantity: 0, totalAmount: 0 }
    );
  }, [items]);

  const getQuantity = useCallback(
    (productId: string) =>
      items.find((i) => i.product.id === productId)?.quantity ?? 0,
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalQuantity,
      totalAmount,
      getQuantity,
      addItem,
      removeItem,
      setQuantity,
      clear,
    }),
    [
      items,
      totalQuantity,
      totalAmount,
      getQuantity,
      addItem,
      removeItem,
      setQuantity,
      clear,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} ₫`;
}
