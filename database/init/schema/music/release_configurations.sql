-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE release_configurations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  release_type TEXT NOT NULL CHECK (btrim(release_type) <> ''), -- Single, EP, Album
  edition TEXT NOT NULL DEFAULT 'Standard' CHECK (btrim(edition) <> ''), -- Limited, Standard
  distribution_restriction TEXT NOT NULL CHECK (btrim(distribution_restriction) <> ''), -- Public, Fanclub, Live only, etc
  media_format TEXT NOT NULL CHECK(btrim(media_format) <> ''), -- CD, Digital, 

  UNIQUE (release_type, edition, distribution_restriction, media_format)
);