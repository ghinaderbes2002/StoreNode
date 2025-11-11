// src/routes/productRoutes.js
import express from "express";
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
//   setProductCategories,
  getProductCategories,
} from "../../controllers/owner/productController.js";

const router = express.Router({ mergeParams: true });

// النقاط النهائية للمنتجات
router.post("/:storeId/products", createProduct);
router.get("/:storeId/products", getProducts);
router.get("/:storeId/products/:productId", getProductById);
router.patch("/:storeId/products/:productId", updateProduct);
router.delete("/:storeId/products/:productId", deleteProduct);
// router.post("/:storeId/products/:productId/categories", setProductCategories);
router.get("/:storeId/products/:productId/categories", getProductCategories);

export default router;
