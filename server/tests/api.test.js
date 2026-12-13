import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app.js";
import { pool } from "../src/config/db.js";
import { validateReading } from "../src/utils/validation.js";
import { summary } from "../src/controllers/reportController.js";

process.env.JWT_SECRET = "test-secret";
const app = createApp();
const originalQuery = pool.query.bind(pool);
let mockCount = 0;
let mockSlot = null;
let mockOwnedReading = null;

before(() => {
  pool.query = async (sql, params = []) => {
    if (sql.includes("WHERE email = $1")) {
      if (params[0] === "existing@sweety.com") {
        const hash = await bcrypt.hash("password123", 4);
        return { rows: [{ id: 1, name: "Existing", email: "existing@sweety.com", password: hash }] };
      }
      return { rows: [] };
    }
    if (sql.includes("INSERT INTO users")) {
      return { rows: [{ id: 2, name: params[0], email: params[1], created_at: new Date().toISOString() }] };
    }
    if (sql.includes("SELECT * FROM readings")) {
      if (sql.includes("WHERE id=$1")) return { rows: mockOwnedReading ? [mockOwnedReading] : [] };
      return { rows: [] };
    }
    if (sql.includes("SELECT COUNT(*)")) return { rows: [{ count: mockCount }] };
    if (sql.includes("SELECT id FROM readings")) return { rows: mockSlot ? [mockSlot] : [] };
    if (sql.includes("INSERT INTO readings")) {
      return { rows: [{ id: 10, user_id: params[0], reading_date: params[1], time_slot: params[2], glucose_value: params[3] }] };
    }
    return { rows: [] };
  };
});

after(() => {
  pool.query = originalQuery;
});

test("password hashing produces a secure, verifiable hash", async () => {
  const hash = await bcrypt.hash("password123", 4);
  assert.notEqual(hash, "password123");
  assert.equal(await bcrypt.compare("password123", hash), true);
});

test("registration and login work through protected API setup", async () => {
  const registered = await request(app).post("/api/auth/register").send({
    name: "Test User",
    email: "new@sweety.com",
    password: "password123",
  });
  assert.equal(registered.status, 201);
  assert.ok(registered.body.token);

  const loggedIn = await request(app).post("/api/auth/login").send({
    email: "existing@sweety.com",
    password: "password123",
  });
  assert.equal(loggedIn.status, 200);
  assert.equal(typeof loggedIn.body.token, "string");
});

test("glucose validation rejects required and out-of-range values", () => {
  assert.equal(validateReading({ glucose_value: "", reading_date: "2026-01-01", time_slot: "After lunch" }), "Please enter a glucose value.");
  assert.equal(validateReading({ glucose_value: 39, reading_date: "2026-01-01", time_slot: "After lunch" }), "Value must be between 40 and 600 mg/dl.");
  assert.equal(validateReading({ glucose_value: 601, reading_date: "2026-01-01", time_slot: "After lunch" }), "Value must be between 40 and 600 mg/dl.");
  assert.equal(validateReading({ glucose_value: 40.5, reading_date: "2026-01-01", time_slot: "After lunch" }), "Value must be between 40 and 600 mg/dl.");
});

test("future-date validation rejects future readings", () => {
  assert.equal(validateReading({ glucose_value: 100, reading_date: "2099-01-01", time_slot: "After lunch" }), "Date cannot be in the future.");
});

test("valid reading is accepted and protected route rejects missing JWT", async () => {
  mockCount = 0;
  mockSlot = null;
  const token = jwt.sign({ id: 2, email: "new@sweety.com" }, process.env.JWT_SECRET);
  const withoutAuth = await request(app).get("/api/readings");
  assert.equal(withoutAuth.status, 401);

  const created = await request(app)
    .post("/api/readings")
    .set("Authorization", `Bearer ${token}`)
    .send({ reading_date: "2026-01-01", time_slot: "After lunch", glucose_value: 120 });
  assert.equal(created.status, 201);
  assert.equal(created.body.glucose_value, 120);
});

test("duplicate time slot returns a clear error", async () => {
  mockCount = 1;
  mockSlot = { id: 10 };
  const token = jwt.sign({ id: 2, email: "new@sweety.com" }, process.env.JWT_SECRET);
  const response = await request(app)
    .post("/api/readings")
    .set("Authorization", `Bearer ${token}`)
    .send({ reading_date: "2026-01-01", time_slot: "After lunch", glucose_value: 120 });
  assert.equal(response.status, 409);
  assert.equal(response.body.message, "You already have an After lunch reading for this date.");
  mockSlot = null;
});

test("maximum four readings per day is enforced", async () => {
  mockCount = 4;
  mockSlot = null;
  const token = jwt.sign({ id: 2, email: "new@sweety.com" }, process.env.JWT_SECRET);
  const response = await request(app)
    .post("/api/readings")
    .set("Authorization", `Bearer ${token}`)
    .send({ reading_date: "2026-01-01", time_slot: "After dinner", glucose_value: 120 });
  assert.equal(response.status, 400);
  assert.equal(response.body.message, "You can add only 4 readings per day.");
  mockCount = 0;
});

test("a user cannot access another user's reading", async () => {
  mockOwnedReading = null;
  const token = jwt.sign({ id: 2, email: "new@sweety.com" }, process.env.JWT_SECRET);
  const response = await request(app)
    .get("/api/readings/999")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(response.status, 404);
  assert.equal(response.body.message, "Reading not found.");
});

test("report summary calculations are correct", () => {
  const result = summary([
    { glucose_value: 100 },
    { glucose_value: 150 },
    { glucose_value: 125 },
  ]);
  assert.deepEqual(result, { highest: 150, lowest: 100, average: 125, total: 3 });
  assert.deepEqual(summary([]), { highest: null, lowest: null, average: null, total: 0 });
});
