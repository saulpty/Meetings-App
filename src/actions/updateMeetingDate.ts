import { action } from '@uibakery/data';

function updateMeetingDate() {
  return action('updateMeetingDate', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meetings
      SET meeting_date = {{params.meetingDate}}, updated_at = NOW()
      WHERE id = {{params.id}}::bigint
      RETURNING id, meeting_date, status;
    `,
  });
}

export default updateMeetingDate;
