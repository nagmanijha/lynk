const http = require('http');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const initSocket = require('./socket');
const { successResponse } = require('./utils/helpers');

// ---- Routes ----
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const messageRoutes = require('./routes/messages');

// ---- Express app ----
const app = express();
app.set('trust proxy', 1);

app.use(cors({
  origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(',').map((s) => s.trim()),
}));
app.use(express.json());

// ---- Health check ----
app.get('/api/health', (_req, res) => {
  res.json(successResponse({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }));
});

// ---- API routes ----
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/rooms', messageRoutes);   // /api/rooms/:roomId/messages

// ---- 404 fallback ----
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Not Found' });
});

// ---- Global error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[Lynk] Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
});

// ---- HTTP + Socket.io server ----
const server = http.createServer(app);
const io = initSocket(server);

// ---- Start listening (unless imported for testing) ----
if (require.main === module) {
  const PORT = config.port;
  server.listen(PORT, () => {
    console.log(`[Lynk] Server listening on port ${PORT}`);
  });
}

// ---- Graceful shutdown ----
function shutdown(signal) {
  console.log(`\n[Lynk] ${signal} received — shutting down gracefully…`);
  io.close(() => {
    server.close(() => {
      console.log('[Lynk] Server closed.');
      process.exit(0);
    });
  });

  // Force exit after 5 s
  setTimeout(() => {
    console.error('[Lynk] Forced exit after timeout.');
    process.exit(1);
  }, 5000);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Export for tests
module.exports = { app, server, io };
