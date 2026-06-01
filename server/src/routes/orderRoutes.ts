import { Router } from "express";
import {
  createOrder,
  customerUpdateOrder,
  getCapacity,
  getPrepSummary,
  listOrders,
  lookupByPhone,
  updateOrderStatus,
} from "../controllers/orderController";

const router = Router();

router.get("/", listOrders);
router.get("/capacity", getCapacity);
router.get("/lookup", lookupByPhone);
router.get("/prep-summary", getPrepSummary);
router.post("/", createOrder);
router.put("/:id/customer-update", customerUpdateOrder);
router.patch("/:id/status", updateOrderStatus);

export default router;
