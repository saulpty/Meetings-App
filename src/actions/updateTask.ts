import { action } from '@uibakery/data';

function updateTask() {
  return action('updateTask', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE tasks
        SET
          title = {{params.title}},
          owner = {{params.owner}},
          due_date = NULLIF({{params.dueDate}}, '')::date,
          status = {{params.status}},
          updated_at = NOW()
        WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default updateTask;
