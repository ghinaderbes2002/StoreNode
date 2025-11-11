import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

// دالة لمحوّل BigInt تلقائيًا
const serializeBigInt = (obj) =>
  JSON.parse(
    JSON.stringify(obj, (key, value) =>
      typeof value === "bigint" ? value.toString() : value
    )
  );

// -------------------
// إنشاء متجر + مالك مع التحقق من تفرد subdomain
export const createStore = async (req, res) => {
  try {
    const { name, subdomain, colors, logo_url, default_currency, user } =
      req.body;

    // تحقق من تفرد subdomain
    const existing = await prisma.stores.findUnique({ where: { subdomain } });
    if (existing)
      return res.status(400).json({ error: "Subdomain already exists" });

    const store = await prisma.stores.create({
      data: {
        name,
        subdomain,
        brand_primary: colors?.primary,
        brand_secondary: colors?.secondary,
        brand_accent: colors?.accent,
        logo_url,
        default_currency,
        users: {
          create: {
            phone: user.phone,
            password: user.password,
            role: user.role || "owner",
          },
        },
      },
      include: { users: true },
    });

    res.json(serializeBigInt(store));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// -------------------
// تفاصيل متجر
export const getStore = async (req, res) => {
  try {
    const { storeId } = req.params;
    const store = await prisma.stores.findUnique({
      where: { id: BigInt(storeId) },
      include: { users: true },
    });

    res.json(serializeBigInt(store));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -------------------
// تحديث الهوية
export const updateStore = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { name, colors, logo_url, default_currency } = req.body;

    const updated = await prisma.stores.update({
      where: { id: BigInt(storeId) },
      data: {
        name,
        brand_primary: colors?.primary,
        brand_secondary: colors?.secondary,
        brand_accent: colors?.accent,
        logo_url,
        default_currency,
      },
    });

    res.json(serializeBigInt(updated));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -------------------
// قائمة المتاجر
export const listStores = async (req, res) => {
  try {
    const stores = await prisma.stores.findMany();
    res.json(serializeBigInt(stores));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// -------------------
// رفع شعار
export const uploadLogo = async (req, res) => {
  try {
    const { storeId } = req.params;
    const logoPath = req.file.path;

    const updated = await prisma.stores.update({
      where: { id: BigInt(storeId) },
      data: { logo_url: logoPath },
    });

    res.json(serializeBigInt({ logo_url: logoPath }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
