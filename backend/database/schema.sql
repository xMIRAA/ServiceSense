-- ServiceSense schema (PostgreSQL / Supabase)
-- Run once on an empty database: Supabase -> SQL Editor -> New query -> Run

CREATE TYPE user_role AS ENUM ('customer', 'technician', 'admin');
CREATE TYPE booking_status AS ENUM
  ('PENDING','ASSIGNED','IN_PROGRESS','QA_REVIEW','COMPLETED','CANCELLED');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          user_role NOT NULL DEFAULT 'customer',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE cars (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  make              text NOT NULL,
  model             text NOT NULL,
  year              int  NOT NULL,
  plate_number      text NOT NULL UNIQUE,
  fuel_type         text,
  odometer_km       int  NOT NULL CHECK (odometer_km >= 0),
  avg_km_per_week   int,
  driving_type      text CHECK (driving_type IN ('City','Highway','Mixed')),
  last_service_date date
);

CREATE TABLE service_packages (
  id    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name  text NOT NULL,
  price numeric(10,2) NOT NULL
);

CREATE TABLE slots (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_start timestamptz NOT NULL UNIQUE,
  capacity   int NOT NULL DEFAULT 2 CHECK (capacity > 0)
);

CREATE TABLE bookings (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id),
  car_id        uuid NOT NULL REFERENCES cars(id),
  slot_id       uuid NOT NULL REFERENCES slots(id),
  package_id    uuid NOT NULL REFERENCES service_packages(id),
  technician_id uuid REFERENCES users(id),
  status        booking_status NOT NULL DEFAULT 'PENDING',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message    text NOT NULL,
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Block Supabase's public REST API from reading these tables.
-- The Express backend connects directly and is not affected.
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE cars             ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE slots            ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications    ENABLE ROW LEVEL SECURITY;
