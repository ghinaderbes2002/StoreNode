import express from "express";
import {
  createPromotion,
  getPromotions,
  getPromotionById,
  updatePromotion,
  deletePromotion,
} from "../../controllers/owner/promotionsController.js";

const router = express.Router({ mergeParams: true });

// إنشاء عرض
router.post("/:storeId/promotions", createPromotion);

// قائمة العروض + فلاتر
router.get("/:storeId/promotions", getPromotions);

// تفاصيل عرض
router.get("/:storeId/promotions/:promotionId", getPromotionById);

// تعديل عرض
router.patch("/:storeId/promotions/:promotionId", updatePromotion);

// حذف / إيقاف عرض
router.delete("/:storeId/promotions/:promotionId", deletePromotion);

export default router;
