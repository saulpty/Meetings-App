import { action } from '@uibakery/data';

function lockMeeting() {
  return action('lockMeeting', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meetings
      SET status = 'past', updated_at = NOW()
      WHERE id = {{params.id}}::bigint
      RETURNING id, meeting_date, status;
    `,
  });
}

export default lockMeeting;
