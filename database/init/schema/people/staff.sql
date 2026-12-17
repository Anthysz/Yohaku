-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE staff (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  person_id BIGINT NOT NULL UNIQUE REFERENCES people(id),
  name TEXT NOT NULL CHECK (btrim(name) <> ''),
  job_title TEXT NOT NULL CHECK (btrim(job_title) <> ''),
  hired_on DATE NOT NULL,
  employment_end_date DATE,
  notes TEXT,
  CHECK (hired_on <= employment_end_date)
);