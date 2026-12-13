export function errorHandler(error, req, res, next) {
  if (error.code === "23505") {
    return res.status(409).json({ message: "You already have a reading for this time slot on this date." });
  }
  if (error.code === "23514") {
    return res.status(400).json({ message: "Value must be between 40 and 600 mg/dl." });
  }
  console.error(error);
  res.status(500).json({ message: "An unexpected server error occurred." });
}
