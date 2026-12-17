-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE releases (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL CHECK (btrim(title) <> ''),
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cover_url TEXT CHECK (btrim(cover_url) <> ''),
  description TEXT,
  notes TEXT,
  release_configurations_id BIGINT REFERENCES release_configurations(id)
);