import { pool } from "../config/db.js";

export const userModel = {
  findByEmail: (email) => pool.query("SELECT * FROM users WHERE email = $1", [email]).then((r) => r.rows[0]),
  findById: (id) => pool.query("SELECT id, name, email, created_at FROM users WHERE id = $1", [id]).then((r) => r.rows[0]),
  create: (name, email, password) =>
    pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at",
      [name, email, password]
    ).then((r) => r.rows[0]),
};
