import express from "express";
import {
  createAd,
  getAds,
  getAdById,
  updateAd,
  deleteAd,
  upload,
} from "../../controllers/owner/adsController.js";

const router = express.Router({ mergeParams: true });

// إنشاء إعلان مع رفع صورة
router.post("/:storeId/ads", upload.single("image"), createAd);

// جلب الإعلانات
router.get("/:storeId/ads", getAds);

// تفاصيل إعلان
router.get("/:storeId/ads/:adId", getAdById);

// تحديث إعلان + رفع صورة جديدة اختياري
router.patch("/:storeId/ads/:adId", upload.single("image"), updateAd);

// حذف / تعطيل إعلان
router.delete("/:storeId/ads/:adId", deleteAd);

export default router;
