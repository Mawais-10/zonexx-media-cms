import mongoose from 'mongoose';
import dns from 'dns';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
  try {
    // Use Google DNS to resolve SRV records (fixes ECONNREFUSED on some networks)
    dns.setServers(['8.8.8.8', '8.8.4.4']);
    
    const conn = await mongoose.connect(process.env.MONGO_DB_URL, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.log('⚠️ Server will continue running without database functionality.');
    return false;
  }
};

export default connectDB;
