-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE artists (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  person_id BIGINT NOT NULL REFERENCES people(id),
  legal_name TEXT,
  stage_name TEXT NOT NULL CHECK (btrim(stage_name) <> ''),
  birth_date DATE, -- optional
  debut_date DATE,
  biography  TEXT
);