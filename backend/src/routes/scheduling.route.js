import express from "express";
import {
  getAllSchedules,
  getSchedule,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  publishNow,
} from "../controllers/scheduling.controller.js";

const router = express.Router();

router.get("/", getAllSchedules);
router.get("/:id", getSchedule);
router.post("/", createSchedule);
router.put("/:id", updateSchedule);
router.delete("/:id", deleteSchedule);
router.post("/publish-now", publishNow);

export default router;
