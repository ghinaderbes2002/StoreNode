// src/controllers/productController.js
import express from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = express();

export const createProduct = async (req, res) => {
  const { title, price, currency, stock, is_active, categoryIds } = req.body;
  const { storeId } = req.params;

  if (!storeId || isNaN(storeId)) {
    return res.status(400).json({ error: "Invalid storeId" });
  }
  const storeIdBigInt = BigInt(storeId);

  try {
    const store = await prisma.stores.findUnique({
      where: { id: storeIdBigInt },
    });
    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    if (!title || !price || !currency || stock === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (categoryIds && Array.isArray(categoryIds)) {
      const categories = await prisma.categories.findMany({
        where: {
          id: { in: categoryIds.map((id) => BigInt(id)) },
          store_id: storeIdBigInt,
        },
      });
      if (categories.length !== categoryIds.length) {
        return res.status(400).json({ error: "Some categories not found" });
      }
    }

    const product = await prisma.products.create({
      data: {
        title,
        price: parseFloat(price),
        currency,
        stock: parseInt(stock),
        is_active: is_active !== undefined ? is_active : true,
        store_id: storeIdBigInt,
        product_categories: categoryIds
          ? {
              create: categoryIds.map((categoryId) => ({
                category_id: BigInt(categoryId),
              })),
            }
          : undefined,
      },
      include: { product_categories: { include: { category: true } } },
    });

    res.status(201).json(product);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to create product", details: error.message });
  }
};

export const getProducts = async (req, res) => {
  const { storeId } = req.params;
  const { active, category, q, min_price, max_price } = req.query;

  if (!storeId || isNaN(storeId)) {
    return res.status(400).json({ error: "Invalid storeId" });
  }
  const storeIdBigInt = BigInt(storeId);

  try {
    const store = await prisma.stores.findUnique({
      where: { id: storeIdBigInt },
    });
    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    const where = { store_id: storeIdBigInt };
    if (active !== undefined) where.is_active = active === "true";
    if (category) {
      where.product_categories = { some: { category_id: BigInt(category) } };
    }
    if (q) where.title = { contains: q, mode: "insensitive" };
    if (min_price) where.price = { gte: parseFloat(min_price) };
    if (max_price) where.price = { ...where.price, lte: parseFloat(max_price) };

    const products = await prisma.products.findMany({
      where,
      include: { product_categories: { include: { category: true } } },
    });

    res.json(products);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to fetch products", details: error.message });
  }
};

export const getProductById = async (req, res) => {
  const { storeId, productId } = req.params;

  if (!storeId || isNaN(storeId) || !productId || isNaN(productId)) {
    return res.status(400).json({ error: "Invalid storeId or productId" });
  }
  const storeIdBigInt = BigInt(storeId);
  const productIdBigInt = BigInt(productId);

  try {
    const product = await prisma.products.findFirst({
      where: { id: productIdBigInt, store_id: storeIdBigInt },
      include: { product_categories: { include: { category: true } } },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to fetch product", details: error.message });
  }
};

export const updateProduct = async (req, res) => {
  const { title, price, currency, stock, is_active, categoryIds } = req.body;
  const { storeId, productId } = req.params;

  if (!storeId || isNaN(storeId) || !productId || isNaN(productId)) {
    return res.status(400).json({ error: "Invalid storeId or productId" });
  }
  const storeIdBigInt = BigInt(storeId);
  const productIdBigInt = BigInt(productId);

  try {
    const product = await prisma.products.findFirst({
      where: { id: productIdBigInt, store_id: storeIdBigInt },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    if (categoryIds && Array.isArray(categoryIds)) {
      const categories = await prisma.categories.findMany({
        where: {
          id: { in: categoryIds.map((id) => BigInt(id)) },
          store_id: storeIdBigInt,
        },
      });
      if (categories.length !== categoryIds.length) {
        return res.status(400).json({ error: "Some categories not found" });
      }
    }

    const updatedProduct = await prisma.products.update({
      where: { id: productIdBigInt },
      data: {
        title,
        price: price ? parseFloat(price) : undefined,
        currency,
        stock: stock !== undefined ? parseInt(stock) : undefined,
        is_active,
        product_categories: categoryIds
          ? {
              deleteMany: {},
              create: categoryIds.map((categoryId) => ({
                category_id: BigInt(categoryId),
              })),
            }
          : undefined,
      },
      include: { product_categories: { include: { category: true } } },
    });

    res.json(updatedProduct);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Product not found" });
    }
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to update product", details: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  const { storeId, productId } = req.params;

  if (!storeId || isNaN(storeId) || !productId || isNaN(productId)) {
    return res.status(400).json({ error: "Invalid storeId or productId" });
  }
  const storeIdBigInt = BigInt(storeId);
  const productIdBigInt = BigInt(productId);

  try {
    const product = await prisma.products.findFirst({
      where: { id: productIdBigInt, store_id: storeIdBigInt },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const orderItems = await prisma.order_items.findMany({
      where: { product_id: productIdBigInt },
    });
    if (orderItems.length > 0) {
      await prisma.products.update({
        where: { id: productIdBigInt },
        data: { is_active: false },
      });
      return res
        .status(200)
        .json({ message: "تم إخفاء المنتج لأنه مرتبط بطلبات" });
    }

    await prisma.product_categories.deleteMany({
      where: { product_id: productIdBigInt },
    });
    await prisma.products.delete({ where: { id: productIdBigInt } });

    res.status(200).json({ message: "تم الحذف" });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Product not found" });
    }
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to delete product", details: error.message });
  }
};

export const getProductCategories = async (req, res) => {
  const { storeId, productId } = req.params;

  if (!storeId || isNaN(storeId) || !productId || isNaN(productId)) {
    return res.status(400).json({ error: "Invalid storeId or productId" });
  }
  const storeIdBigInt = BigInt(storeId);
  const productIdBigInt = BigInt(productId);

  try {
    const product = await prisma.products.findFirst({
      where: { id: productIdBigInt, store_id: storeIdBigInt },
    });
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const categories = await prisma.product_categories.findMany({
      where: { product_id: productIdBigInt },
      include: { category: true },
    });

    res.json(categories.map((pc) => pc.category));
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ error: "Failed to fetch categories", details: error.message });
  }
};
