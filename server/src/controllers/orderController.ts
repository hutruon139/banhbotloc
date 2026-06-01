import { Request, Response, NextFunction } from "express";
import { AddressType, OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../db/client";
import { MAX_BANH_PER_DAY, MAX_CHA_PER_DAY } from "../config";
import { emitOrderEvent, toIsoDate } from "../events";

const VN_PHONE_REGEX = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDateUtc(value: string): Date | null {
  if (!DATE_REGEX.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfTodayUtc(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
}

function dayRange(start: Date): { gte: Date; lt: Date } {
  return { gte: start, lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

async function computeDayUsage(
  client: Prisma.TransactionClient | typeof prisma,
  start: Date
): Promise<{ banhUsed: number; chaUsed: number }> {
  const orders = await client.order.findMany({
    where: {
      deliveryDate: dayRange(start),
      status: { not: "CANCELLED" },
    },
    include: { items: { include: { product: true } } },
  });
  let banhUsed = 0;
  let chaUsed = 0;
  for (const o of orders) {
    for (const it of o.items) {
      banhUsed += it.product.banhUnits * it.quantity;
      chaUsed += it.product.chaUnits * it.quantity;
    }
  }
  return { banhUsed, chaUsed };
}

type IncomingItem = { productId: string; quantity: number };

type CreateOrderBody = {
  customerName?: string;
  phone?: string;
  addressType?: string;
  building?: string;
  note?: string;
  deliveryDate?: string;
  items?: IncomingItem[];
};

export async function createOrder(
  req: Request<unknown, unknown, CreateOrderBody>,
  res: Response,
  next: NextFunction
) {
  try {
    const {
      customerName,
      phone,
      addressType,
      building,
      note,
      deliveryDate,
      items,
    } = req.body ?? {};

    if (!customerName?.trim() || !phone?.trim()) {
      return res
        .status(400)
        .json({ error: "customerName and phone are required." });
    }

    if (!VN_PHONE_REGEX.test(phone.trim())) {
      return res.status(400).json({ error: "Invalid Vietnamese phone number." });
    }

    if (
      !addressType ||
      (addressType !== "MITEK" && addressType !== "VINHOMES")
    ) {
      return res
        .status(400)
        .json({ error: "addressType must be MITEK or VINHOMES." });
    }
    const normalizedBuilding =
      addressType === "VINHOMES" ? (building ?? "").trim() : null;
    if (addressType === "VINHOMES" && !normalizedBuilding) {
      return res
        .status(400)
        .json({ error: "building is required for VINHOMES delivery." });
    }

    if (!deliveryDate || typeof deliveryDate !== "string") {
      return res.status(400).json({ error: "deliveryDate is required." });
    }
    const parsedDate = parseIsoDateUtc(deliveryDate);
    if (!parsedDate) {
      return res
        .status(400)
        .json({ error: "deliveryDate must be in YYYY-MM-DD format." });
    }
    if (parsedDate.getTime() < startOfTodayUtc().getTime()) {
      return res
        .status(400)
        .json({ error: "deliveryDate cannot be in the past." });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ error: "Order must contain at least one item." });
    }

    const normalizedItems: IncomingItem[] = [];
    for (const item of items) {
      if (!item || typeof item.productId !== "string" || !item.productId.trim()) {
        return res.status(400).json({ error: "Each item requires a productId." });
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return res
          .status(400)
          .json({ error: "Each item quantity must be a positive integer." });
      }
      normalizedItems.push({ productId: item.productId, quantity: item.quantity });
    }

    const productIds = [...new Set(normalizedItems.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      return res
        .status(400)
        .json({ error: "One or more products in the order do not exist." });
    }

    const productById = new Map(products.map((p) => [p.id, p]));
    const totalAmount = normalizedItems.reduce(
      (sum, item) => sum + productById.get(item.productId)!.price * item.quantity,
      0
    );

    let newBanh = 0;
    let newCha = 0;
    for (const item of normalizedItems) {
      const p = productById.get(item.productId)!;
      newBanh += p.banhUnits * item.quantity;
      newCha += p.chaUnits * item.quantity;
    }

    try {
      const order = await prisma.$transaction(async (tx) => {
        const { banhUsed, chaUsed } = await computeDayUsage(tx, parsedDate);
        if (
          banhUsed + newBanh > MAX_BANH_PER_DAY ||
          chaUsed + newCha > MAX_CHA_PER_DAY
        ) {
          const err: Error & {
            httpStatus?: number;
            payload?: unknown;
          } = new Error("Daily capacity exceeded.");
          err.httpStatus = 400;
          err.payload = {
            error: "Daily capacity exceeded.",
            code: "CAPACITY_EXCEEDED",
            remaining: {
              banh: Math.max(0, MAX_BANH_PER_DAY - banhUsed),
              cha: Math.max(0, MAX_CHA_PER_DAY - chaUsed),
            },
            limits: { banh: MAX_BANH_PER_DAY, cha: MAX_CHA_PER_DAY },
          };
          throw err;
        }

        return tx.order.create({
          data: {
            customerName: customerName.trim(),
            phone: phone.trim(),
            addressType: addressType as AddressType,
            building: normalizedBuilding,
            note: note?.trim() || null,
            deliveryDate: parsedDate,
            totalAmount,
            items: {
              create: normalizedItems.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                price: productById.get(item.productId)!.price,
              })),
            },
          },
          include: { items: { include: { product: true } } },
        });
      });

      emitOrderEvent({
        type: "order.created",
        orderId: order.id,
        deliveryDate: toIsoDate(order.deliveryDate),
      });

      return res.status(201).json(order);
    } catch (txErr) {
      const e = txErr as Error & { httpStatus?: number; payload?: unknown };
      if (e?.httpStatus && e.payload) {
        return res.status(e.httpStatus).json(e.payload);
      }
      throw txErr;
    }
  } catch (err) {
    next(err);
  }
}

export async function listOrders(
  req: Request<unknown, unknown, unknown, { date?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const dateFilter = req.query.date;
    let where: Prisma.OrderWhereInput | undefined;
    if (dateFilter) {
      const start = parseIsoDateUtc(dateFilter);
      if (!start) {
        return res
          .status(400)
          .json({ error: "date must be in YYYY-MM-DD format." });
      }
      where = { deliveryDate: dayRange(start) };
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { items: { include: { product: true } } },
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
}

export async function getPrepSummary(
  req: Request<unknown, unknown, unknown, { date?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const dateParam = req.query.date;
    if (!dateParam) {
      return res.status(400).json({ error: "date query param is required." });
    }
    const start = parseIsoDateUtc(dateParam);
    if (!start) {
      return res
        .status(400)
        .json({ error: "date must be in YYYY-MM-DD format." });
    }

    const orders = await prisma.order.findMany({
      where: {
        deliveryDate: dayRange(start),
        status: { not: "CANCELLED" },
      },
      include: { items: { include: { product: true } } },
    });

    const byProduct = new Map<
      string,
      { productId: string; name: string; quantity: number }
    >();
    for (const order of orders) {
      for (const item of order.items) {
        const existing = byProduct.get(item.productId);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          byProduct.set(item.productId, {
            productId: item.productId,
            name: item.product.name,
            quantity: item.quantity,
          });
        }
      }
    }

    res.json({
      date: dateParam,
      totalOrders: orders.length,
      items: Array.from(byProduct.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    });
  } catch (err) {
    next(err);
  }
}

export async function getCapacity(
  req: Request<unknown, unknown, unknown, { date?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const dateParam = req.query.date;
    if (!dateParam) {
      return res.status(400).json({ error: "date query param is required." });
    }
    const start = parseIsoDateUtc(dateParam);
    if (!start) {
      return res
        .status(400)
        .json({ error: "date must be in YYYY-MM-DD format." });
    }
    const { banhUsed, chaUsed } = await computeDayUsage(prisma, start);
    res.json({
      date: dateParam,
      banhUsed,
      chaUsed,
      banhLimit: MAX_BANH_PER_DAY,
      chaLimit: MAX_CHA_PER_DAY,
      banhRemaining: Math.max(0, MAX_BANH_PER_DAY - banhUsed),
      chaRemaining: Math.max(0, MAX_CHA_PER_DAY - chaUsed),
    });
  } catch (err) {
    next(err);
  }
}

export async function lookupByPhone(
  req: Request<unknown, unknown, unknown, { phone?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const phone = req.query.phone?.trim();
    if (!phone) {
      return res.status(400).json({ error: "phone query param is required." });
    }
    if (!VN_PHONE_REGEX.test(phone)) {
      return res.status(400).json({ error: "Invalid Vietnamese phone number." });
    }
    const orders = await prisma.order.findMany({
      where: { phone },
      orderBy: { createdAt: "desc" },
      include: { items: { include: { product: true } } },
      take: 50,
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
}

type CustomerUpdateBody = {
  addressType?: string;
  building?: string;
  action?: "CANCEL";
};

export async function customerUpdateOrder(
  req: Request<{ id: string }, unknown, CustomerUpdateBody>,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const { addressType, building, action } = req.body ?? {};

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Order not found." });
    if (existing.status !== "PENDING") {
      return res.status(409).json({
        error: "Order can no longer be modified by customer.",
        code: "NOT_PENDING",
      });
    }

    if (action === "CANCEL") {
      const updated = await prisma.order.update({
        where: { id },
        data: { status: "CANCELLED" },
        include: { items: { include: { product: true } } },
      });
      emitOrderEvent({
        type: "order.cancelled",
        orderId: updated.id,
        deliveryDate: toIsoDate(updated.deliveryDate),
      });
      return res.json(updated);
    }

    if (!addressType || (addressType !== "MITEK" && addressType !== "VINHOMES")) {
      return res
        .status(400)
        .json({ error: "addressType must be MITEK or VINHOMES." });
    }
    const normalizedBuilding =
      addressType === "VINHOMES" ? (building ?? "").trim() : null;
    if (addressType === "VINHOMES" && !normalizedBuilding) {
      return res
        .status(400)
        .json({ error: "building is required for VINHOMES delivery." });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        addressType: addressType as AddressType,
        building: normalizedBuilding,
      },
      include: { items: { include: { product: true } } },
    });
    emitOrderEvent({
      type: "order.updated",
      orderId: updated.id,
      deliveryDate: toIsoDate(updated.deliveryDate),
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(
  req: Request<{ id: string }, unknown, { status?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};

    if (!status || !(status in OrderStatus)) {
      return res.status(400).json({
        error: `status must be one of: ${Object.values(OrderStatus).join(", ")}`,
      });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: status as OrderStatus },
      include: { items: { include: { product: true } } },
    });

    emitOrderEvent({
      type: status === "CANCELLED" ? "order.cancelled" : "order.updated",
      orderId: updated.id,
      deliveryDate: toIsoDate(updated.deliveryDate),
    });

    res.json(updated);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return res.status(404).json({ error: "Order not found." });
    }
    next(err);
  }
}
