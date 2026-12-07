const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const apkRoutes = require('./routes/apk');
const orderRoutes = require('./routes/orders');

const app = express();
const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/alpalin';

app.use(cors({
  exposedHeaders: ['Content-Disposition', 'Content-Length', 'X-Checksum-SHA256', 'Content-Range', 'Accept-Ranges'],
}));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Local disk-backed APK and Orders/Activity routes (work offline without MongoDB)
app.use('/api/apk', apkRoutes);
app.use('/api/orders', orderRoutes);

// Ensure database connection (supports both local server and Vercel serverless)
let isConnected = false;
const connectDB = async () => {
  if (isConnected || mongoose.connection.readyState >= 1) {
    isConnected = true;
    return;
  }
  await mongoose.connect(mongoUri);
  isConnected = true;
  console.log('Connected to MongoDB');
};

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    res.status(500).json({ message: 'Database connection failed' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

if (require.main === module && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
  connectDB().catch((error) => {
    console.error('MongoDB connection failed (APK local endpoints remain active):', error.message);
  });
}

module.exports = app;
