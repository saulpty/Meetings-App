import { action } from '@uibakery/data';

function getMeetings() {
  return action('getMeetings', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `SELECT * FROM meetings ORDER BY meeting_date DESC;`,
  });
}

export default getMeetings;
