const express = require('express');
const authMiddleware = require('../middleware/auth');
const store = require('../store');
const { generateId, timestamp, successResponse, errorResponse } = require('../utils/helpers');

const router = express.Router();

// All room routes require authentication
router.use(authMiddleware);

/**
 * GET /api/rooms
 * Returns every room (with member lists).
 */
router.get('/', (req, res) => {
  const rooms = store.getAllRooms();
  return res.json(successResponse(rooms));
});

/**
 * POST /api/rooms
 * Body: { name }
 * Creates a new room and auto-joins the creator.
 */
router.post('/', (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json(errorResponse('Room name is required'));
  }

  const room = {
    id: generateId(),
    name: name.trim(),
    members: new Set([req.user.id]),
    createdAt: timestamp(),
    createdBy: req.user.id,
  };

  store.addRoom(room);

  return res.status(201).json(successResponse({
    id: room.id,
    name: room.name,
    members: Array.from(room.members),
    createdAt: room.createdAt,
    createdBy: room.createdBy,
  }, 'Room created'));
});

module.exports = router;
