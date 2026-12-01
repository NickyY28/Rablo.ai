const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");

test("health endpoint returns a standard success response", async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/health`,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body, {
    success: true,
    message: "API is running",
    data: { status: "ok" },
  });
});

test("unknown routes return the standard 404 response", async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/missing`,
  );
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.deepEqual(body, {
    success: false,
    message: "Route not found",
    error: { code: "NOT_FOUND", details: [] },
  });
});

test("malformed JSON returns a clear client error", async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/products`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    },
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.error.code, "INVALID_REQUEST");
});

test("protected product creation rejects a missing token before database access", async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/products`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    },
  );
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.code, "AUTHENTICATION_REQUIRED");
});

test("product filters reject invalid thresholds before database access", async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/products/rating-higher-than?value=6`,
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, "VALIDATION_ERROR");
});
