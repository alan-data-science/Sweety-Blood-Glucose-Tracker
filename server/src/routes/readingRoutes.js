import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { createReading, deleteReading, getReading, listReadings, updateReading } from "../controllers/readingController.js";

const router = Router();
router.use(authenticate);
router.post("/", createReading);
router.get("/", listReadings);
router.get("/:id", getReading);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);
export default router;
