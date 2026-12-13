import { pool } from "../config/db.js";

export const reportModel = {
  forRange: (userId, startDate, endDate) =>
    pool.query(
      `SELECT id, reading_date::text AS reading_date, time_slot, glucose_value
       FROM readings
       WHERE user_id=$1 AND reading_date >= $2 AND reading_date <= $3
       ORDER BY reading_date DESC,
       CASE time_slot
         WHEN 'Morning (fasting)' THEN 1
         WHEN 'After breakfast' THEN 2
         WHEN 'After lunch' THEN 3
         WHEN 'After dinner' THEN 4
       END`,
      [userId, startDate, endDate]
    ).then((r) => r.rows),
};
