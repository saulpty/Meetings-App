import { action } from '@uibakery/data';

function getTaskComments() {
  return action('getTaskComments', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT * FROM task_comments
        WHERE task_id = {{params.taskId}}::bigint
        ORDER BY created_at ASC;
    `,
  });
}

export default getTaskComments;
