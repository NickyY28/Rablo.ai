const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: [true, "Product ID is required"],
      unique: true,
      trim: true,
      minlength: [1, "Product ID must not be empty"],
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [1, "Name must not be empty"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price must be greater than or equal to 0"],
      validate: {
        validator: Number.isFinite,
        message: "Price must be a finite number",
      },
    },
    featured: {
      type: Boolean,
      required: [true, "Featured must be true or false"],
    },
    rating: {
      type: Number,
      min: [0, "Rating must be between 0 and 5"],
      max: [5, "Rating must be between 0 and 5"],
      validate: {
        validator(value) {
          return value === undefined || Number.isFinite(value);
        },
        message: "Rating must be a finite number",
      },
    },
    createdAt: {
      type: Date,
      required: [true, "Created At is required"],
      validate: {
        validator(value) {
          return value instanceof Date && Number.isFinite(value.getTime());
        },
        message: "Created At must be a valid date",
      },
    },
    company: {
      type: String,
      required: [true, "Company is required"],
      trim: true,
      minlength: [1, "Company must not be empty"],
    },
  },
  { versionKey: false },
);

module.exports = mongoose.model("Product", productSchema);
