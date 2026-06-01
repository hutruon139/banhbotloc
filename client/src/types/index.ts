export type ProductCategory = "BANH" | "CHA" | "NUOC";

export type Product = {
  id: string;
  name: string;
  price: number;
  category: ProductCategory;
  banhUnits: number;
  chaUnits: number;
};

export type CartItem = {
  product: Product;
  quantity: number;
};

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";

export type AddressType = "MITEK" | "VINHOMES";

export type OrderItem = {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  product: Product;
};

export type Order = {
  id: string;
  customerName: string;
  phone: string;
  addressType: AddressType;
  building: string | null;
  note: string | null;
  deliveryDate: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};

export type PrepSummary = {
  date: string;
  totalOrders: number;
  items: { productId: string; name: string; quantity: number }[];
};

export type Capacity = {
  date: string;
  banhUsed: number;
  chaUsed: number;
  banhLimit: number;
  chaLimit: number;
  banhRemaining: number;
  chaRemaining: number;
};
