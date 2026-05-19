import { action } from '@uibakery/data';

function deleteMeetingNote() {
  return action('deleteMeetingNote', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      DELETE FROM meeting_notes WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default deleteMeetingNote;
