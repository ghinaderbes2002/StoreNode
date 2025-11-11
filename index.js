import express from "express";
import dotenv from "dotenv";
import authRoutes from "./routes/auth/auth.js";
import storeRoutes from "./routes/owner/stores.js";
import categoryRoutes from "./routes/owner/categoryRoutes.js";
import productRoutes from "./routes/owner/productRoutes.js";
import customersRoutes from "./routes/owner/customerRoutes.js";
import ordersRoutes from "./routes/owner/ordersRoutes.js";
import paymentsRoutes from "./routes/owner/paymentsRoutes.js";
import promotionsRoutes from "./routes/owner/promotionsRoutes.js";
import adsRoutes from "./routes/owner/adsRoutes.js";
import reportsRoutes from "./routes/owner/reportsRoute.js";
import usersRoutes from "./routes/owner/usersRoutes.js";

dotenv.config();
const app = express();

app.use(express.json());

// 🧩 Middleware عام لتجنب مشكلة BigInt serialization
app.use((req, res, next) => {
  const oldJson = res.json;
  res.json = function (data) {
    const sanitized = JSON.parse(
      JSON.stringify(data, (_, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
    );
    return oldJson.call(this, sanitized);
  };
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/category", categoryRoutes);
app.use("/api/stores", productRoutes);
app.use("/api/stores", customersRoutes);
app.use("/api/stores", ordersRoutes);
app.use("/api/stores", paymentsRoutes);
app.use("/api/stores", promotionsRoutes);
app.use("/api/stores", adsRoutes);
app.use("/api/stores", reportsRoutes);
app.use("/api/stores", usersRoutes);

app.listen(3000, () => console.log("🚀 Server running on 3000"));
