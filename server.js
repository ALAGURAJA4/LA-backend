const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import database connection
const connectDB = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const loanRoutes = require('./routes/loans');
const documentRoutes = require('./routes/documents');

const app = express();
const PORT = process.env.PORT || 8080;

// Global variable to track database mode
global.useMongoDb = false;

// Connect to MongoDB (with fallback)
const initializeDatabase = async () => {
  const connection = await connectDB();
  global.useMongoDb = connection !== null;
  
  if (global.useMongoDb) {
    console.log('💾 Using MongoDB database');
  } else {
    console.log('💾 Using in-memory storage (fallback mode)');
    console.log('📝 Note: Data will be lost when server restarts');
  }
};

initializeDatabase();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(helmet());
app.use(morgan('combined'));
// CORS configuration - simple and reliable
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/documents', documentRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    uptime: process.uptime(),
    message: `Loan Document API is running with ${global.useMongoDb ? 'MongoDB' : 'in-memory storage'}`,
    database: global.useMongoDb ? 'MongoDB' : 'In-Memory'
  });
});

// CORS test endpoint
app.get('/cors-test', (req, res) => {
  res.json({
    message: 'CORS is working correctly',
    origin: req.get('Origin') || 'No origin header',
    timestamp: Date.now(),
    headers: {
      'Access-Control-Allow-Origin': res.get('Access-Control-Allow-Origin'),
      'Access-Control-Allow-Credentials': res.get('Access-Control-Allow-Credentials')
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📁 File uploads: http://localhost:${PORT}/uploads`);
});

module.exports = app;