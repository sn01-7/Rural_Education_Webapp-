
# Rural Education App Design

Rural Education App with:
- Frontend: React + Vite
- Backend: Express + TypeScript + MongoDB
- Media upload: Cloudinary (teacher video uploads)

## Local Development

1. Install dependencies:

```bash
npm install
cd backend && npm install
```

2. Configure environment files:
- Copy `.env.example` to `.env` in project root
- Copy `backend/.env.example` to `backend/.env`

3. Start frontend and backend:

```bash
npm run dev
cd backend && npm run dev
```

This is the hot-reload developer mode and uses separate servers (frontend + API).

## Single-Server Local Mode (One Process)

Run this from project root:

```bash
npm run local:single
```

This builds frontend and backend, then starts one backend server that serves both:
- UI from `/`
- API from `/api/*`

Default URL:
- `http://localhost:5000`

In local development, Vite proxies `/api/*` requests to `http://localhost:5000`.

## Production Deployment Checklist

### Frontend
- App defaults to relative `/api` when `VITE_API_URL` is not set.
- If frontend and backend are on different domains, set `VITE_API_URL` to your backend API URL including `/api`.
  - Example: `https://api.yourdomain.com/api`

### Backend
- Set strong non-placeholder JWT secrets:
  - `JWT_ACCESS_SECRET`
  - `JWT_REFRESH_SECRET`
- Set database connection:
  - `MONGODB_URI`
- Set frontend origins for CORS:
  - `FRONTEND_URLS` as comma-separated URLs
  - Example: `https://yourdomain.com,https://www.yourdomain.com`
- Set Cloudinary variables for teacher video uploads:
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`

If Cloudinary variables are missing, upload endpoints now return a clear setup error instead of failing silently.

## Build Commands

Frontend build:

```bash
npm run build
```

Backend build:

```bash
cd backend && npm run build
```

Backend start (production):

```bash
cd backend && npm run start
```
  