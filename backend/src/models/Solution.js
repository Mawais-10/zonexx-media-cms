import mongoose from 'mongoose';

// Each widget has full display properties
const widgetSchema = new mongoose.Schema({
  type: { type: String, enum: ['PICTURE', 'VIDEO'], required: true },
  url: { type: String, required: true },
  md5: { type: String, required: true },
  size: { type: Number, required: true },
  name: { type: String, default: '' },
  duration: { type: Number, default: 15000 },    // milliseconds
  zIndex: { type: Number, default: 1 },
  layout: {
    x: { type: String, default: '0%' },
    y: { type: String, default: '0%' },
    width: { type: String, default: '100%' },
    height: { type: String, default: '100%' },
  },
  inAnimation: {
    type: { type: String, default: 'NONE', enum: ['NONE', 'LEFT_TO_RIGHT', 'RIGHT_TO_LEFT', 'TOP_TO_BOTTOM', 'BOTTOM_TO_TOP', 'FADE_IN'] },
    duration: { type: Number, default: 1000 },   // milliseconds
  },
}, { _id: false });

// Per-page schedule plan (day + time range)
const pageSchedulePlanSchema = new mongoose.Schema({
  weekDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },  // 0=Sun...6=Sat
  startTime: { type: String, default: '00:00:00' },
  endTime: { type: String, default: '23:59:59' },
}, { _id: false });

// Per-page schedule (date range + plans)
const pageScheduleSchema = new mongoose.Schema({
  startDate: { type: String, default: '' },
  endDate: { type: String, default: '' },
  plans: [pageSchedulePlanSchema],
}, { _id: false });

// Each page has its own validity range and widgets
const pageSchema = new mongoose.Schema({
  name: { type: String, default: 'Page 1' },
  repeatCount: { type: Number, default: 1 },
  schedules: [pageScheduleSchema],    // Per-page validity range
  widgets: [widgetSchema],
}, { _id: false });

const solutionSchema = new mongoose.Schema({
  programName: { type: String, required: true },
  programCreateType: { type: Number, default: 1 },
  programWidth: { type: Number, default: 1920 },
  programHeight: { type: Number, default: 1080 },
  status: { type: String, default: 'draft' },
  pages: [pageSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Solution = mongoose.model('Solution', solutionSchema);
export default Solution;
