-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE song_genres (
  song_id BIGINT NOT NULL REFERENCES songs(id),
  genre_id BIGINT NOT NULL REFERENCES genres(id),

  PRIMARY KEY (song_id, genre_id)
);