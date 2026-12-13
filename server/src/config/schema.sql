CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL CHECK (reading_date <= CURRENT_DATE),
  time_slot VARCHAR(20) NOT NULL CHECK (time_slot IN ('Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner')),
  glucose_value INTEGER NOT NULL CHECK (glucose_value BETWEEN 40 AND 600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, reading_date, time_slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings(user_id, reading_date);

CREATE OR REPLACE FUNCTION enforce_four_readings_per_day()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM readings
      WHERE user_id = NEW.user_id
        AND reading_date = NEW.reading_date
        AND id <> COALESCE(NEW.id, 0)) >= 4 THEN
    RAISE EXCEPTION 'You can add only 4 readings per day.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS readings_four_per_day ON readings;
CREATE TRIGGER readings_four_per_day
BEFORE INSERT OR UPDATE ON readings
FOR EACH ROW EXECUTE FUNCTION enforce_four_readings_per_day();
