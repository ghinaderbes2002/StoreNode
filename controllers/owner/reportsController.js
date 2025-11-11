import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * 1️⃣ نظرة عامة Dashboard
 */
export async function getOverview(req, res) {
  try {
    const { storeId } = req.params;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const ordersToday = await prisma.orders.findMany({
      where: { store_id: Number(storeId), created_at: { gte: today } },
      select: { grand_total: true },
    });

    const totalSalesToday = ordersToday.reduce(
      (sum, o) => sum + Number(o.grand_total),
      0
    );
    const avgOrderValue = ordersToday.length
      ? totalSalesToday / ordersToday.length
      : 0;

    const lowStockProducts = await prisma.products.count({
      where: { store_id: Number(storeId), stock: { lt: 5 } },
    });

    res.json({
      success: true,
      data: {
        ordersToday: ordersToday.length,
        totalSalesToday,
        avgOrderValue,
        lowStockProducts,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 2️⃣ مبيعات حسب الفترة
 */
export async function getSalesReport(req, res) {
  try {
    const { storeId } = req.params;
    const { from, to } = req.query;

    const orders = await prisma.orders.findMany({
      where: {
        store_id: Number(storeId),
        created_at: {
          gte: from ? new Date(from) : undefined,
          lte: to ? new Date(to) : undefined,
        },
      },
      include: { order_items: true },
    });

    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 3️⃣ أكثر المنتجات مبيعًا
 */
export async function getTopProducts(req, res) {
  try {
    const { storeId } = req.params;

    const top = await prisma.order_items.groupBy({
      by: ["product_id"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 10,
    });

    res.json({ success: true, top });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 4️⃣ أداء العروض
 */
export async function getPromotionsReport(req, res) {
  try {
    const { storeId } = req.params;

    const promos = await prisma.order_discounts.findMany({
      where: { order: { store_id: Number(storeId) } },
      include: { promotion: true },
    });

    res.json({ success: true, promos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 5️⃣ إحصائيات الإعلانات (مبدئياً بدون clicks/views)
 */
export async function getAdsReport(req, res) {
  try {
    const { storeId } = req.params;

    const ads = await prisma.ads.findMany({
      where: { store_id: Number(storeId) },
      orderBy: { priority: "desc" },
    });

    res.json({ success: true, ads });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
