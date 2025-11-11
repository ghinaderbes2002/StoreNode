import express from "express";
import {
  sendOtp,
  verifyOtp,
  logout,
} from "../../controllers/auth/authController.js";

const router = express.Router();

router.post("/otp/send", sendOtp);
router.post("/otp/verify", verifyOtp);
router.post("/logout", logout);

export default router;
