import { action } from '@uibakery/data';

function updateTaskStatus() {
  return action('updateTaskStatus', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE tasks
        SET status = {{params.status}}, updated_at = NOW()
        WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default updateTaskStatus;
