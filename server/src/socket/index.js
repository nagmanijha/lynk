const { Server } = require('socket.io');
const socketAuthMiddleware = require('../middleware/socketAuth');
const store = require('../store');
const offlineQueue = require('./offlineQueue');
const messageHandler = require('./handlers/messageHandler');
const roomHandler = require('./handlers/roomHandler');
const receiptHandler = require('./handlers/receiptHandler');
const config = require('../config');

/**
 * Initialise Socket.io on the given HTTP server.
 * @param {import('http').Server} httpServer
 * @returns {import('socket.io').Server}
 */
function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
    },
  });

  // ---- Authentication middleware ----
  io.use(socketAuthMiddleware);

  // ---- Connection handler ----
  io.on('connection', (socket) => {
    const { id: userId, username } = socket.user;

    // Track online status
    store.setOnline(userId, socket.id);

    // Rejoin rooms the user is a member of
    for (const [roomId, room] of store.rooms) {
      if (room.members.has(userId)) {
        socket.join(roomId);
      }
    }

    // Deliver queued offline messages
    offlineQueue.flush(socket);

    // Send current online users list to the newly connected client
    const currentOnline = [];
    for (const [uid, sockets] of store.onlineUsers) {
      if (sockets.size > 0) {
        const u = store.getUserById(uid);
        if (u) currentOnline.push({ userId: u.id, username: u.username });
      }
    }
    socket.emit('online_users', currentOnline);

    // Notify others
    io.emit('user_online', { userId, username });

    // Register event handlers
    messageHandler(io, socket);
    roomHandler(io, socket);
    receiptHandler(io, socket);

    // ---- Disconnect ----
    socket.on('disconnect', () => {
      store.setOffline(userId, socket.id);

      // Only broadcast offline if user has zero remaining sockets
      if (!store.isOnline(userId)) {
        io.emit('user_offline', { userId, username });
      }
    });
  });

  return io;
}

module.exports = initSocket;
