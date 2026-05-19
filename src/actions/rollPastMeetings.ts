import { action } from '@uibakery/data';

function rollPastMeetings() {
  return action('rollPastMeetings', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meetings
        SET status = 'past', updated_at = NOW()
        WHERE status = 'upcoming'
          AND meeting_date < CURRENT_DATE;
    `,
  });
}

export default rollPastMeetings;
