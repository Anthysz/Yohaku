-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE team_members (
  team_id   BIGINT NOT NULL REFERENCES teams(id),
  person_id BIGINT NOT NULL REFERENCES people(id),
  role_id   BIGINT NOT NULL REFERENCES roles(id),
  added_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (team_id, person_id, role_id)
);