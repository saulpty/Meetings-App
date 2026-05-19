-- Add post-meeting notes table and extend meetings with notes brief fields
CREATE TABLE meeting_notes (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  section TEXT NOT NULL DEFAULT 'other',
  content TEXT NOT NULL DEFAULT '',
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meeting_notes_meeting_id ON meeting_notes (meeting_id);

ALTER TABLE meetings
  ADD COLUMN IF NOT EXISTS notes_transcript TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS notes_brief TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS brief_generated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS notes_brief_generated_at TIMESTAMPTZ;
