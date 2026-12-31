-- Each technician works at one branch (one of the BAYS in backend/lib/bookingRules.js).
-- Run after 002_bookings_live.sql: Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once. It does not delete or change anything.
ALTER TABLE users ADD COLUMN IF NOT EXISTS bay text;
