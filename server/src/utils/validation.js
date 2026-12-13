export const TIME_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

export function validateReading({ reading_date, time_slot, glucose_value }) {
  if (glucose_value === "" || glucose_value === null || glucose_value === undefined) {
    return "Please enter a glucose value.";
  }
  if (!Number.isInteger(Number(glucose_value)) || Number(glucose_value) < 40 || Number(glucose_value) > 600) {
    return "Value must be between 40 and 600 mg/dl.";
  }
  if (!reading_date) return "Please select a date.";
  const date = new Date(`${reading_date}T00:00:00`);
  const today = new Date();
  const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (date > localToday) return "Date cannot be in the future.";
  if (!TIME_SLOTS.includes(time_slot)) return "Please select a valid time slot.";
  return null;
}
