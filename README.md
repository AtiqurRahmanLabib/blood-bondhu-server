# Blood-Bondhu Server

Express.js 5 + TypeScript modular backend API for the Blood-Bondhu blood donation platform.

## Live Frontend URL
https://blood-bondhu-client.vercel.app

## Stack
- Node.js LTS
- Express 5 (ESM)
- TypeScript
- MongoDB official Node.js driver
- Better Auth (official MongoDB adapter)
- Multer (in-memory avatar upload proxy to ImageBB)
- SSLCommerz payment gateway integration (server-side validation)
- Gemini AI API proxy (`gemini-3.5-flash-lite`)
- Zod, Pino (`pino`, `pino-http`), Helmet & CORS

## Environment Variables
Copy `.env.example` to `.env` and fill in:
- `MONGODB_URI` — MongoDB Atlas/local URI (required in production)
- `MONGODB_DB_NAME` — Database name (default: `blood-bondhu`)
- `BETTER_AUTH_SECRET` — Secret string (`>= 32` chars; required in production)
- `BETTER_AUTH_URL` — Backend auth base URL (e.g. `http://localhost:5000`)
- `FRONTEND_URL` — Frontend origin allowed in CORS & Better Auth `trustedOrigins` (production: `https://blood-bondhu-client.vercel.app`)
- `CORS_ORIGINS` — Optional comma-separated additional allowed origins (e.g. `https://blood-bondhu-client.vercel.app`)
- `IMAGEBB_API_KEY` — ImageBB API key for server-proxied avatar uploads (`POST /api/v1/uploads/avatar`)
- `SSLCOMMERZ_STORE_ID` — SSLCommerz store ID (sandbox or live)
- `SSLCOMMERZ_STORE_PASS` — SSLCommerz store password
- `SSLCOMMERZ_IS_LIVE` — `"false"` for sandbox, `"true"` for live
- `AI_API_KEY` — Gemini API key for chatbot proxy (`POST /api/v1/chatbot`)
- `AI_MODEL` — Gemini model name (default: `gemini-3.5-flash-lite`)

Generate a local 32+ byte secret with:
```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env` or real credentials.

## Scripts
- `npm run dev` — Start development server with `tsx watch`
- `npm run build` — Compile TypeScript to `dist/` and copy geocode JSON
- `npm run start` — Run compiled production server
- `npm run lint` — Run ESLint on `src/`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run bootstrap:admin` — One-time env-driven admin bootstrap script

## Authentication & API Endpoints
- **Better Auth (mounted before `express.json()`):** `/api/auth/*splat`
  - `POST /api/auth/sign-up/email` (server forces `role="donor"`, `status="active"`)
  - `POST /api/auth/sign-in/email`
  - `POST /api/auth/sign-out`
  - `GET /api/auth/get-session`
- **Health:** `GET /api/v1/health`
- **Users:** `GET/PATCH /api/v1/users/me`, Admin `GET /api/v1/users`, `PATCH /api/v1/users/:id/status`, `PATCH /api/v1/users/:id/role`
- **Donation Requests:** `GET /public`, `GET /mine`, `POST /`, `GET /`, `GET /:id`, `POST /:id/donate`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/status`
- **Donors & Geocode:** `GET /api/v1/donors/search`, `GET /api/v1/donors/locations`
- **Statistics:** `GET /api/v1/stats/overview` (admin & volunteer)
- **Funding (SSLCommerz):** `GET /api/v1/fundings`, `POST /api/v1/fundings/checkout`, `POST /api/v1/fundings/sslcommerz/{success,fail,cancel,ipn}`
- **Avatar Upload (ImageBB Proxy):** `POST /api/v1/uploads/avatar`
- **AI Chatbot:** `POST /api/v1/chatbot` (rate-limited, includes medical-advice disclaimer)
