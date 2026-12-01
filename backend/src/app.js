const cors = require("cors");
const express = require("express");
const { errorHandler, notFound } = require("./middleware/error-handler");
const authRoutes = require("./routes/auth.routes");
const productRoutes = require("./routes/product.routes");
const { sendSuccess } = require("./utils/api-response");

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  }),
);
app.use(express.json());
app.get("/api/health", (req, res) =>
  sendSuccess(res, 200, "API is running", { status: "ok" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
