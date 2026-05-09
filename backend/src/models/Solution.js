import mongoose from 'mongoose';

const solutionSchema = new mongoose.Schema({
  programName: { type: String, required: true },
  programCreateType: { type: Number, default: 1 },
  programWidth: { type: Number, default: 1920 },
  programHeight: { type: Number, default: 1080 },
  status: { type: String, default: 'draft' },
  pages: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Solution = mongoose.model('Solution', solutionSchema);
export default Solution;
