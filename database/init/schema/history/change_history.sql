-- SPDX-License-Identifier: MPL-2.0
CREATE TABLE change_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (
    action IN ('INSERT', 'UPDATE', 'DELETE', 'RESTORE')
  ),
  old_data JSONB,
  new_data JSONB,
  changed_by BIGINT NOT NULL REFERENCES people(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reason TEXT,
  restored_from BIGINT REFERENCES change_history(id)
);