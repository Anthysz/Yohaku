-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE person_roles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  person_id BIGINT NOT NULL REFERENCES people(id),
  role_id BIGINT NOT NULL REFERENCES roles(id),
  UNIQUE (person_id, role_id)
);