# Lynk — Architecture Decisions & Justification

This document explains the **2 architectural additions** made to **Lynk** beyond the core real-time messaging, dynamic rooms, keyword search, read receipts, and offline queuing features, along with why each decision was chosen for production readiness.

---

## Addition 1: Stateless JWT Authentication Across REST & WebSocket Handshakes

### What was built
- **Password hashing** with `bcryptjs` (`POST /api/auth/register`, `POST /api/auth/login`).
- **24-hour signed JWTs** (`jsonwebtoken`) issued on login/registration.
- **Dual-layer verification**:
  - Express middleware ([server/src/middleware/auth.js](server/src/middleware/auth.js)) validates `Authorization: Bearer <token>` on all `/api/rooms` and `/api/rooms/:roomId/messages` routes.
  - Socket.io handshake middleware ([server/src/middleware/socketAuth.js](server/src/middleware/socketAuth.js)) validates `socket.handshake.auth.token` before upgrading to a WebSocket connection.
- **Frontend token lifecycle** ([client/src/context/AuthContext.jsx](client/src/context/AuthContext.jsx), [client/src/context/SocketContext.jsx](client/src/context/SocketContext.jsx)) persists the token, injects it into API & Socket.io requests, and logs the user out cleanly on auth errors.

### Why this architecture decision?
1. **Horizontal Scalability without Sticky Session Stores**: Traditional cookie/session auth requires a shared session store (e.g., Redis) as soon as you run multiple Node.js instances behind a load balancer. JWTs are self-contained and cryptographically verified in-memory, so any backend instance can authenticate both REST and WebSocket requests independently.
2. **Single Auth Contract Across Two Protocols**: Real-time chat apps have a split surface—REST for initial room/history hydration and WebSockets for live events. Authenticating at the Socket.io handshake (`io.use`) prevents unauthenticated clients from ever holding open a persistent socket or joining rooms, eliminating per-message auth overhead while keeping the security boundary airtight.
3. **Zero External Infrastructure Dependency**: Works out-of-the-box in any container or cloud environment without provisioning Redis/Postgres just for session state, while remaining straightforward to pair with a Redis adapter later if multi-node Socket.io pub/sub is needed.

---

## Addition 2: Sliding-Window Per-User Rate Limiting & Message Throttling

### What was built
- **Sliding-window counter** ([server/src/middleware/rateLimiter.js](server/src/middleware/rateLimiter.js)) tracking per-user message timestamps within a configurable window (default: **30 messages per 60,000 ms** via `RATE_LIMIT_MAX_MESSAGES` and `RATE_LIMIT_WINDOW_MS`).
- **WebSocket enforcement** ([server/src/socket/handlers/messageHandler.js](server/src/socket/handlers/messageHandler.js)) checks `checkRate(socket.user.id)` on every `send_message` event and returns `{ success: false, message, retryAfterMs }` via acknowledgment callback when throttled.
- **User-facing feedback** ([client/src/pages/Chat.jsx](client/src/pages/Chat.jsx), [client/src/components/Toast.jsx](client/src/components/Toast.jsx)) surfaces a non-intrusive toast notification telling the user how many seconds to wait before sending again.

### Why this architecture decision?
1. **WebSockets Bypass Standard HTTP Rate Limiters**: Express HTTP rate limiters (`express-rate-limit`) only inspect HTTP requests. Once a WebSocket connection is upgraded, a malicious or buggy client could flood thousands of `send_message` frames per second over a single TCP connection, starving the Node.js event loop and broadcasting spam to every room member.
2. **Sliding Window > Fixed Window**: A fixed-window counter allows a burst of `2×` the limit right across a minute boundary (e.g., 30 messages at `00:59` and 30 at `01:00`). A sliding window prunes timestamps older than `now - windowMs`, enforcing a true rolling rate cap and computing an exact `retryAfterMs` for the UI.
3. **Fair Multi-User Isolation**: Keying the limiter by authenticated `userId` (from the verified JWT) rather than IP address ensures users behind a shared corporate/university NAT aren't unfairly throttled by another user's activity, while preventing a single user from bypassing limits by opening multiple browser tabs.
