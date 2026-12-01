# Rablo Products

A small products API and browser client built with Express, MongoDB/Mongoose, JWT, and Vite.

## Status

The application is implemented locally. It is **not deployed yet**; there are no live frontend or API URLs to share. Deployment requires hosting accounts and production configuration.

- Frontend URL: not deployed
- API URL: not deployed

## Requirements

- Node.js 20.19 or newer
- npm
- MongoDB (local or hosted)

## Run locally

### Backend

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Set the values in `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `5000` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long, random secret used to sign access tokens |
| `FRONTEND_ORIGIN` | Exact browser origin allowed by CORS, e.g. `http://localhost:5173` |

Start the API:

```powershell
npm run dev
```

The API connects to MongoDB before listening. Startup stops with an explicit error if the database URI or JWT secret is missing, or the database connection fails.

### Frontend

In another terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

The frontend reads `VITE_API_BASE_URL` from `frontend/.env`; locally it defaults to `http://localhost:5000/api`.

Build and preview the static frontend:

```powershell
npm run build
npm run preview
```

## API

All responses use JSON. Success:

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": []
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [{ "field": "price", "message": "price must be a finite number greater than or equal to 0" }]
  }
}
```

### Public routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Basic API readiness response |
| `POST` | `/api/auth/signup` | Create an account with an email and password (minimum 8 characters) |
| `POST` | `/api/auth/login` | Verify credentials and receive a JWT |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/featured` | List featured products |
| `GET` | `/api/products/price-less-than?value=100` | Filter by a non-negative price threshold |
| `GET` | `/api/products/rating-higher-than?value=3` | Filter by a rating threshold from 0 to 5 |

### Protected routes

Send `Authorization: Bearer <token>` with each request.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/products` | Add a product |
| `PATCH` | `/api/products/:productId` | Update supplied product fields |
| `DELETE` | `/api/products/:productId` | Delete a product |

Login tokens are signed using HS256 and expire after one hour. Passwords are hashed with bcrypt before storage. Missing or invalid/expired tokens receive `401`.

## Product validation

- `productId`, `name`, and `company` are required non-empty strings; the product ID is unique.
- `price` is a JSON number greater than or equal to zero.
- `featured` must be a JSON boolean.
- `rating` is optional; when supplied it must be a JSON number from 0 to 5.
- `createdAt` is required and must be a valid ISO date or date-time string.
- Product writes validate input on the server. The browser also uses required fields and numeric/date input constraints; server-side validation remains authoritative.

Typical status codes include `201` for creation, `200` for successful reads/updates/deletes, `400` for invalid input, `401` for authentication failures, `404` for missing routes/products, `409` for duplicate unique values, and `500` for unexpected server errors.

## Deployment

Deployment has not been performed from this workspace. The following configuration is needed on the chosen providers; check current free-tier availability and limits before choosing a service.

### API hosting

1. Deploy the `backend` directory as a Node service.
2. Install with `npm ci` and start with `npm start`.
3. Configure `MONGODB_URI` and a long random `JWT_SECRET` as provider environment variables; never commit production secrets.
4. Set `FRONTEND_ORIGIN` to the exact deployed frontend origin.
5. Confirm `https://<api-host>/api/health` returns a success response.

### Frontend hosting

1. Deploy the `frontend` directory as a Vite static site.
2. Build with `npm run build`; publish the `dist` directory.
3. Set `VITE_API_BASE_URL` to `https://<api-host>/api` in the hosting provider's build environment.
4. Redeploy after setting the production API URL.
5. Test signup, login, public product retrieval/filtering, and protected create/update/delete operations on the hosted site.

For hosted MongoDB, use a dedicated database user and configure network access according to the provider's guidance. Free-tier sleep, quotas, database limits, or cold starts may affect availability and should be noted in the submission after selecting providers.

## Verification

From `backend`, run `npm test`. From `frontend`, run `npm run build`. The backend tests cover request/model validation, JWT middleware, and representative HTTP error responses. Full database-backed CRUD and live deployment checks require a configured MongoDB instance and hosting credentials.
