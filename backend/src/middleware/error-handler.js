const mongoose = require("mongoose");
const ApiError = require("../utils/api-error");

function notFound(req, res, next) {
  next(new ApiError(404, "NOT_FOUND", "Route not found"));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      error: {
        code: error.code,
        details: error.details,
      },
    });
  }

  if (error && (error.type === "entity.parse.failed" || error.status === 400)) {
    return res.status(400).json({
      success: false,
      message: "Request body is invalid",
      error: {
        code: "INVALID_REQUEST",
        details: [],
      },
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((fieldError) => ({
      field: fieldError.path,
      message: fieldError.message,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      error: { code: "VALIDATION_ERROR", details },
    });
  }

  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      error: {
        code: "VALIDATION_ERROR",
        details: [{ field: error.path, message: error.message }],
      },
    });
  }

  if (error && error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || "resource";
    return res.status(409).json({
      success: false,
      message: `${field} already exists`,
      error: {
        code: "DUPLICATE_RESOURCE",
        details: [{ field, message: `${field} must be unique` }],
      },
    });
  }

  console.error("Unhandled API error:", error);
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred",
    error: {
      code: "INTERNAL_SERVER_ERROR",
      details: [],
    },
  });
}

module.exports = { errorHandler, notFound };
