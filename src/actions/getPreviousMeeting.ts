import { action } from '@uibakery/data';

function getPreviousMeeting() {
  return action('getPreviousMeeting', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `SELECT * FROM meetings WHERE status = 'past' ORDER BY meeting_date DESC LIMIT 1;`,
  });
}

export default getPreviousMeeting;
