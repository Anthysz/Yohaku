// SPDX-License-Identifier: MPL-2.0

import pool from "../database";

interface EventRow {
  id: string;
  name: string;
  description: string | null;
  location: string;
  starts_at: Date;
  ends_at: Date;
  status: string;
}

export async function getEvents() {
  const result = await pool.query(`
    SELECT
      e.id,
      e.name,
      e.starts_at,
      e.ends_at
    FROM events AS e
    ORDER BY e.starts_at ASC;
  `);

  return result.rows;
}