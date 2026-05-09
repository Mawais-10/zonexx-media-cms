import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String, required: true }, // 'PICTURE' or 'VIDEO
  size: { type: Number, default: 0 },
  md5: { type: String, default: '' },
  duration: { type: Number, default: 10000 },
  createdAt: { type: Date, default: Date.now }
});

const Media = mongoose.model('Media', mediaSchema);
export default Media;
