const store = require('../../store');
const { generateId, timestamp } = require('../../utils/helpers');

/**
 * Registers room-related socket events.
 *
 * Events:
 *   create_room   { name }                → room_created broadcast
 *   join_room     { roomId }              → user_joined broadcast
 *   leave_room    { roomId }              → user_left broadcast
 */
module.exports = function roomHandler(io, socket) {
  /**
   * create_room
   */
  socket.on('create_room', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { name } = payload || {};
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return cb({ success: false, message: 'Room name is required' });
    }

    const room = {
      id: generateId(),
      name: name.trim(),
      members: new Set([socket.user.id]),
      createdAt: timestamp(),
      createdBy: socket.user.id,
    };

    store.addRoom(room);

    // The creator automatically joins the Socket.io room
    socket.join(room.id);

    const serialised = {
      ...room,
      members: Array.from(room.members),
    };

    io.emit('room_created', serialised);
    cb({ success: true, data: serialised });
  });

  /**
   * join_room
   */
  socket.on('join_room', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId } = payload || {};
    if (!roomId) return cb({ success: false, message: 'roomId is required' });

    const room = store.joinRoom(roomId, socket.user.id);
    if (!room) return cb({ success: false, message: 'Room not found' });

    socket.join(roomId);

    io.to(roomId).emit('user_joined', {
      roomId,
      userId: socket.user.id,
      username: socket.user.username,
      timestamp: timestamp(),
    });

    cb({
      success: true,
      data: { ...room, members: Array.from(room.members) },
    });
  });

  /**
   * leave_room
   */
  socket.on('leave_room', (payload, callback) => {
    const cb = typeof callback === 'function' ? callback : () => {};

    const { roomId } = payload || {};
    if (!roomId) return cb({ success: false, message: 'roomId is required' });

    const room = store.leaveRoom(roomId, socket.user.id);
    if (!room) return cb({ success: false, message: 'Room not found' });

    socket.leave(roomId);

    io.to(roomId).emit('user_left', {
      roomId,
      userId: socket.user.id,
      username: socket.user.username,
      timestamp: timestamp(),
    });

    cb({ success: true });
  });
};
