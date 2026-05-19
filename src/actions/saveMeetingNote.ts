import { action } from '@uibakery/data';

function saveMeetingNote() {
  return action('saveMeetingNote', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO meeting_notes (meeting_id, section, content, order_index)
        VALUES ({{params.meetingId}}::bigint, {{params.section}}, {{params.content}}, {{params.orderIndex}}::int)
        RETURNING *;
    `,
  });
}

export default saveMeetingNote;
