const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const dataStore = require('../data/store'); // Fallback storage

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'demo-secret-key';

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Register
router.post('/register', [
  body('username')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { username, email, password } = req.body;

    if (global.useMongoDb) {
      try {
        // MongoDB implementation with error handling
        const existingUser = await User.findOne({
          $or: [{ username }, { email }]
        });

        if (existingUser) {
          return res.status(409).json({
            error: existingUser.username === username 
              ? 'Username already exists' 
              : 'Email already exists'
          });
        }

        const user = new User({ username, email, password });
        await user.save();

        const token = generateToken(user._id);

        res.status(201).json({
          message: 'User registered successfully',
          token,
          user
        });
      } catch (mongoError) {
        console.error('MongoDB operation failed, falling back to in-memory:', mongoError.message);
        // Fall back to in-memory storage
        global.useMongoDb = false;
        
        const bcrypt = require('bcryptjs');
        
        const existingUserByUsername = dataStore.findUserByUsername(username);
        const existingUserByEmail = dataStore.findUserByEmail(email);

        if (existingUserByUsername) {
          return res.status(409).json({ error: 'Username already exists' });
        }

        if (existingUserByEmail) {
          return res.status(409).json({ error: 'Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = dataStore.createUser({
          username,
          email,
          password: hashedPassword
        });

        const token = generateToken(user.id);
        const { password: _, ...userResponse } = user;

        res.status(201).json({
          message: 'User registered successfully',
          token,
          user: userResponse
        });
      }
    } else {
      // In-memory implementation
      const bcrypt = require('bcryptjs');
      
      const existingUserByUsername = dataStore.findUserByUsername(username);
      const existingUserByEmail = dataStore.findUserByEmail(email);

      if (existingUserByUsername) {
        return res.status(409).json({ error: 'Username already exists' });
      }

      if (existingUserByEmail) {
        return res.status(409).json({ error: 'Email already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = dataStore.createUser({
        username,
        email,
        password: hashedPassword
      });

      const token = generateToken(user.id);
      const { password: _, ...userResponse } = user;

      res.status(201).json({
        message: 'User registered successfully',
        token,
        user: userResponse
      });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { username, password } = req.body;

    if (global.useMongoDb) {
      try {
        // MongoDB implementation with error handling
        const user = await User.findOne({ username });
        if (!user) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = generateToken(user._id);

        res.json({
          message: 'Login successful',
          token,
          user
        });
      } catch (mongoError) {
        console.error('MongoDB operation failed, falling back to in-memory:', mongoError.message);
        // Fall back to in-memory storage
        global.useMongoDb = false;
        
        const bcrypt = require('bcryptjs');
        const user = dataStore.findUserByUsername(username);
        if (!user) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = generateToken(user.id);
        const { password: _, ...userResponse } = user;

        res.json({
          message: 'Login successful',
          token,
          user: userResponse
        });
      }
    } else {
      // In-memory implementation
      const bcrypt = require('bcryptjs');
      
      const user = dataStore.findUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken(user.id);
      const { password: _, ...userResponse } = user;

      res.json({
        message: 'Login successful',
        token,
        user: userResponse
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;