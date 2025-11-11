import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
import { Decimal } from "@prisma/client/runtime/library.js";

/**
 * 1️⃣ إنشاء / تسجيل دفعة لطلب
 */
export const createPayment = async (req, res) => {
  const { storeId, orderId } = req.params;
  const { amount, currency, status, transaction } = req.body;

  try {
    const order = await prisma.orders.findFirst({
      where: { id: BigInt(orderId), store_id: BigInt(storeId) },
    });

    if (!order) return res.status(404).json({ error: "Order not found" });

    const payment = await prisma.payments.create({
      data: {
        order_id: order.id,
        amount: new Decimal(amount),
        currency: currency || order.currency,
        status: status || "pending",
        transaction,
      },
    });

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment,
    });
  } catch (err) {
    console.log(err);
    res
      .status(500)
      .json({ error: "Failed to create payment", detail: err.message });
  }
};

/**
 * 2️⃣ جلب مدفوعات طلب معيّن
 */
export const getOrderPayments = async (req, res) => {
  const { storeId, orderId } = req.params;

  try {
    const payments = await prisma.payments.findMany({
      where: {
        order_id: BigInt(orderId),
        order: { store_id: BigInt(storeId) },
      },
      orderBy: { created_at: "desc" },
    });

    res.json({ success: true, payments });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch payments", detail: err.message });
  }
};

/**
 * 3️⃣ جلب تقارير جميع المدفوعات مع فلاتر
 */
export const getStorePayments = async (req, res) => {
  const { storeId } = req.params;
  const { status, minAmount, maxAmount } = req.query;

  try {
    const where = {
      order: { store_id: BigInt(storeId) },
    };

    if (status) where.status = status;
    if (minAmount || maxAmount)
      where.amount = {
        gte: minAmount ? new Decimal(minAmount) : undefined,
        lte: maxAmount ? new Decimal(maxAmount) : undefined,
      };

    const payments = await prisma.payments.findMany({
      where,
      include: { order: true },
      orderBy: { created_at: "desc" },
    });

    res.json({ success: true, payments });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch store payments", detail: err.message });
  }
};
