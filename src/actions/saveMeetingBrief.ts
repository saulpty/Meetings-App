import { action } from '@uibakery/data';

function saveMeetingBrief() {
  return action('saveMeetingBrief', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meetings
        SET brief = {{params.brief}},
            transcript = {{params.transcript}},
            brief_generated_at = NOW(),
            updated_at = NOW()
        WHERE id = {{params.meetingId}}::bigint
        RETURNING id, brief, transcript, brief_generated_at;
    `,
  });
}

export default saveMeetingBrief;
