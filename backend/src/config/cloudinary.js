import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

// Using the exact names from your .env
cloudinary.config({
  cloud_name: process.env.ClAUDINARY_KEY_NAME,
  api_key: process.env.ClAUDINARY_API_KEY,
  api_secret: process.env.ClAUDINARY_API_Secret,
});

export default cloudinary;
