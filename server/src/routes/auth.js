const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const store = require('../store');
const { generateId, timestamp, successResponse, errorResponse } = require('../utils/helpers');

const router = express.Router();

/**
 * POST /api/auth/register
 * Body: { username, password }
 */
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json(errorResponse('username and password are required'));
    }

    if (typeof username !== 'string' || username.trim().length < 3) {
      return res.status(400).json(errorResponse('username must be at least 3 characters'));
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json(errorResponse('password must be at least 6 characters'));
    }

    if (store.getUserByUsername(username)) {
      return res.status(409).json(errorResponse('Username already taken'));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      id: generateId(),
      username: username.trim(),
      passwordHash,
      createdAt: timestamp(),
    };

    store.addUser(user);

    const token = jwt.sign(
      { id: user.id, username: user.username },
      config.jwtSecret,
      { expiresIn: '24h' },
    );

    return res.status(201).json(successResponse({
      user: { id: user.id, username: user.username, createdAt: user.createdAt },
      token,
    }, 'Registration successful'));
  } catch (err) {
    return res.status(500).json(errorResponse('Registration failed'));
  }
});

/**
 * POST /api/auth/login
 * Body: { username, password }
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json(errorResponse('username and password are required'));
    }

    const user = store.getUserByUsername(username);
    if (!user) {
      return res.status(401).json(errorResponse('Invalid credentials'));
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json(errorResponse('Invalid credentials'));
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      config.jwtSecret,
      { expiresIn: '24h' },
    );

    return res.json(successResponse({
      user: { id: user.id, username: user.username, createdAt: user.createdAt },
      token,
    }, 'Login successful'));
  } catch (err) {
    return res.status(500).json(errorResponse('Login failed'));
  }
});

module.exports = router;
