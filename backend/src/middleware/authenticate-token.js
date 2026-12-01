const jwt = require("jsonwebtoken");
const ApiError = require("../utils/api-error");

function authenticateToken(req, res, next) {
  const authorization = req.headers.authorization;
  const match =
    typeof authorization === "string" &&
    authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(
      new ApiError(
        401,
        "AUTHENTICATION_REQUIRED",
        "A bearer token is required",
      ),
    );
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      throw new Error("Token subject is missing");
    }

    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(new ApiError(401, "INVALID_TOKEN", "Token is invalid or expired"));
  }
}

module.exports = authenticateToken;
