import express from "express";
import {
  getAllSolutions,
  getSolution,
  createSolution,
  updateSolution,
  deleteSolution,
  publishSolution,
} from "../controllers/solutions.controller.js";

const router = express.Router();

router.get("/", getAllSolutions);
router.get("/:id", getSolution);
router.post("/", createSolution);
router.put("/:id", updateSolution);
router.delete("/:id", deleteSolution);
router.post("/publish", publishSolution);

export default router;