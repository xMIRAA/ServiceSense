-- Adds what the live website needs on top of schema.sql.
-- Run after schema.sql: Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once. It does not delete anything.

-- Lets the database check passwords (Cloudflare's free plan is too small for bcrypt).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- GET /cars sorts by this column.
ALTER TABLE cars ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE service_packages ADD COLUMN IF NOT EXISTS code text UNIQUE;
INSERT INTO service_packages (code, name, price) VALUES
  ('pkg-full-service', 'Full Service & Tune-Up', 24500),
  ('pkg-diagnostics', 'Engine Diagnostics', 8500),
  ('pkg-brakes', 'Brake Inspection', 12500),
  ('pkg-oil', 'Oil & Filter Change', 11800),
  ('pkg-tires', 'Tire Rotation', 3800),
  ('pkg-ac', 'A/C & Electrical Service', 14200)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS ref_no bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  ADD COLUMN IF NOT EXISTS bay text NOT NULL DEFAULT 'Colombo Flagship - Bay 01',
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'LankaQR / Pay at Bay',
  ADD COLUMN IF NOT EXISTS subtotal int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS vat int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS inspector_notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tech_tasks jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS qa_checks jsonb NOT NULL DEFAULT '[]';

-- One car per bay and time, even if two people press "Confirm" at the same moment.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_per_bay_and_slot
  ON bookings (slot_id, bay) WHERE status <> 'CANCELLED';
CREATE INDEX IF NOT EXISTS bookings_user_id ON bookings (user_id);

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT 'Update';
CREATE INDEX IF NOT EXISTS notifications_user_id ON notifications (user_id, created_at DESC);

-- Saved AI answers, so a page refresh does not use the Gemini quota again.
CREATE TABLE IF NOT EXISTS ai_recommendations (
  car_id     uuid PRIMARY KEY REFERENCES cars(id) ON DELETE CASCADE,
  question   text NOT NULL,
  result     jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ai_usage (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     date NOT NULL DEFAULT CURRENT_DATE,
  calls   int  NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage           ENABLE ROW LEVEL SECURITY;
