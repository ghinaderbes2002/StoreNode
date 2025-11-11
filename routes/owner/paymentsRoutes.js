import express from "express";
import {
  createPayment,
  getOrderPayments,
  getStorePayments,
} from "../../controllers/owner/paymentsController.js";

const router = express.Router({ mergeParams: true });

// تسجيل دفعة لطلب معيّن
router.post("/:storeId/orders/:orderId/payments", createPayment);

// جلب مدفوعات لطلب معيّن
router.get("/:storeId/orders/:orderId/payments", getOrderPayments);

// جلب تقارير مدفوعات المتجر كامل
router.get("/:storeId/payments", getStorePayments);

export default router;
