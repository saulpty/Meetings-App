import { action } from '@uibakery/data';

function getTasks() {
  return action('getTasks', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT * FROM tasks
        WHERE meeting_id = {{params.meetingId}}::bigint
        ORDER BY created_at ASC;
    `,
  });
}

export default getTasks;
