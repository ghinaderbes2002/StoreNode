// src/controllers/categoryController.js
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Utility function to convert BigInt to string
const serializeBigInt = (obj) => {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "bigint") return obj.toString();
  if (Array.isArray(obj)) return obj.map(serializeBigInt);
  if (typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [key, serializeBigInt(value)])
    );
  }
  return obj;
};

export const createCategory = async (req, res) => {
  const { name, slug, parentId } = req.body;
  const storeId = BigInt(req.params.storeId);

  try {
    // التحقق من وجود المتجر
    const store = await prisma.stores.findUnique({ where: { id: storeId } });
    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    // التحقق من وجود parentId إذا تم تمريره
    if (parentId) {
      const parent = await prisma.categories.findFirst({
        where: { id: BigInt(parentId), store_id: storeId },
      });
      if (!parent) {
        return res.status(404).json({ error: "Parent category not found" });
      }
    }

    const category = await prisma.categories.create({
      data: {
        name,
        slug,
        parent_id: parentId ? BigInt(parentId) : null,
        store_id: storeId,
      },
    });

    // تحويل BigInt إلى string قبل إرجاع الاستجابة
    res.status(201).json(serializeBigInt(category));
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(400)
        .json({ error: "Slug already exists in this store" });
    }
    throw error;
  }
};

export const getCategories = async (req, res) => {
  const storeId = BigInt(req.params.storeId);

  try {
    // التحقق من وجود المتجر
    const store = await prisma.stores.findUnique({ where: { id: storeId } });
    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    const categories = await prisma.categories.findMany({
      where: { store_id: storeId },
      include: {
        children: true,
        parent: true,
      },
    });

    // تحويل BigInt إلى string
    res.json(serializeBigInt(categories));
  } catch (error) {
    throw error;
  }
};

export const getCategoryById = async (req, res) => {
  const storeId = BigInt(req.params.storeId);
  const categoryId = BigInt(req.params.categoryId);

  try {
    const category = await prisma.categories.findFirst({
      where: { id: categoryId, store_id: storeId },
      include: {
        children: true,
        parent: true,
      },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // تحويل BigInt إلى string
    res.json(serializeBigInt(category));
  } catch (error) {
    throw error;
  }
};

export const updateCategory = async (req, res) => {
  const { name, slug, parentId } = req.body;
  const storeId = BigInt(req.params.storeId);
  const categoryId = BigInt(req.params.categoryId);

  try {
    // التحقق من وجود التصنيف
    const category = await prisma.categories.findFirst({
      where: { id: categoryId, store_id: storeId },
    });
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // التحقق من وجود parentId إذا تم تمريره
    if (parentId) {
      const parent = await prisma.categories.findFirst({
        where: { id: BigInt(parentId), store_id: storeId },
      });
      if (!parent) {
        return res.status(404).json({ error: "Parent category not found" });
      }
    }

    const updatedCategory = await prisma.categories.update({
      where: { id: categoryId },
      data: {
        name,
        slug,
        parent_id: parentId ? BigInt(parentId) : null,
      },
    });

    // تحويل BigInt إلى string
    res.json(serializeBigInt(updatedCategory));
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(400)
        .json({ error: "Slug already exists in this store" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Category not found" });
    }
    throw error;
  }
};
// src/controllers/categoryController.js
export const deleteCategory = async (req, res) => {
  const storeId = BigInt(req.params.storeId);
  const categoryId = BigInt(req.params.categoryId);

  try {
    // التحقق من وجود التصنيف
    const category = await prisma.categories.findFirst({
      where: { id: categoryId, store_id: storeId },
    });
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // إعادة ربط الأبناء بـ null
    await prisma.categories.updateMany({
      where: { parent_id: categoryId, store_id: storeId },
      data: { parent_id: null },
    });

    // حذف التصنيف
    await prisma.categories.delete({
      where: { id: categoryId },
    });

    // إرجاع رسالة تأكيد
    res.status(200).json({ message: "تم الحذف" });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Category not found" });
    }
    throw error;
  }
};