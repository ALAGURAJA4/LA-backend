const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb+srv://blulyricofficial_db_user:4NF60wIsRnR5WaBk@cluster0.rgpdbeq.mongodb.net/?appName=Cluster0';
    
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
    
    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    
    // If MongoDB is not available, provide helpful instructions
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 MongoDB Setup Instructions:');
      console.log('1. Install MongoDB Community Edition from: https://www.mongodb.com/try/download/community');
      console.log('2. Start MongoDB service:');
      console.log('   - Windows: Start "MongoDB" service from Services');
      console.log('   - macOS: brew services start mongodb/brew/mongodb-community');
      console.log('   - Linux: sudo systemctl start mongod');
      console.log('3. Or use MongoDB Atlas (cloud): https://www.mongodb.com/atlas');
      console.log('4. Update MONGO_URI in .env file if using custom connection');
      console.log('\n⚠️  For now, falling back to in-memory storage...\n');
    }
    
    // Don't exit, return null to indicate fallback mode
    return null;
  }
};

module.exports = connectDB;