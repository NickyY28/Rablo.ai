const express = require("express");
const Product = require("../models/product.model");
const authenticateToken = require("../middleware/authenticate-token");
const { validateProduct } = require("../middleware/validate-product");
const ApiError = require("../utils/api-error");
const { sendSuccess } = require("../utils/api-response");

const router = express.Router();

function readNonNegativeQueryNumber(req, name, { max } = {}) {
  const rawValue = req.query.value;
  const value = Number(rawValue);

  if (
    typeof rawValue !== "string" ||
    rawValue.trim() === "" ||
    !Number.isFinite(value) ||
    value < 0 ||
    (max !== undefined && value > max)
  ) {
    throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", [
      {
        field: name,
        message:
          max === undefined
            ? `${name} must be a non-negative number`
            : `${name} must be a number from 0 to ${max}`,
      },
    ]);
  }

  return value;
}

router.get("/", async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  return sendSuccess(res, 200, "Products retrieved successfully", products);
});

router.get("/featured", async (req, res) => {
  const products = await Product.find({ featured: true }).sort({
    createdAt: -1,
  });
  return sendSuccess(
    res,
    200,
    "Featured products retrieved successfully",
    products,
  );
});

router.get("/price-less-than", async (req, res) => {
  const value = readNonNegativeQueryNumber(req, "price");
  const products = await Product.find({ price: { $lt: value } }).sort({
    price: 1,
  });
  return sendSuccess(
    res,
    200,
    "Products retrieved successfully",
    products,
  );
});

router.get("/rating-higher-than", async (req, res) => {
  const value = readNonNegativeQueryNumber(req, "rating", { max: 5 });
  const products = await Product.find({
    rating: { $exists: true, $gt: value },
  }).sort({ rating: -1 });
  return sendSuccess(
    res,
    200,
    "Products retrieved successfully",
    products,
  );
});

router.post("/", authenticateToken, validateProduct(), async (req, res) => {
  const product = await Product.create(req.body);
  return sendSuccess(res, 201, "Product created successfully", product);
});

router.patch(
  "/:productId",
  authenticateToken,
  validateProduct({ partial: true }),
  async (req, res, next) => {
    const product = await Product.findOneAndUpdate(
      { productId: req.params.productId },
      { $set: req.body },
      { new: true, runValidators: true },
    );

    if (!product) {
      return next(new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found"));
    }

    return sendSuccess(res, 200, "Product updated successfully", product);
  },
);

router.delete("/:productId", authenticateToken, async (req, res, next) => {
  const product = await Product.findOneAndDelete({
    productId: req.params.productId,
  });

  if (!product) {
    return next(new ApiError(404, "PRODUCT_NOT_FOUND", "Product not found"));
  }

  return sendSuccess(res, 200, "Product deleted successfully", {
    productId: product.productId,
  });
});

module.exports = router;
