import express from "express";
import {
  getAllPlayers,
  getPlayerDetail,
  getPlayerOnlineStatus,
  getPlayerDiagnosis,
  controlPlayer,
} from "../controllers/players.controller.js";

const router = express.Router();

router.get("/", getAllPlayers);
router.post("/online-status", getPlayerOnlineStatus);
router.post("/diagnosis", getPlayerDiagnosis);
router.post("/control", controlPlayer);
router.get("/:id", getPlayerDetail);

export default router;
