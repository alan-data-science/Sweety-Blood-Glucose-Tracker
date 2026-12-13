import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { dailyReport, monthToDateReport, monthlyReport } from "../controllers/reportController.js";

const router = Router();
router.use(authenticate);
router.get("/daily", dailyReport);
router.get("/month-to-date", monthToDateReport);
router.get("/monthly", monthlyReport);
export default router;
