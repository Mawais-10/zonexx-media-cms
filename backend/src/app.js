import cors from 'cors';
import express from 'express';
const app = express();

//configurations
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static('public'));

//routes
import solutionsRoute from './routes/solutions.route.js';
import playersRoute from './routes/players.route.js';
import mediaRoute from './routes/media.route.js';
import schedulingRoute from './routes/scheduling.route.js';

app.use("/api/solutions", solutionsRoute);
app.use("/api/players", playersRoute);
app.use("/api/media", mediaRoute);
app.use("/api/scheduling", schedulingRoute);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default app;