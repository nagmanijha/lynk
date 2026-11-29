const store = require('../../store');

/**
 * Registers read-receipt socket events.
 *
 * Events:
 *   mark_delivered  { roomId, messageId }  → message_delivered broadcast
 *   mark_read       { roomId, messageId }  → message_read broadcast
 */
module.exports = function receiptHandler(io, socket) {
  /**
   * mark_delivered
   */
  socket.on('mark_delivered', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId, messageId } = payload || {};
    if (!roomId || !messageId) {
      return cb({ success: false, message: 'roomId and messageId are required' });
    }

    const msg = store.getMessageById(roomId, messageId);
    if (!msg) return cb({ success: false, message: 'Message not found' });

    msg.deliveredTo.add(socket.user.id);

    io.to(roomId).emit('message_delivered', {
      roomId,
      messageId,
      userId: socket.user.id,
      deliveredTo: Array.from(msg.deliveredTo),
    });

    cb({ success: true });
  });

  /**
   * mark_read
   */
  socket.on('mark_read', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId, messageId } = payload || {};
    if (!roomId || !messageId) {
      return cb({ success: false, message: 'roomId and messageId are required' });
    }

    const msg = store.getMessageById(roomId, messageId);
    if (!msg) return cb({ success: false, message: 'Message not found' });

    msg.readBy.add(socket.user.id);

    // Reading implies delivery
    msg.deliveredTo.add(socket.user.id);

    io.to(roomId).emit('message_read', {
      roomId,
      messageId,
      userId: socket.user.id,
      readBy: Array.from(msg.readBy),
    });

    cb({ success: true });
  });
};
