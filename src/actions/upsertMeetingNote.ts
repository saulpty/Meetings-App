import { action } from '@uibakery/data';

function upsertMeetingNote() {
  return action('upsertMeetingNote', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO meeting_notes (meeting_id, section, content, order_index)
        VALUES ({{params.meetingId}}::bigint, {{params.section}}, {{params.content}}, {{params.orderIndex}}::int)
        ON CONFLICT (id) DO UPDATE
          SET section = EXCLUDED.section,
              content = EXCLUDED.content,
              order_index = EXCLUDED.order_index,
              updated_at = NOW()
        RETURNING *;
    `,
  });
}

export default upsertMeetingNote;
