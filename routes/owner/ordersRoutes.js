import express from "express";
import {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  addOrderItem,
  updateOrderItem,
  deleteOrderItem,
} from "../../controllers/owner/ordersController.js";

const router = express.Router({ mergeParams: true });

// الطلبات
router.post("/:storeId/orders", createOrder);
router.get("/:storeId/orders", getOrders);
router.get("/:storeId/orders/:orderId", getOrderById);
router.patch("/:storeId/orders/:orderId", updateOrder);

// بنود الطلب
router.post("/:storeId/orders/:orderId/items", addOrderItem);
router.patch("/:storeId/orders/:orderId/items/:itemId", updateOrderItem);
router.delete("/:storeId/orders/:orderId/items/:itemId", deleteOrderItem);

export default router;
