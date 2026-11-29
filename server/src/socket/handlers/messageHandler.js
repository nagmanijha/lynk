const store = require('../../store');
const { generateId, timestamp } = require('../../utils/helpers');
const { checkRate } = require('../../middleware/rateLimiter');

/**
 * Registers message-related socket events.
 *
 * Events:
 *   send_message   { roomId, content }     → new_message broadcast
 *   search_messages { roomId, keyword }    → search_results callback
 */
module.exports = function messageHandler(io, socket) {
  /**
   * send_message
   */
  socket.on('send_message', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId, content } = payload || {};
    if (!roomId || !content || typeof content !== 'string' || content.trim().length === 0) {
      return cb({ success: false, message: 'roomId and non-empty content are required' });
    }

    const room = store.getRoom(roomId);
    if (!room) {
      return cb({ success: false, message: 'Room not found' });
    }

    if (!room.members.has(socket.user.id)) {
      return cb({ success: false, message: 'You are not a member of this room' });
    }

    // --- Rate limit check ---
    const rateResult = checkRate(socket.user.id);
    if (!rateResult.allowed) {
      return cb({
        success: false,
        message: 'Rate limit exceeded. Please slow down.',
        retryAfterMs: rateResult.retryAfterMs,
      });
    }

    const msg = {
      id: generateId(),
      roomId,
      senderId: socket.user.id,
      senderName: socket.user.username,
      content: content.trim(),
      createdAt: timestamp(),
      deliveredTo: new Set(),
      readBy: new Set(),
    };

    store.addMessage(msg);

    const serialised = {
      ...msg,
      deliveredTo: Array.from(msg.deliveredTo),
      readBy: Array.from(msg.readBy),
    };

    // Broadcast to all sockets in the Socket.io room
    io.to(roomId).emit('new_message', serialised);

    // Queue for offline members
    for (const memberId of room.members) {
      if (memberId === socket.user.id) continue; // skip sender
      if (!store.isOnline(memberId)) {
        store.enqueue(memberId, serialised);
      }
    }

    cb({ success: true, data: serialised });
  });

  /**
   * search_messages
   */
  socket.on('search_messages', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId, keyword } = payload || {};
    if (!roomId || !keyword) {
      return cb({ success: false, message: 'roomId and keyword are required' });
    }

    const room = store.getRoom(roomId);
    if (!room) return cb({ success: false, message: 'Room not found' });

    const results = store.searchMessages(roomId, keyword).map((m) => ({
      ...m,
      deliveredTo: Array.from(m.deliveredTo),
      readBy: Array.from(m.readBy),
    }));

    cb({ success: true, data: results });
  });

  /**
   * typing_start
   */
  socket.on('typing_start', ({ roomId } = {}) => {
    if (!roomId) return;
    socket.to(roomId).emit('typing_start', {
      roomId,
      userId: socket.user.id,
      username: socket.user.username,
    });
  });

  /**
   * typing_stop
   */
  socket.on('typing_stop', ({ roomId } = {}) => {
    if (!roomId) return;
    socket.to(roomId).emit('typing_stop', {
      roomId,
      userId: socket.user.id,
      username: socket.user.username,
    });
  });
};
