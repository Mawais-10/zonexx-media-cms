import express from "express";
import multer from "multer";
import {
  getAllMedia,
  getMediaDetail,
  uploadMedia,
  deleteMedia,
} from "../controllers/media.controller.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.get("/", getAllMedia);
router.get("/:id", getMediaDetail);
router.post("/upload", upload.single("file"), uploadMedia);
router.delete("/:id", deleteMedia);

export default router;
