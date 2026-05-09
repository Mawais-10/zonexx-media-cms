import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "..", "..", "data");
const SCHEDULES_FILE = path.join(DATA_DIR, "schedules.json");

// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(SCHEDULES_FILE)) fs.writeFileSync(SCHEDULES_FILE, "[]", "utf-8");

export const readSchedules = () => {
  try {
    const raw = fs.readFileSync(SCHEDULES_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const writeSchedules = (schedules) => {
  fs.writeFileSync(SCHEDULES_FILE, JSON.stringify(schedules, null, 2), "utf-8");
};

export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
};
