// src/routes/categoryRoutes.js
import express from "express";
import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../../controllers/owner/categoryController.js";


const router = express.Router({ mergeParams: true });

// النقاط النهائية للتصنيفات
router.post("/:storeId", createCategory);
router.get("/:storeId", getCategories);
router.get(
  "/:storeId/categories/:categoryId",
 getCategoryById
);
router.patch(
  "/:storeId/categories/:categoryId",
  updateCategory
);
router.delete(
  "/:storeId/categories/:categoryId",
  deleteCategory
);

export default router;
