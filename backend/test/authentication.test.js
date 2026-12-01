const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const authenticateToken = require("../src/middleware/authenticate-token");

process.env.JWT_SECRET = "test-only-secret";

function authenticate(headers) {
  const req = { headers };
  return new Promise((resolve) => {
    authenticateToken(req, {}, (error) => resolve({ error, req }));
  });
}

test("rejects requests without a bearer token", async () => {
  const { error } = await authenticate({});

  assert.equal(error.status, 401);
  assert.equal(error.code, "AUTHENTICATION_REQUIRED");
});

test("rejects invalid bearer tokens", async () => {
  const { error } = await authenticate({ authorization: "Bearer invalid" });

  assert.equal(error.status, 401);
  assert.equal(error.code, "INVALID_TOKEN");
});

test("accepts a valid bearer token and attaches its subject", async () => {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: "HS256",
    subject: "user-123",
    expiresIn: "1m",
  });
  const { error, req } = await authenticate({
    authorization: `Bearer ${token}`,
  });

  assert.equal(error, undefined);
  assert.deepEqual(req.user, { id: "user-123" });
});
