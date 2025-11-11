import express from "express";
import {
  getOverview,
  getSalesReport,
  getTopProducts,
  getPromotionsReport,
  getAdsReport,
} from "../../controllers/owner/reportsController.js";

const router = express.Router();

router.get("/:storeId/reports/overview", getOverview);
router.get("/:storeId/reports/sales", getSalesReport);
router.get("/:storeId/reports/top-products", getTopProducts);
router.get("/:storeId/reports/promotions", getPromotionsReport);
router.get("/:storeId/reports/ads", getAdsReport);

export default router;
