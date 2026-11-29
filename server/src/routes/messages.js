const express = require('express');
const authMiddleware = require('../middleware/auth');
const store = require('../store');
const { successResponse, errorResponse } = require('../utils/helpers');

const router = express.Router();

// All message routes require authentication
router.use(authMiddleware);

/**
 * GET /api/rooms/:roomId/messages
 * Query params:
 *   search  — optional keyword filter
 *   limit   — max results (default 50)
 *   offset  — pagination offset (default 0)
 */
router.get('/:roomId/messages', (req, res) => {
  const { roomId } = req.params;
  const { search, limit = '50', offset = '0' } = req.query;

  const room = store.getRoom(roomId);
  if (!room) {
    return res.status(404).json(errorResponse('Room not found'));
  }

  let msgs;
  if (search && search.trim().length > 0) {
    msgs = store.searchMessages(roomId, search.trim());
  } else {
    msgs = store.getRoomMessages(roomId);
  }

  const start = Math.max(0, parseInt(offset, 10) || 0);
  const end = start + (parseInt(limit, 10) || 50);
  const page = msgs.slice(start, end);

  // Serialise Sets into arrays for JSON
  const serialised = page.map((m) => ({
    ...m,
    deliveredTo: Array.from(m.deliveredTo),
    readBy: Array.from(m.readBy),
  }));

  return res.json(successResponse({
    messages: serialised,
    total: msgs.length,
    offset: start,
    limit: end - start,
  }));
});

module.exports = router;
