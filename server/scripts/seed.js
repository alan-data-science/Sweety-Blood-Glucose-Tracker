import bcrypt from "bcrypt";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();
dotenv.config({ path: "../.env" });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();

try {
  await client.query("BEGIN");
  const password = await bcrypt.hash("demo123", 10);
  const userResult = await client.query(
    `INSERT INTO users (name, email, password)
     VALUES ('Demo User', 'demo@sweety.com', $1)
     ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name
     RETURNING id`,
    [password]
  );
  const userId = userResult.rows[0].id;
  const today = new Date();
  const samples = [
    ["Morning (fasting)", 112],
    ["After breakfast", 142],
    ["After lunch", 136],
  ];
  for (const [slot, value] of samples) {
    await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, time_slot) DO UPDATE SET glucose_value=EXCLUDED.glucose_value`,
      [userId, today.toISOString().slice(0, 10), slot, value]
    );
  }
  await client.query("COMMIT");
  console.log("Seed complete. Login: demo@sweety.com / demo123");
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
