const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dataStore = require('../data/store'); // Fallback storage

const JWT_SECRET = process.env.JWT_SECRET || 'demo-secret-key';

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. Invalid token format.' });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (global.useMongoDb) {
      // MongoDB implementation
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({ error: 'Access denied. User not found.' });
      }
      req.user = user;
    } else {
      // In-memory implementation
      const user = dataStore.findUserById(decoded.userId);
      if (!user) {
        return res.status(401).json({ error: 'Access denied. User not found.' });
      }
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;
    }

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Access denied. Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Access denied. Token expired.' });
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = auth;