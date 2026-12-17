-- SPDX-License-Identifier: MPL-2.0
--
-- Database Schema Initialization
--
-- Initializes the PostgreSQL database schema in dependency order.
-- All operations are executed within a single transaction.
-- Requires the PostgreSQL psql client.

\set ON_ERROR_STOP on

BEGIN;

-- People
\ir ./schema/people/people.sql
\ir ./schema/people/artists.sql
\ir ./schema/people/staff.sql
\ir ./schema/people/roles.sql
\ir ./schema/people/person_roles.sql

-- Teams
\ir ./schema/teams/teams.sql
\ir ./schema/teams/team_members.sql

-- Calendar
\ir ./schema/calendar/event_status.sql
\ir ./schema/calendar/events.sql
\ir ./schema/calendar/event_participants.sql

-- Music
\ir ./schema/music/genres.sql
\ir ./schema/music/songs.sql
\ir ./schema/music/release_configurations.sql
\ir ./schema/music/releases.sql
\ir ./schema/music/release_tracks.sql
\ir ./schema/music/song_artists.sql
\ir ./schema/music/song_genres.sql

\ir ./schema/history/change_history.sql

COMMIT;
