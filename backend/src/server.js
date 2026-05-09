import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './config/db.js';

// Connect to Database
connectDB();

const PORT = process.env.Port || process.env.PORT || 5000;

try {
  app.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`🔗 VNNOX Domain: ${process.env.VNNOX_DOMAIN || 'not set'}`);
    console.log(`🔑 AppKey: ${process.env.VNNOX_APP_KEY ? '✓ set' : '✗ missing'}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
  });
} catch (error) {
  console.log('❌ Error starting server:', error);
}
