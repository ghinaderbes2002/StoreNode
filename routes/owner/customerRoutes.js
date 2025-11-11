import express from "express";
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "../../controllers/owner/customerController.js";

const router = express.Router();

// إنشاء أو تحديث عميل حسب رقم الهاتف (upsert)
router.post("/:storeId/customers", createCustomer);

// جلب العملاء مع فلاتر (phone / name)
router.get("/:storeId/customers", getCustomers);

// جلب عميل معيّن مع ملخص الطلبات
router.get("/:storeId/customers/:customerId", getCustomerById);

// تحديث بيانات عميل
router.patch("/:storeId/customers/:customerId", updateCustomer);

// حذف أو إلغاء تفعيل عميل
router.delete("/:storeId/customers/:customerId", deleteCustomer);

export default router;
