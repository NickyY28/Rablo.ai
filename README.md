# Rablo Products

## Setup

Requirements: Node.js 20.19+ and MongoDB.

Backend:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run dev
```

Frontend, in a second terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `5000` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWTs |
| `FRONTEND_ORIGIN` | Allowed frontend origin for CORS |
| `VITE_API_BASE_URL` | Frontend API base URL; locally `http://localhost:5000/api` |

Keep secrets in environment settings; do not commit `.env` files.

## API endpoints

Public:
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/health`
- `GET /api/products`
- `GET /api/products/featured`
- `GET /api/products/price-less-than?value=100`
- `GET /api/products/rating-higher-than?value=3`

Protected (JWT required):
- `POST /api/products`
- `PATCH /api/products/:productId`
- `DELETE /api/products/:productId`

Send protected requests with `Authorization: Bearer <token>`. Login tokens expire after one hour. Passwords are stored as bcrypt hashes.

Responses use `{ "success": true, "message": "...", "data": ... }` for success and `{ "success": false, "message": "...", "error": { "code": "...", "details": [] } }` for errors.

Product validation: product ID, name, price, featured, created date, and company are required; rating is optional. Price must be non-negative, rating must be 0–5, and text fields cannot be blank. Product IDs are unique. Backend validation is authoritative.

## Deployment

- Frontend: [https://nicky-rablo.vercel.app/](https://nicky-rablo.vercel.app/)
- Backend: [https://rablo-ai.onrender.com/](https://rablo-ai.onrender.com/)

Set `VITE_API_BASE_URL=https://rablo-ai.onrender.com/api` on Vercel. Set `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_ORIGIN=https://nicky-rablo.vercel.app` on Render.

## Assumptions and limitations

- Product updates use partial `PATCH` requests.
- The frontend stores the JWT in session storage.
- Free hosting may have cold starts or availability limits.
- Run `npm test` in `backend` and `npm run build` in `frontend` to verify changes.
