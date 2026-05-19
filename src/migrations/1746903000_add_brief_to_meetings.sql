-- Add brief and transcript columns to meetings table
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS brief TEXT NOT NULL DEFAULT '';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS transcript TEXT NOT NULL DEFAULT '';
