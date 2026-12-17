-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE team_members (
  team_id BIGINT NOT NULL REFERENCES teams(id),
  person_id BIGINT NOT NULL REFERENCES people(id),
  role TEXT NOT NULL CHECK(btrim(role) <> ''),
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (team_id, person_id, role)
);