import { action } from '@uibakery/data';

function getUpcomingMeeting() {
  return action('getUpcomingMeeting', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `SELECT * FROM meetings WHERE status = 'upcoming' ORDER BY meeting_date ASC LIMIT 1;`,
  });
}

export default getUpcomingMeeting;
