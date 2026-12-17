-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE songs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK(btrim(name) <> ''),
  description TEXT NOT NULL CHECK(btrim(description) <> ''),
  produced_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  public_release TIMESTAMPTZ,
  additional_notes TEXT CHECK (btrim(additional_notes) <> '')
);