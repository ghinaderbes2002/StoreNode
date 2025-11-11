import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * 1️⃣ إنشاء عرض جديد
 */
export async function createPromotion(req, res) {
  try {
    const { storeId } = req.params;
    const {
      name,
      type,
      value,
      code,
      startDate,
      endDate,
      isActive,
      productIds = [],
      categoryIds = [],
    } = req.body;

    // تحديد applies_to تلقائي
    let applies_to = "ALL";
    if (productIds.length > 0) applies_to = "PRODUCTS";
    else if (categoryIds.length > 0) applies_to = "CATEGORIES";

    const promotion = await prisma.promotions.create({
      data: {
        store_id: Number(storeId),
        name,
        type,
        value,
        code,
        applies_to, // تلقائي حسب المنتجات/التصنيفات
        starts_at: startDate ? new Date(startDate) : null,
        ends_at: endDate ? new Date(endDate) : null,
        active: isActive ?? true,
      },
    });

    // تعيين المنتجات (اختياري)
    if (productIds.length > 0) {
      await prisma.promotion_products.createMany({
        data: productIds.map((id) => ({
          product_id: Number(id),
          promotion_id: promotion.id,
        })),
      });
    }

    // تعيين التصنيفات (اختياري)
    if (categoryIds.length > 0) {
      await prisma.promotion_categories.createMany({
        data: categoryIds.map((id) => ({
          category_id: Number(id),
          promotion_id: promotion.id,
        })),
      });
    }

    res.status(201).json({
      success: true,
      message: "Promotion created successfully",
      promotion,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * 2️⃣ جلب العروض مع فلاتر
 */
export async function getPromotions(req, res) {
  try {
    const { storeId } = req.params;
    const { active, type } = req.query;

    const where = { store_id: Number(storeId) };
    if (active !== undefined) where.active = active === "true";
    if (type) where.type = type;

    const promotions = await prisma.promotions.findMany({
      where,
      orderBy: { created_at: "desc" },
    });

    res.json({ success: true, promotions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 3️⃣ تفاصيل عرض
 */
export async function getPromotionById(req, res) {
  try {
    const { storeId, promotionId } = req.params;

    const promotion = await prisma.promotions.findFirst({
      where: {
        id: Number(promotionId),
        store_id: Number(storeId),
      },
      include: {
        promotion_products: { include: { product: true } },
        promotion_categories: { include: { category: true } },
      },
    });

    if (!promotion)
      return res.status(404).json({ error: "Promotion not found" });

    res.json({ success: true, promotion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 4️⃣ تعديل عرض (يدعم تعديل كل شيء + replace للربط)
 */
export async function updatePromotion(req, res) {
  try {
    const { storeId, promotionId } = req.params;
    const { productIds, categoryIds, ...updateData } = req.body;

    // تحويل تواريخ لISO Date (إذا موجودة)
    if (updateData.starts_at)
      updateData.starts_at = new Date(updateData.starts_at);
    if (updateData.ends_at) updateData.ends_at = new Date(updateData.ends_at);

    // تحديث البيانات الأساسية أولًا
    const promotion = await prisma.promotions.update({
      where: { id: Number(promotionId) },
      data: updateData,
    });

    // استبدال المنتجات (اختياري)
    if (Array.isArray(productIds)) {
      await prisma.promotion_products.deleteMany({
        where: { promotion_id: promotion.id },
      });
      if (productIds.length > 0) {
        await prisma.promotion_products.createMany({
          data: productIds.map((id) => ({
            product_id: Number(id),
            promotion_id: promotion.id,
          })),
        });
      }
    }

    // استبدال التصنيفات (اختياري)
    if (Array.isArray(categoryIds)) {
      await prisma.promotion_categories.deleteMany({
        where: { promotion_id: promotion.id },
      });
      if (categoryIds.length > 0) {
        await prisma.promotion_categories.createMany({
          data: categoryIds.map((id) => ({
            category_id: Number(id),
            promotion_id: promotion.id,
          })),
        });
      }
    }

    // تحديث applies_to تلقائي حسب المحتوى
    let applies_to = "ALL";
    if (
      Array.isArray(productIds) &&
      productIds.length > 0 &&
      Array.isArray(categoryIds) &&
      categoryIds.length > 0
    )
      applies_to = "BOTH";
    else if (Array.isArray(productIds) && productIds.length > 0)
      applies_to = "PRODUCTS";
    else if (Array.isArray(categoryIds) && categoryIds.length > 0)
      applies_to = "CATEGORIES";

    await prisma.promotions.update({
      where: { id: promotion.id },
      data: { applies_to },
    });

    res.json({
      success: true,
      message: "Promotion updated successfully",
      promotion,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * 5️⃣ حذف / إيقاف عرض
 */
export async function deletePromotion(req, res) {
  try {
    const { promotionId } = req.params;

    await prisma.promotions.update({
      where: { id: Number(promotionId) },
      data: { active: false },
    });

    res.json({ success: true, message: "Promotion disabled" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
