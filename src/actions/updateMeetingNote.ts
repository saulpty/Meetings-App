import { action } from '@uibakery/data';

function updateMeetingNote() {
  return action('updateMeetingNote', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meeting_notes
        SET section = {{params.section}},
            content = {{params.content}},
            updated_at = NOW()
        WHERE id = {{params.id}}::bigint
        RETURNING *;
    `,
  });
}

export default updateMeetingNote;
