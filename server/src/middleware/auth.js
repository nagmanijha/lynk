const jwt = require('jsonwebtoken');
const config = require('../config');
const { errorResponse } = require('../utils/helpers');

/**
 * Express middleware — verifies the JWT from the Authorization header.
 * Attaches `req.user = { id, username }` on success.
 */
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json(errorResponse('Missing or malformed Authorization header'));
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = { id: decoded.id, username: decoded.username };
    next();
  } catch (err) {
    return res.status(401).json(errorResponse('Invalid or expired token'));
  }
}

module.exports = authMiddleware;
