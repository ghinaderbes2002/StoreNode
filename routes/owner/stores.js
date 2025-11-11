import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import {
  createStore,
  getStore,
  updateStore,
  listStores,
  uploadLogo,
} from "../../controllers/owner/storesController.js";

import { verifyAccessToken, checkRole } from "../../middlewares/auth.js";


const router = express.Router();

// إعداد multer لتخزين الشعار
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = "./uploads/logos";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// Routes
router.post("/", verifyAccessToken, checkRole("owner"), createStore);
router.get("/",verifyAccessToken, checkRole("owner"), listStores);
router.get("/:storeId", verifyAccessToken, checkRole("owner"), getStore);
router.patch("/:storeId", verifyAccessToken, checkRole("owner"), updateStore);
router.post(
  "/:storeId/brand/logo",
  verifyAccessToken,
  checkRole("owner"),
  upload.single("logo"),
  uploadLogo
);

export default router;
