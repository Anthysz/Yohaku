-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE event_participants (
  event_id   BIGINT NOT NULL REFERENCES events(id),
  person_id  BIGINT NOT NULL REFERENCES people(id),
  role_id    BIGINT NOT NULL REFERENCES roles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  PRIMARY KEY (event_id, person_id, role_id)
);