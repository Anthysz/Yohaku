-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      TEXT NOT NULL CHECK (btrim(name) <> ''),
  description TEXT,
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  location   TEXT        NOT NULL CHECK (btrim(location) <> ''),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status_id  BIGINT NOT NULL REFERENCES event_status(id),

  CHECK (starts_at < ends_at)
);