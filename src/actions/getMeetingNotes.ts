import { action } from '@uibakery/data';

function getMeetingNotes() {
  return action('getMeetingNotes', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT id, meeting_id, section, content, order_index, created_at, updated_at
        FROM meeting_notes
        WHERE meeting_id = {{params.meetingId}}::bigint
        ORDER BY order_index ASC, id ASC;
    `,
  });
}

export default getMeetingNotes;
