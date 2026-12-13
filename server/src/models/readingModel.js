import { pool } from "../config/db.js";

export const readingModel = {
  listByUser: (userId, limit = 100) =>
    pool.query(
      "SELECT id, user_id, reading_date::text AS reading_date, time_slot, glucose_value, created_at, updated_at FROM readings WHERE user_id=$1 ORDER BY reading_date DESC, created_at DESC LIMIT $2",
      [userId, limit]
    ).then((r) => r.rows),
  findById: (id, userId) =>
    pool.query(
      "SELECT id, user_id, reading_date::text AS reading_date, time_slot, glucose_value, created_at, updated_at FROM readings WHERE id=$1 AND user_id=$2",
      [id, userId]
    ).then((r) => r.rows[0]),
  create: (userId, data) =>
    pool.query(
      "INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, $3, $4) RETURNING id, user_id, reading_date::text AS reading_date, time_slot, glucose_value, created_at, updated_at",
      [userId, data.reading_date, data.time_slot, Number(data.glucose_value)]
    ).then((r) => r.rows[0]),
  update: (id, userId, data) =>
    pool.query(
      "UPDATE readings SET reading_date=$1, time_slot=$2, glucose_value=$3, updated_at=NOW() WHERE id=$4 AND user_id=$5 RETURNING id, user_id, reading_date::text AS reading_date, time_slot, glucose_value, created_at, updated_at",
      [data.reading_date, data.time_slot, Number(data.glucose_value), id, userId]
    ).then((r) => r.rows[0]),
  remove: (id, userId) =>
    pool.query("DELETE FROM readings WHERE id=$1 AND user_id=$2 RETURNING id", [id, userId]).then((r) => r.rows[0]),
  countForDate: (userId, date, excludeId = null) =>
    pool.query(
      excludeId
        ? "SELECT COUNT(*)::int AS count FROM readings WHERE user_id=$1 AND reading_date=$2 AND id<>$3"
        : "SELECT COUNT(*)::int AS count FROM readings WHERE user_id=$1 AND reading_date=$2",
      excludeId ? [userId, date, excludeId] : [userId, date]
    ).then((r) => r.rows[0].count),
  findSlot: (userId, date, slot, excludeId = null) =>
    pool.query(
      excludeId
        ? "SELECT id FROM readings WHERE user_id=$1 AND reading_date=$2 AND time_slot=$3 AND id<>$4"
        : "SELECT id FROM readings WHERE user_id=$1 AND reading_date=$2 AND time_slot=$3",
      excludeId ? [userId, date, slot, excludeId] : [userId, date, slot]
    ).then((r) => r.rows[0]),
};
