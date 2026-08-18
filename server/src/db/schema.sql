-- CareBridge AI PostgreSQL schema (optional production-style store)
-- Apply when DATA_STORE=postgres and DATABASE_URL is set.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  patient_id TEXT
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  preferred_name TEXT,
  mrn TEXT NOT NULL,
  date_of_birth TEXT,
  age INTEGER,
  discharge_date TEXT,
  hospital TEXT,
  unit TEXT,
  reason_for_stay TEXT,
  attending TEXT,
  care_coordinator TEXT,
  emergency_contact TEXT,
  clinic_name TEXT,
  clinic_phone TEXT,
  nurse_line TEXT,
  after_hours_phone TEXT,
  status TEXT
);

CREATE TABLE IF NOT EXISTS instructions (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  title TEXT NOT NULL,
  approved_by TEXT,
  approved_on TEXT,
  revision TEXT,
  document_name TEXT,
  summary TEXT,
  sections JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  title TEXT NOT NULL,
  provider TEXT,
  datetime TEXT NOT NULL,
  location TEXT,
  instructions TEXT,
  status TEXT
);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sources JSONB NOT NULL DEFAULT '[]',
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  safety_flag BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES questions(id),
  user_id TEXT NOT NULL,
  rating TEXT NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
