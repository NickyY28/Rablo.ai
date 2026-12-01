const test = require("node:test");
const assert = require("node:assert/strict");
const { validateProductBody } = require("../src/middleware/validate-product");
const Product = require("../src/models/product.model");

test("accepts valid product data and trims text fields", () => {
  const body = {
    productId: " p-1 ",
    name: " Lamp ",
    price: 0,
    featured: false,
    rating: 5,
    createdAt: "2025-01-01T00:00:00.000Z",
    company: " Acme ",
  };

  assert.deepEqual(validateProductBody(body), []);
  assert.equal(body.productId, "p-1");
  assert.equal(body.name, "Lamp");
  assert.equal(body.company, "Acme");
});

test("rejects whitespace-only strings, numeric strings, and out-of-range ratings", () => {
  const details = validateProductBody({
    productId: "p-1",
    name: "  ",
    price: "12",
    featured: true,
    rating: 5.1,
    createdAt: "2025-01-01",
    company: "Acme",
  });

  assert.deepEqual(
    details.map(({ field }) => field),
    ["name", "price", "rating"],
  );
});

test("rejects calendar dates that JavaScript would otherwise normalize", () => {
  const details = validateProductBody({
    productId: "p-1",
    name: "Lamp",
    price: 12,
    featured: false,
    createdAt: "2025-02-31",
    company: "Acme",
  });

  assert.ok(details.some(({ field }) => field === "createdAt"));
});

test("allows partial updates but requires a valid supplied value", () => {
  assert.deepEqual(validateProductBody({ price: 0 }, { partial: true }), []);
  assert.equal(
    validateProductBody({ rating: 6 }, { partial: true })[0].field,
    "rating",
  );
  assert.equal(validateProductBody({}, { partial: true })[0].field, "body");
});

test("product schema rejects blank text and out-of-range ratings", async () => {
  const product = new Product({
    productId: " ",
    name: " ",
    price: 0,
    featured: false,
    rating: 5.1,
    createdAt: "2025-01-01",
    company: " ",
  });

  await assert.rejects(product.validate(), (error) => {
    assert.deepEqual(
      Object.keys(error.errors).sort(),
      ["company", "name", "productId", "rating"],
    );
    return true;
  });
});

test("product schema accepts optional rating when omitted", async () => {
  const product = new Product({
    productId: "p-1",
    name: "Lamp",
    price: 0,
    featured: false,
    createdAt: "2025-01-01",
    company: "Acme",
  });

  await assert.doesNotReject(product.validate());
});
