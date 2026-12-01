import "./style.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");
const TOKEN_KEY = "rablo-auth-token";

const authSection = document.querySelector("#auth-section");
const authForm = document.querySelector("#auth-form");
const authHeading = document.querySelector("#auth-heading");
const authSubmit = document.querySelector("#auth-submit");
const authEmail = document.querySelector("#auth-email");
const authPassword = document.querySelector("#auth-password");
const addProductSection = document.querySelector("#add-product-section");
const productForm = document.querySelector("#product-form");
const productList = document.querySelector("#product-list");
const filterForm = document.querySelector("#filter-form");
const filterType = document.querySelector("#filter-type");
const filterValue = document.querySelector("#filter-value");
const notice = document.querySelector("#notice");
const sessionLabel = document.querySelector("#session-label");
const logoutButton = document.querySelector("#logout-button");

let authMode = "login";

function token() {
  return sessionStorage.getItem(TOKEN_KEY);
}

function showNotice(message, type = "success") {
  notice.textContent = message;
  notice.className = `notice notice-${type}`;
  notice.hidden = false;
}

function errorMessage(payload) {
  const details = payload?.error?.details;
  if (Array.isArray(details) && details.length > 0) {
    return `${payload.message}: ${details
      .map((detail) => `${detail.field}: ${detail.message}`)
      .join("; ")}`;
  }
  return payload?.message || "The request could not be completed.";
}

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token()) {
    headers.set("Authorization", `Bearer ${token()}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Could not reach the API. Check that the server is running and the API URL is correct.",
    );
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    if (response.status === 401 && token()) {
      clearSession();
    }
    throw new Error(errorMessage(payload));
  }
  return payload;
}

function updateSessionView() {
  const signedIn = Boolean(token());
  authSection.hidden = signedIn;
  addProductSection.hidden = !signedIn;
  logoutButton.hidden = !signedIn;
  sessionLabel.textContent = signedIn ? "Signed in" : "Public access";
}

function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  updateSessionView();
}

function setAuthMode(mode) {
  authMode = mode;
  authHeading.textContent = mode === "login" ? "Welcome back" : "Create account";
  authSubmit.textContent = mode === "login" ? "Log in" : "Create account";
  authPassword.autocomplete =
    mode === "login" ? "current-password" : "new-password";
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authMode === mode);
  });
}

function formatPrice(value) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function addText(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderProducts(products) {
  productList.replaceChildren();

  if (!Array.isArray(products) || products.length === 0) {
    addText(productList, "p", "empty-state", "No products found.");
    return;
  }

  for (const product of products) {
    const card = document.createElement("article");
    card.className = "product-card";
    addText(card, "p", "product-company", product.company);
    addText(card, "h3", "product-name", product.name);
    addText(card, "p", "product-price", formatPrice(product.price));

    const meta = document.createElement("div");
    meta.className = "product-meta";
    addText(meta, "span", "", `ID: ${product.productId}`);
    addText(meta, "span", "", `Rating: ${product.rating ?? "—"}`);
    addText(
      meta,
      "span",
      product.featured ? "tag tag-featured" : "tag",
      product.featured ? "Featured" : "Standard",
    );
    card.append(meta);

    const created = new Date(product.createdAt);
    addText(
      card,
      "p",
      "product-date",
      `Added ${Number.isNaN(created.getTime()) ? "date unavailable" : created.toLocaleDateString()}`,
    );

    if (token()) {
      const actions = document.createElement("div");
      actions.className = "product-actions";
      const updateForm = document.createElement("form");
      updateForm.dataset.action = "update";
      updateForm.dataset.productId = product.productId;
      updateForm.className = "inline-update";
      const priceInput = document.createElement("input");
      priceInput.type = "number";
      priceInput.name = "price";
      priceInput.min = "0";
      priceInput.step = "any";
      priceInput.value = String(product.price);
      priceInput.setAttribute("aria-label", `New price for ${product.name}`);
      const updateButton = document.createElement("button");
      updateButton.className = "button button-outline button-small";
      updateButton.textContent = "Update price";
      updateForm.append(priceInput, updateButton);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "button button-danger button-small";
      deleteButton.dataset.action = "delete";
      deleteButton.dataset.productId = product.productId;
      deleteButton.textContent = "Delete";
      actions.append(updateForm, deleteButton);
      card.append(actions);
    }

    productList.append(card);
  }
}

async function loadProducts() {
  productList.replaceChildren();
  addText(productList, "p", "empty-state", "Loading products…");
  const selectedFilter = filterType.value;
  let path = "/products";

  if (selectedFilter === "featured") {
    path += "/featured";
  } else if (
    selectedFilter === "price-less-than" ||
    selectedFilter === "rating-higher-than"
  ) {
    const value = Number(filterValue.value);
    if (filterValue.value === "" || !Number.isFinite(value) || value < 0) {
      showNotice("Enter a non-negative number for this filter.", "error");
      return;
    }
    if (selectedFilter === "rating-higher-than" && value > 5) {
      showNotice("Rating filter must be between 0 and 5.", "error");
      return;
    }
    path += `/${selectedFilter}?value=${encodeURIComponent(value)}`;
  }

  try {
    const result = await apiRequest(path);
    renderProducts(result.data);
  } catch (error) {
    productList.replaceChildren();
    addText(productList, "p", "empty-state", error.message);
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!authForm.reportValidity()) return;

  try {
    const result = await apiRequest(`/auth/${authMode}`, {
      method: "POST",
      body: JSON.stringify({
        email: authEmail.value.trim(),
        password: authPassword.value,
      }),
    });

    if (authMode === "signup") {
      showNotice("Account created. Log in to manage products.");
      authPassword.value = "";
      setAuthMode("login");
      return;
    }

    sessionStorage.setItem(TOKEN_KEY, result.data.token);
    authPassword.value = "";
    updateSessionView();
    showNotice("You are now signed in.");
    await loadProducts();
  } catch (error) {
    showNotice(error.message, "error");
  }
});

document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => setAuthMode(button.dataset.authMode));
});

logoutButton.addEventListener("click", () => {
  clearSession();
  showNotice("You have been logged out.");
  loadProducts();
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!productForm.reportValidity()) return;

  const formData = new FormData(productForm);
  const product = {
    productId: formData.get("productId").trim(),
    name: formData.get("name").trim(),
    price: Number(formData.get("price")),
    featured: formData.get("featured") === "true",
    createdAt: formData.get("createdAt"),
    company: formData.get("company").trim(),
  };
  const rating = formData.get("rating");
  if (rating !== "") product.rating = Number(rating);

  try {
    const result = await apiRequest("/products", {
      method: "POST",
      body: JSON.stringify(product),
    });
    productForm.reset();
    showNotice(result.message);
    await loadProducts();
  } catch (error) {
    showNotice(error.message, "error");
  }
});

filterType.addEventListener("change", () => {
  filterValue.hidden = ![
    "price-less-than",
    "rating-higher-than",
  ].includes(filterType.value);
  filterValue.required = !filterValue.hidden;
  filterValue.max =
    filterType.value === "rating-higher-than" ? "5" : "";
  filterValue.placeholder =
    filterType.value === "rating-higher-than" ? "0–5" : "Value";
});

filterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadProducts();
});

productList.addEventListener("submit", async (event) => {
  const form = event.target.closest('form[data-action="update"]');
  if (!form) return;
  event.preventDefault();
  if (!form.reportValidity()) return;

  const price = Number(new FormData(form).get("price"));
  try {
    const result = await apiRequest(
      `/products/${encodeURIComponent(form.dataset.productId)}`,
      { method: "PATCH", body: JSON.stringify({ price }) },
    );
    showNotice(result.message);
    await loadProducts();
  } catch (error) {
    showNotice(error.message, "error");
  }
});

productList.addEventListener("click", async (event) => {
  const button = event.target.closest('button[data-action="delete"]');
  if (!button) return;
  if (!window.confirm("Delete this product?")) return;

  try {
    const result = await apiRequest(
      `/products/${encodeURIComponent(button.dataset.productId)}`,
      { method: "DELETE" },
    );
    showNotice(result.message);
    await loadProducts();
  } catch (error) {
    showNotice(error.message, "error");
  }
});

updateSessionView();
loadProducts();
