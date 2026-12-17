-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE release_tracks (
  release_id BIGINT NOT NULL REFERENCES releases(id),
  song_id BIGINT NOT NULL REFERENCES songs(id),
  notes TEXT,
  cover_url TEXT,
  disc_number INTEGER NOT NULL DEFAULT 1 CHECK (disc_number > 0),
  track_number INTEGER NOT NULL CHECK (track_number > 0),

  PRIMARY KEY (release_id, disc_number, track_number)
);