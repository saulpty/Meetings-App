import { action } from '@uibakery/data';

function getMeetingBrief() {
  return action('getMeetingBrief', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT id, brief, transcript, notes_brief, notes_transcript, brief_generated_at, notes_brief_generated_at
        FROM meetings
        WHERE id = {{params.meetingId}}::bigint;
    `,
  });
}

export default getMeetingBrief;
