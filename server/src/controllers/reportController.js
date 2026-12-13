import { reportModel } from "../models/reportModel.js";

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function summary(readings) {
  if (!readings.length) return { highest: null, lowest: null, average: null, total: 0 };
  const values = readings.map((r) => Number(r.glucose_value));
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)),
    total: readings.length,
  };
}

async function reportRange(req, res, next, startDate, endDate) {
  try {
    const readings = await reportModel.forRange(req.user.id, startDate, endDate);
    res.json({ ...summary(readings), readings });
  } catch (error) {
    next(error);
  }
}

export async function dailyReport(req, res, next) {
  const date = req.query.date || formatDate(new Date());
  if (date > formatDate(new Date())) return res.status(400).json({ message: "Date cannot be in the future." });
  return reportRange(req, res, next, date, date);
}

export async function monthToDateReport(req, res, next) {
  const today = formatDate(new Date());
  const month = req.query.month;
  const date = req.query.date || today;
  if (!month) return res.status(400).json({ message: "Please select a month." });
  if (date > today) return res.status(400).json({ message: "Date cannot be in the future." });
  if (date.slice(0, 7) !== month) return res.status(400).json({ message: "Selected date must belong to the selected month." });
  return reportRange(req, res, next, `${month}-01`, date);
}

export async function monthlyReport(req, res, next) {
  const now = new Date();
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const year = previousMonth.getFullYear();
  const monthNumber = previousMonth.getMonth() + 1;
  const month = `${year}-${String(monthNumber).padStart(2, "0")}`;
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const start = `${month}-01`;
  const end = `${month}-${String(lastDay).padStart(2, "0")}`;
  return reportRange(req, res, next, start, end);
}
