import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
import { Decimal } from "@prisma/client/runtime/library";

/**
 * 1️⃣ إنشاء طلب جديد
 */
export const createOrder = async (req, res) => {
  const { storeId } = req.params;
  const {
    customer_id,
    phone,
    name,
    currency,
    items,
    billing_name,
    billing_address,
    shipping_name,
    shipping_address,
    coupon,
  } = req.body;

  try {
    const store_id = BigInt(storeId);

    if (!items || !Array.isArray(items) || items.length === 0)
      return res
        .status(400)
        .json({ error: "Order must have at least one item" });

    // 🔹 1. إنشاء عميل جديد إذا ما كان معرف
    let customerId = customer_id ? BigInt(customer_id) : null;
    if (!customerId && phone) {
      const existing = await prisma.customers.findUnique({
        where: { store_id_phone: { store_id, phone } },
      });
      if (existing) {
        customerId = existing.id;
      } else {
        const newCustomer = await prisma.customers.create({
          data: { store_id, phone, name },
        });
        customerId = newCustomer.id;
      }
    }

    // 🔹 2. حساب المجموع الفرعي + إنقاص المخزون
    let subtotal = new Decimal(0);
    const orderItemsData = [];

    for (const item of items) {
      const product = await prisma.products.findFirst({
        where: { id: BigInt(item.product_id), store_id },
      });

      if (!product || !product.is_active)
        return res
          .status(400)
          .json({ error: `Product ${item.product_id} not available` });

      if (product.stock < item.qty)
        return res
          .status(400)
          .json({ error: `Insufficient stock for ${product.title}` });

      const line_total = product.price.mul(item.qty);
      subtotal = subtotal.add(line_total);

      orderItemsData.push({
        product_id: product.id,
        unit_price: product.price,
        quantity: item.qty,
        line_total,
      });

      // ⛔️ إنقاص المخزون
      await prisma.products.update({
        where: { id: product.id },
        data: { stock: { decrement: item.qty } },
      });
    }

    // 🔹 3. تطبيق كوبون (اختياري)
    let discount = new Decimal(0);
    if (coupon) {
      const promo = await prisma.promotions.findFirst({
        where: {
          store_id,
          code: coupon,
          active: true,
          starts_at: { lte: new Date() },
          OR: [{ ends_at: null }, { ends_at: { gte: new Date() } }],
        },
      });
      if (promo) {
        discount = promo.value;
      }
    }

    const grand_total = subtotal.sub(discount);
    const orderNumber = `ORD-${Date.now()}`;

    // 🔹 4. إنشاء الطلب مع بنوده
    const order = await prisma.orders.create({
      data: {
        store_id,
        customer_id: customerId,
        number: orderNumber,
        status: "pending",
        subtotal,
        grand_total,
        currency: currency || "USD",
        billing_name,
        billing_address,
        shipping_name,
        shipping_address,
        order_items: {
          createMany: {
            data: orderItemsData,
          },
        },
      },
      include: { order_items: true },
    });

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order,
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "Failed to create order", details: err.message });
  }
};

/**
 * 2️⃣ جلب الطلبات مع فلاتر
 */
export const getOrders = async (req, res) => {
  const { storeId } = req.params;
  const { status, customer, phone, minPrice, maxPrice } = req.query;

  try {
    const where = { store_id: BigInt(storeId) };

    if (status) where.status = status;
    if (minPrice || maxPrice)
      where.grand_total = {
        gte: minPrice ? new Decimal(minPrice) : undefined,
        lte: maxPrice ? new Decimal(maxPrice) : undefined,
      };
    if (customer)
      where.customer = { name: { contains: customer, mode: "insensitive" } };
    if (phone)
      where.customer = { phone: { contains: phone, mode: "insensitive" } };

    const orders = await prisma.orders.findMany({
      where,
      include: { customer: true },
      orderBy: { created_at: "desc" },
    });

    res.json({ success: true, orders });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to get orders", details: err.message });
  }
};

/**
 * 3️⃣ جلب تفاصيل طلب
 */
export const getOrderById = async (req, res) => {
  const { storeId, orderId } = req.params;

  try {
    const order = await prisma.orders.findFirst({
      where: {
        id: BigInt(orderId),
        store_id: BigInt(storeId),
      },
      include: {
        customer: true,
        order_items: {
          include: { product: true },
        },
        order_discounts: true,
        payments: true,
      },
    });

    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json({ success: true, order });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch order", details: err.message });
  }
};

/**
 * 4️⃣ تحديث حالة الطلب
 */
export const updateOrder = async (req, res) => {
  const { storeId, orderId } = req.params;
  const data = req.body;

  try {
    const updated = await prisma.orders.update({
      where: { id: BigInt(orderId) },
      data,
    });
    res.json({ success: true, message: "Order updated", order: updated });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to update order", details: err.message });
  }
};

/**
 * 5️⃣ إضافة بند للطلب
 */
export const addOrderItem = async (req, res) => {
  const { orderId } = req.params;
  const { product_id, qty } = req.body;

  try {
    const product = await prisma.products.findFirst({
      where: { id: BigInt(product_id) },
    });

    if (!product || !product.is_active)
      return res.status(400).json({ error: "Invalid product" });

    if (product.stock < qty)
      return res.status(400).json({ error: "Insufficient stock" });

    const line_total = product.price.mul(qty);

    const item = await prisma.order_items.create({
      data: {
        order_id: BigInt(orderId),
        product_id: product.id,
        unit_price: product.price,
        quantity: qty,
        line_total,
      },
    });

    // إنقاص المخزون
    await prisma.products.update({
      where: { id: product.id },
      data: { stock: { decrement: qty } },
    });

    // إعادة حساب الإجماليات
    await recalcOrderTotals(orderId);

    res.status(201).json({ success: true, item });
  } catch (err) {
    res.status(500).json({ error: "Failed to add item", details: err.message });
  }
};

/**
 * 6️⃣ تعديل أو حذف بند (مع إعادة حساب الإجمالي)
 */
export const updateOrderItem = async (req, res) => {
  const { orderId, itemId } = req.params;
  const { qty, unit_price } = req.body;

  try {
    const updated = await prisma.order_items.update({
      where: { id: BigInt(itemId) },
      data: { quantity: qty, unit_price: new Decimal(unit_price) },
    });

    await recalcOrderTotals(orderId);
    res.json({ success: true, updated });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to update item", details: err.message });
  }
};

export const deleteOrderItem = async (req, res) => {
  const { orderId, itemId } = req.params;

  try {
    await prisma.order_items.delete({ where: { id: BigInt(itemId) } });
    await recalcOrderTotals(orderId);
    res.json({
      success: true,
      message: "Item removed and totals recalculated",
    });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to delete item", details: err.message });
  }
};

/**
 * ♻️ دالة مساعدة لإعادة حساب إجماليات الطلب
 */
const recalcOrderTotals = async (orderId) => {
  const items = await prisma.order_items.findMany({
    where: { order_id: BigInt(orderId) },
  });

  let subtotal = new Decimal(0);
  for (const i of items) subtotal = subtotal.add(i.line_total);

  await prisma.orders.update({
    where: { id: BigInt(orderId) },
    data: {
      subtotal,
      grand_total: subtotal, // لاحقًا ممكن نضيف خصومات
    },
  });
};
