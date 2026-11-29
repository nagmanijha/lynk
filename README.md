# Lynk — Real-Time Chat App

A full-stack, deployment-ready real-time messaging platform built with **React (Vite)**, **Node.js**, **Express**, and **Socket.io**.

## Features

- **Real-Time Bidirectional Messaging**: Instant message delivery via Socket.io WebSockets with typing indicators (`typing_start` / `typing_stop`).
- **Dynamic Group Rooms**: Create, join, and leave chat rooms on the fly.
- **In-Chat Keyword Search**: Filter and highlight messages inside any room.
- **Read Receipts**: Single tick (sent), double tick (delivered), and highlighted double tick (read) tracked per user.
- **Offline Message Queuing**: Messages sent to disconnected room members are queued and flushed automatically on reconnect (`offline_messages`), with an offline/reconnecting banner in the UI.
- **JWT Authentication** *(Architecture Addition 1)*: Stateless `bcryptjs` + `jsonwebtoken` auth securing both Express REST endpoints and Socket.io handshakes.
- **Sliding-Window Rate Limiting** *(Architecture Addition 2)*: Per-user message throttling (`30 msgs / 60s` default) with `retryAfterMs` toast feedback.
- **Live User Presence**: Online/offline status indicators in the sidebar with multi-tab support.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full architectural justification.

---

## Quick Start (Docker — Recommended for Deployment)

```bash
docker compose up --build -d
```

- **Frontend (Nginx + SPA + Reverse Proxy)**: `http://localhost:3000`
- **Backend Health Check**: `http://localhost:5000/api/health`

Nginx automatically serves the static React build and proxies `/api/*` and `/socket.io/*` (with WebSocket upgrade headers) to the Node.js backend.

---

## Deploy on Render (Backend) + Vercel (Frontend)

### 1. Deploy Backend on Render
1. Push this repo to GitHub.
2. In Render, click **New + -> Blueprint** (or **New Web Service**) and select your repo.
   - `render.yaml` is already configured with `rootDir: server`, `healthCheckPath: /api/health`, and auto-generated `JWT_SECRET`.
3. Note your Render URL (e.g., `https://lynk-server.onrender.com`).

### 2. Deploy Frontend on Vercel
1. In Vercel, click **Add New -> Project** and import your GitHub repo.
2. Set **Root Directory** to `client` (Framework Preset: **Vite**).
3. Add Environment Variables:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://<your-render-service>.onrender.com`
4. Deploy! (`client/vercel.json` handles SPA routing automatically.)

### 3. Lock Down CORS on Render
Once Vercel gives you your live URL (e.g., `https://lynk-chat.vercel.app`), set `CORS_ORIGIN` in Render's Environment Variables to that exact URL.

---

## Local Development

### 1. Start the Backend
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
Runs on `http://localhost:5000`.

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Runs on `http://localhost:5173` (Vite proxies `/api` and `/socket.io` to `localhost:5000`).

---

## Testing & Linting

```bash
# Backend Jest suite + ESLint
cd server
npm test
npm run lint

# Frontend ESLint + Production Build
cd client
npm run lint
npm run build
```

CI runs automatically on push/PR via `.github/workflows/ci.yml` (Server Lint & Jest, Client Lint & Build, and Docker image verification).
