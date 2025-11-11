import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * 1️⃣ إضافة مستخدم جديد (مشرف)
 */
export async function createUser(req, res) {
  try {
    const { storeId } = req.params;
    const { phone, role, password } = req.body; // ✅ بدون name

    if (!phone || !role) {
      return res.status(400).json({ error: "Phone and role are required" });
    }

    const existing = await prisma.users.findFirst({
      where: { store_id: Number(storeId), phone },
    });
    if (existing) return res.status(400).json({ error: "User already exists" });

    const user = await prisma.users.create({
      data: {
        store_id: Number(storeId),
        phone,
        role,
        password: password || null, // اختياري
      },
    });

    res.status(201).json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}


/**
 * 2️⃣ جلب قائمة المستخدمين مع فلترة
 */
export async function getUsers(req, res) {
  try {
    const { storeId } = req.params;
    const { role, phone } = req.query;

    const where = { store_id: Number(storeId) };
    if (role) where.role = role;
    if (phone) where.phone = phone;

    const users = await prisma.users.findMany({ where });

    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 3️⃣ تحديث بيانات أو دور المستخدم
 */
export async function updateUser(req, res) {
  try {
    const { userId } = req.params;
    const updateData = { ...req.body };

    const user = await prisma.users.update({
      where: { id: Number(userId) },
      data: updateData,
    });

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 4️⃣ تعطيل/حذف مستخدم (حسب السياسة)
 */
export async function deleteUser(req, res) {
  try {
    const { userId } = req.params;

    // هنا اعتمدنا سياسة التعطيل بدل الحذف النهائي
    const user = await prisma.users.update({
      where: { id: Number(userId) },
      data: { role: "DISABLED" }, // أو أي حقل تميز المستخدم المعطل
    });

    res.json({ success: true, message: "User disabled", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
