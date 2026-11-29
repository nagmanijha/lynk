const store = require('../store');

/**
 * Offline queue manager.
 *
 * When a user reconnects, call `flush(socket)` to deliver every
 * message that was queued while they were away.
 */

/**
 * Flush queued messages to a freshly-connected socket.
 * @param {import('socket.io').Socket} socket
 */
function flush(socket) {
  const userId = socket.user?.id;
  if (!userId) return;

  const queued = store.drainQueue(userId);
  if (queued.length === 0) return;

  socket.emit('offline_messages', queued);
}

module.exports = { flush };
