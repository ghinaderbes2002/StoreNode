import pkg from "@prisma/client";
import jwt from "jsonwebtoken";
import { generateOTP, otpExpiration } from "../../utils/otp.js";
import axios from "axios";

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// تعريف الأدوار
const Role = {
  OWNER: "OWNER",
  CUSTOMER: "CUSTOMER",
};

/**
 * إرسال OTP
 */
export const sendOtp = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: "Phone is required" });

    const code = generateOTP();
    const expires_at = otpExpiration();

    await prisma.otp_codes.create({
      data: { phone, code, expires_at },
    });

    console.log("Sending OTP to:", phone, "Code:", code);

    const apiUrl = `https://otp.anycode-sy.com/api/auth/send-otp`;
    await axios.post(
      apiUrl,
      { phone_number: phone, otp: code },
      {
        headers: {
          "x-api-key": process.env.WHATSAPP_TOKEN,
          "Content-Type": "application/json",
        },
      }
    );

    res.json({ message: "OTP sent successfully via WhatsApp", otp: code });
  } catch (err) {
    console.log("WHATSAPP ERROR:", err.response?.data || err.message);
    return res.status(500).json({ error: "Error sending OTP" });
  }
};

/**
 * التحقق من OTP + تسجيل المستخدم أو تسجيل الدخول
 */
export const verifyOtp = async (req, res) => {
  try {
    const { phone, code, role, storeData, store_id } = req.body;
    // storeData → بيانات المحل إذا هو OWNER
    // store_id → إذا هو CUSTOMER لازم يحدد المحل

    if (!phone || !code || !role)
      return res.status(400).json({ error: "phone, code and role required" });

    console.log("Verifying OTP for:", phone, "Code:", code, "Role:", role);

    // البحث عن OTP صالح وغير مستخدم
    const otp = await prisma.otp_codes.findFirst({
      where: { phone, code, used: false },
    });
    if (!otp) return res.status(400).json({ error: "Invalid or expired OTP" });
    if (otp.expires_at < new Date())
      return res.status(400).json({ error: "OTP expired" });

    // تحديث حالة OTP
    await prisma.otp_codes.update({
      where: { id: otp.id },
      data: { used: true },
    });
    console.log("OTP marked as used");

    // البحث عن المستخدم
    let user = await prisma.users.findFirst({ where: { phone } });

    if (!user) {
      if (!["OWNER", "CUSTOMER"].includes(role.toUpperCase()))
        return res.status(400).json({ error: "Invalid role" });

      let dataToCreate = { phone, role: role.toUpperCase() };

      if (role.toUpperCase() === "OWNER") {
        if (!storeData)
          return res
            .status(400)
            .json({ error: "storeData required for OWNER" });

        dataToCreate.store = { create: storeData };
      } else if (role.toUpperCase() === "CUSTOMER") {
        if (!store_id)
          return res
            .status(400)
            .json({ error: "store_id required for CUSTOMER" });

        dataToCreate.store_id = store_id;
      }

      user = await prisma.users.create({ data: dataToCreate });
      console.log("New user created:", user.id, "Role:", user.role);
    } else {
      console.log("User exists:", user.id, "Role:", user.role);
    }

    // توليد JWT
    const token = jwt.sign(
      { id: user.id.toString(), phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );
    console.log("JWT generated for user:", user.id);

    res.json({
      message: "OTP verified successfully",
      token,
      user: {
        ...user,
        id: user.id.toString(),
      },
    });
  } catch (err) {
    console.error("VERIFY OTP ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Error verifying OTP" });
  }
};

/**
 * تسجيل الخروج (رمزي)
 */
export const logout = async (req, res) => {
  res.json({ message: "Logged out successfully" });
};
