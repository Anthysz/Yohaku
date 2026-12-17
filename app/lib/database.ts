// SPDX-License-Identifier: MPL-2.0

import { Pool } from "pg";

// Local defaults match database/compose.yaml.
const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: "127.0.0.1",
        port: 5432,
        user: "admin",
        password: process.env.POSTGRES_PASSWORD,
        database: "schedule",
      }
);

export default pool;
