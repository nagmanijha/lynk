const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Socket.io middleware — validates the JWT supplied during the handshake.
 *
 * The client must send the token either as:
 *   • `auth.token` in the Socket.io handshake options
 *   • `Authorization` query parameter
 *
 * On success `socket.user = { id, username }` is set and the
 * connection proceeds.  On failure the socket is refused.
 */
function socketAuthMiddleware(socket, next) {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.query?.token;

  if (!token) {
    return next(new Error('Authentication error: token required'));
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    socket.user = { id: decoded.id, username: decoded.username };
    next();
  } catch (err) {
    return next(new Error('Authentication error: invalid or expired token'));
  }
}

module.exports = socketAuthMiddleware;
