1. Project OverviewBuild a full-stack web application for ordering Bánh Bột Lọc Huế and managing customer orders. The system features customized delivery rules for Mitek and Vinhomes, dynamic QR code payments, customer self-service order modifications via phone number lookup, and daily kitchen capacity guardrails.2. Tech Stack & ArchitectureFrontend: React (Vite, TypeScript, Tailwind CSS)Backend: Node.js (Express, TypeScript)Database: PostgreSQL (with Prisma ORM)Architecture: Monorepo structure splitting client and server3. Revised Database SchemaPrisma Schema (schema.prisma)Đoạn mãdatasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Product {
  id          String      @id @default(uuid())
  name        String      @unique
  price       Int         // Price in VND
  category    ProductCategory // To calculate structural capacity constraints
  orderItems  OrderItem[]
}

model Order {
  id           String      @id @default(uuid())
  customerName String
  phone        String
  addressType  AddressType
  building     String?     // Required only if AddressType is VINHOMES
  note         String?
  deliveryDate DateTime    // Pure target date (YYYY-MM-DD)
  totalAmount  Int
  status       OrderStatus @default(PENDING)
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  items        OrderItem[]
}

model OrderItem {
  id        String  @id @default(uuid())
  orderId   String
  productId String
  quantity  Int
  price     Int       // Historical price at time of order
  order     Order   @relation(fields: [orderId], references: [id])
  product   Product @relation(fields: [productId], references: [id])
}

enum OrderStatus {
  PENDING
  CONFIRMED
  SHIPPING
  COMPLETED
  CANCELLED
}

enum AddressType {
  MITEK
  VINHOMES
}

enum ProductCategory {
  BANH
  CHA
  NUOC
}
Initial Menu Data & Classification Tagging (Seed Data)Menu ItemPrice (VND)CategoryBánh chay3,500BANHBánh bột lọc tôm thịt3,500BANHCombo 11 bánh lọc tôm thịt35,000BANH (Contains 10 Bánh)Combo 10 bánh tôm thịt + 1 chả40,000BANH (10 Bánh) / CHA (1 Chả)Bánh lọc tôm4,000BANHCombo 11 Bánh lọc tôm40,000BANH (Contains 10 Bánh)Combo 10 bánh tôm + 1 chả45,000BANH (10 Bánh) / CHA (1 Chả)Chả Huế8,000CHACombo 2 chả Huế15,000CHA (Contains 2 Chả)Nước Sâm14,000NUOC4. Key Features & Business Logic RulesCapacity Guardrails (Max Daily Output Limits)The kitchen has hard ceiling restrictions for any single deliveryDate. The backend must validate inventory totals across all orders matching the target date before accepting a submission:Maximum Bánh (All varieties combined): 150 pieces per day.Maximum Chả (All varieties combined): 100 pieces per day.Note: When evaluating structural combos (e.g., Combo 10 bánh tôm thịt + 1 chả), the logic must accurately extract individual item counts (10 Bánh units and 1 Chả unit) toward the global daily threshold.Phase 1: Customer Storefront & Dynamic Checkout FlowAddress Selector Interface: * Replaces unstructured input text field with a toggle choice: Mitek or Vinhomes.If Vinhomes is chosen, a mandatory text input appears asking for the specific Building Name (e.g., Landmark 4, Park 1).Location-Dependent Payment Logic:Mitek Orders: Skips checkout payment screens entirely. Order is created directly as PENDING.Vinhomes Orders: Prompts the user with a modal layout overlay showing a VietQR / Bank Transfer QR Code alongside exact total costs. Includes a notice: "Admin will review payment and manually confirm your order."Self-Service Order Lookup Panel:Customers can input their Phone Number to pull up active transactions.If the order status is currently PENDING, display accessible action links to Cancel Order or Change Address Details inline. If status shifts past pending, gray out editing options.Phase 2: Backend API AdditionsPOST /api/orders — Runs transactional check evaluating daily threshold limits. If the aggregate sum of existing items + new requests crosses 150 Bánh or 100 Chả for that date, return an explicit error code (400 Capacity Exceeded).GET /api/orders/lookup?phone=0xxxxxxxxx — Fetches history filtering down to matching phone parameters.PUT /api/orders/:id/customer-update — Modifies address variations or marks order status as CANCELLED safely from customer action inputs (if current status is PENDING).Phase 3: Enhanced Admin DashboardDate Filter Engine: A prominent calendar dropdown tool filtering the main data table view to show orders matching only the selected date ("đơn hôm nào").Enhanced Production Visibility (Detail Đơn Hàng):Every item listing row inside an individual order block must display clear breakdowns to make kitchen assembly effortless.Instead of raw combo names complicating the cooking process, the order details should show parsed numbers:Example Display: Combo 10 bánh tôm + 1 chả $\rightarrow$ Show: 10x Bánh Tôm | 1x Chả in bold layout viewports.5. Coding Instructions & Design GuardrailsTimezone Safety: Strip incoming datetime variables to basic UTC midnights to avoid parsing shifting windows across Vietnam Standard Time (ICT).UI Notifications: Inform users visually on the interface calendar picking tool if a certain target date has already reached capacity constraints so they don't fill out forms in vain.