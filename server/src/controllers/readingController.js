import { readingModel } from "../models/readingModel.js";
import { validateReading } from "../utils/validation.js";

function duplicateMessage(slot) {
  const article = slot === "Morning (fasting)" ? "a" : "an";
  return `You already have ${article} ${slot} reading for this date.`;
}

export async function listReadings(req, res, next) {
  try {
    res.json(await readingModel.listByUser(req.user.id));
  } catch (error) {
    next(error);
  }
}

export async function getReading(req, res, next) {
  try {
    const reading = await readingModel.findById(req.params.id, req.user.id);
    if (!reading) return res.status(404).json({ message: "Reading not found." });
    res.json(reading);
  } catch (error) {
    next(error);
  }
}

export async function createReading(req, res, next) {
  try {
    const error = validateReading(req.body);
    if (error) return res.status(400).json({ message: error });
    if (await readingModel.countForDate(req.user.id, req.body.reading_date) >= 4) {
      return res.status(400).json({ message: "You can add only 4 readings per day." });
    }
    if (await readingModel.findSlot(req.user.id, req.body.reading_date, req.body.time_slot)) {
      return res.status(409).json({ message: duplicateMessage(req.body.time_slot) });
    }
    res.status(201).json(await readingModel.create(req.user.id, req.body));
  } catch (error) {
    next(error);
  }
}

export async function updateReading(req, res, next) {
  try {
    const existing = await readingModel.findById(req.params.id, req.user.id);
    if (!existing) return res.status(404).json({ message: "Reading not found." });
    const error = validateReading(req.body);
    if (error) return res.status(400).json({ message: error });
    if (await readingModel.countForDate(req.user.id, req.body.reading_date, req.params.id) >= 4) {
      return res.status(400).json({ message: "You can add only 4 readings per day." });
    }
    if (await readingModel.findSlot(req.user.id, req.body.reading_date, req.body.time_slot, req.params.id)) {
      return res.status(409).json({ message: duplicateMessage(req.body.time_slot) });
    }
    res.json(await readingModel.update(req.params.id, req.user.id, req.body));
  } catch (error) {
    next(error);
  }
}

export async function deleteReading(req, res, next) {
  try {
    const deleted = await readingModel.remove(req.params.id, req.user.id);
    if (!deleted) return res.status(404).json({ message: "Reading not found." });
    res.json({ message: "Reading deleted." });
  } catch (error) {
    next(error);
  }
}
