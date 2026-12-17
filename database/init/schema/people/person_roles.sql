-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE person_roles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  person_id BIGINT REFERENCES people(id),
  role_id BIGINT REFERENCES roles(id)
);