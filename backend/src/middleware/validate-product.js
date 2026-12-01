const ApiError = require("../utils/api-error");

const PRODUCT_FIELDS = new Set([
  "productId",
  "name",
  "price",
  "featured",
  "rating",
  "createdAt",
  "company",
]);

const REQUIRED_FIELDS = [
  "productId",
  "name",
  "price",
  "featured",
  "createdAt",
  "company",
];

function isValidDateString(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/i.test(
      value,
    ) ||
    !Number.isFinite(Date.parse(value))
  ) {
    return false;
  }

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validateProductBody(body, { partial = false } = {}) {
  const details = [];

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return [{ field: "body", message: "Request body must be a JSON object" }];
  }

  for (const field of Object.keys(body)) {
    if (!PRODUCT_FIELDS.has(field)) {
      details.push({ field, message: "Field is not allowed" });
    }
  }

  const suppliedFields = Object.keys(body).filter((field) =>
    PRODUCT_FIELDS.has(field),
  );
  const fieldsToValidate = partial
    ? suppliedFields
    : [...new Set([...REQUIRED_FIELDS, ...suppliedFields])];

  if (partial && fieldsToValidate.length === 0) {
    details.push({
      field: "body",
      message: "Provide at least one product field to update",
    });
  }

  for (const field of fieldsToValidate) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      if (!partial && REQUIRED_FIELDS.includes(field)) {
        details.push({ field, message: `${field} is required` });
      }
      continue;
    }

    const value = body[field];

    if (["productId", "name", "company"].includes(field)) {
      if (typeof value !== "string" || value.trim().length === 0) {
        details.push({
          field,
          message: `${field} must be a non-empty string`,
        });
      } else {
        body[field] = value.trim();
      }
    } else if (field === "price") {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        details.push({
          field,
          message: "price must be a finite number greater than or equal to 0",
        });
      }
    } else if (field === "featured") {
      if (typeof value !== "boolean") {
        details.push({ field, message: "featured must be true or false" });
      }
    } else if (field === "rating") {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 5
      ) {
        details.push({ field, message: "rating must be a number from 0 to 5" });
      }
    } else if (field === "createdAt") {
      if (!isValidDateString(value)) {
        details.push({ field, message: "createdAt must be a valid date string" });
      }
    }
  }

  return details;
}

function validateProduct({ partial = false } = {}) {
  return function productValidationMiddleware(req, res, next) {
    const details = validateProductBody(req.body, { partial });

    if (details.length > 0) {
      return next(
        new ApiError(400, "VALIDATION_ERROR", "Validation failed", details),
      );
    }

    return next();
  };
}

module.exports = { validateProduct, validateProductBody };
