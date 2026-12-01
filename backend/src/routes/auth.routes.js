const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const ApiError = require("../utils/api-error");
const { sendSuccess } = require("../utils/api-response");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials(body) {
  const details = [];

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return [{ field: "body", message: "Request body must be a JSON object" }];
  }

  for (const field of Object.keys(body)) {
    if (field !== "email" && field !== "password") {
      details.push({ field, message: "Field is not allowed" });
    }
  }

  if (
    typeof body.email !== "string" ||
    !emailPattern.test(body.email.trim())
  ) {
    details.push({ field: "email", message: "A valid email is required" });
  }

  if (typeof body.password !== "string" || body.password.length < 8) {
    details.push({
      field: "password",
      message: "Password must be at least 8 characters",
    });
  }

  return details;
}

function issueToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: "1h",
  });
}

router.post("/signup", async (req, res, next) => {
  const details = validateCredentials(req.body);
  if (details.length > 0) {
    return next(
      new ApiError(400, "VALIDATION_ERROR", "Validation failed", details),
    );
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({ email, passwordHash });

    return sendSuccess(res, 201, "Account created successfully", {
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const details = validateCredentials(req.body);
  if (details.length > 0) {
    return next(
      new ApiError(400, "VALIDATION_ERROR", "Validation failed", details),
    );
  }

  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return next(
        new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect"),
      );
    }

    return sendSuccess(res, 200, "Login successful", {
      token: issueToken(user.id),
      tokenType: "Bearer",
      expiresIn: "1h",
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
