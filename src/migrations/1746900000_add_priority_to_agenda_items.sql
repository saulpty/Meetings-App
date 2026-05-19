-- Add priority flag to agenda_items so items can be marked high-priority and sorted to top
ALTER TABLE agenda_items ADD COLUMN IF NOT EXISTS is_priority BOOLEAN NOT NULL DEFAULT FALSE;
