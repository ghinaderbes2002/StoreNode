import { PrismaClient } from "@prisma/client";
import multer from "multer";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

// ⚡ إعداد multer لرفع الصور
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = "./uploads/ads";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

export const upload = multer({ storage });

/**
 * 1️⃣ إنشاء إعلان
 * الصورة ترسل كملف ضمن form-data بالـ key: image
 */
export async function createAd(req, res) {
  try {
    const { storeId } = req.params;
    const { title, text, link_url, startDate, endDate, priority, isActive } =
      req.body;

    // اسم الملف المرفوع
    const image = req.file ? req.file.filename : null;

    const ad = await prisma.ads.create({
      data: {
        store_id: Number(storeId),
        title,
        text,
        image,
        link_url: link_url || null, // ⚡ استخدم link_url من req.body
        starts_at: startDate ? new Date(startDate) : null,
        ends_at: endDate ? new Date(endDate) : null,
        priority: priority ? Number(priority) : 0,
        active: isActive === "true" || isActive === true,
      },
    });

    res.status(201).json({ success: true, ad });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}


/**
 * 2️⃣ جلب الإعلانات مع فلاتر
 */
export async function getAds(req, res) {
  try {
    const { storeId } = req.params;
    const { active } = req.query;

    const where = { store_id: Number(storeId) };
    if (active !== undefined) where.active = active === "true";

    const ads = await prisma.ads.findMany({
      where,
      orderBy: { priority: "desc" },
    });

    res.json({ success: true, ads });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 3️⃣ تفاصيل إعلان
 */
export async function getAdById(req, res) {
  try {
    const { storeId, adId } = req.params;

    const ad = await prisma.ads.findFirst({
      where: {
        id: Number(adId),
        store_id: Number(storeId),
      },
    });

    if (!ad) return res.status(404).json({ error: "Ad not found" });

    res.json({ success: true, ad });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 4️⃣ تحديث إعلان
 * يمكن تعديل كل الحقول + رفع صورة جديدة
 */
export async function updateAd(req, res) {
  try {
    const { adId } = req.params;
    const updateData = { ...req.body };

    // تحويل الحقول
    if (updateData.starts_at)
      updateData.starts_at = new Date(updateData.starts_at);
    if (updateData.ends_at) updateData.ends_at = new Date(updateData.ends_at);

    if (updateData.priority !== undefined)
      updateData.priority = Number(updateData.priority);

    // تحويل isActive إلى active وحذفه
    if (updateData.isActive !== undefined) {
      updateData.active =
        updateData.isActive === "true" || updateData.isActive === true;
      delete updateData.isActive;
    }

    // إذا تم رفع صورة جديدة
    if (req.file) updateData.image = req.file.filename;

    const ad = await prisma.ads.update({
      where: { id: Number(adId) },
      data: updateData,
    });

    res.json({ success: true, ad });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * 5️⃣ حذف / تعطيل إعلان
 */
export async function deleteAd(req, res) {
  try {
    const { adId } = req.params;
    const { hard } = req.query; // ⚡ hard=true للحذف الحقيقي

    if (hard === "true") {
      // حذف نهائي
      await prisma.ads.delete({
        where: { id: Number(adId) },
      });
      return res.json({ success: true, message: "Ad permanently deleted" });
    } else {
      // تعطيل فقط
      await prisma.ads.update({
        where: { id: Number(adId) },
        data: { active: false },
      });
      return res.json({ success: true, message: "Ad disabled" });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

