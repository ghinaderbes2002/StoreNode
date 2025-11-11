import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * 🧩 إنشاء أو تحديث عميل بالهاتف (Upsert)
 */
export const createCustomer = async (req, res) => {
  const { storeId } = req.params;
  const { name, phone } = req.body;

  if (!storeId || !phone)
    return res.status(400).json({ error: "storeId and phone are required" });

  const storeIdBigInt = BigInt(storeId);

  try {
    // تأكد إنو العميل ما موجود
    const existing = await prisma.customers.findUnique({
      where: {
        store_id_phone: {
          store_id: storeIdBigInt,
          phone,
        },
      },
    });

    if (existing)
      return res.status(409).json({ error: "Customer already exists" });

    const customer = await prisma.customers.create({
      data: {
        store_id: storeIdBigInt,
        phone,
        name,
      },
    });

    res.status(201).json({
      success: true,
      message: "Customer created successfully",
      customer,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to create customer",
      details: error.message,
    });
  }
};
/**
 * 📋 جلب العملاء مع فلاتر (الاسم، الهاتف)
 */
export const getCustomers = async (req, res) => {
  const { storeId } = req.params;
  const { name, phone } = req.query;

  if (!storeId) return res.status(400).json({ error: "storeId is required" });
  const storeIdBigInt = BigInt(storeId);

  const where = { store_id: storeIdBigInt };
  if (name) where.name = { contains: name, mode: "insensitive" };
  if (phone) where.phone = { contains: phone };

  try {
    const customers = await prisma.customers.findMany({
      where,
      orderBy: { id: "desc" },
    });

    res.json(customers);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to fetch customers",
      details: error.message,
    });
  }
};

/**
 * 🔍 جلب تفاصيل عميل مع ملخص طلباته
 */
export const getCustomerById = async (req, res) => {
  const { storeId, customerId } = req.params;

  if (!storeId || !customerId)
    return res.status(400).json({ error: "storeId and customerId are required" });

  const storeIdBigInt = BigInt(storeId);
  const customerIdBigInt = BigInt(customerId);

  try {
    const customer = await prisma.customers.findFirst({
      where: {
        id: customerIdBigInt,
        store_id: storeIdBigInt,
      },
      include: {
        orders: {
          select: {
            id: true,
            number: true,
            status: true,
            grand_total: true,
            created_at: true,
          },
        },
      },
    });

    if (!customer)
      return res.status(404).json({ error: "Customer not found" });

    const totalOrders = customer.orders.length;
    const totalSpent = customer.orders.reduce(
      (sum, o) => sum + Number(o.grand_total || 0),
      0
    );

    res.json({
      ...customer,
      summary: { totalOrders, totalSpent },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Failed to fetch customer",
      details: error.message,
    });
  }
};

/**
 * ✏️ تحديث عميل
 */
export const updateCustomer = async (req, res) => {
  const { storeId, customerId } = req.params;
  const { name, phone } = req.body;

  if (!storeId || !customerId)
    return res.status(400).json({ error: "storeId and customerId are required" });

  const customerIdBigInt = BigInt(customerId);

  try {
    const updated = await prisma.customers.update({
      where: { id: customerIdBigInt },
      data: { name, phone },
    });

    res.json(updated);
  } catch (error) {
    if (error.code === "P2025")
      return res.status(404).json({ error: "Customer not found" });

    console.error(error);
    res.status(500).json({
      error: "Failed to update customer",
      details: error.message,
    });
  }
};

/**
 * ❌ حذف أو تعطيل عميل
 */
export const deleteCustomer = async (req, res) => {
  const { storeId, customerId } = req.params;

  if (!storeId || !customerId)
    return res.status(400).json({ error: "storeId and customerId are required" });

  const customerIdBigInt = BigInt(customerId);

  try {
    // إذا عنده طلبات → ما نحذفه
    const orders = await prisma.orders.findMany({
      where: { customer_id: customerIdBigInt },
      select: { id: true },
    });

    if (orders.length > 0) {
      return res.json({
        message: "Customer has orders, cannot be deleted",
      });
    }

    await prisma.customers.delete({
      where: { id: customerIdBigInt },
    });

    res.json({ message: "Customer deleted successfully" });
  } catch (error) {
    if (error.code === "P2025")
      return res.status(404).json({ error: "Customer not found" });

    console.error(error);
    res.status(500).json({
      error: "Failed to delete customer",
      details: error.message,
    });
  }
};
