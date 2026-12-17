-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE song_artists (
  person_id BIGINT NOT NULL REFERENCES people(id),
  role BIGINT NOT NULL REFERENCES roles(id),
  song_id BIGINT NOT NULL REFERENCES songs(id),
  
  PRIMARY KEY (person_id, role, song_id)
);