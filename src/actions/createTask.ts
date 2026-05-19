import { action } from '@uibakery/data';

function createTask() {
  return action('createTask', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO tasks (meeting_id, title, owner, due_date, status)
        VALUES (
          {{params.meetingId}}::bigint,
          {{params.title}},
          {{params.owner}},
          NULLIF({{params.dueDate}}, '')::date,
          'open'
        )
        RETURNING *;
    `,
  });
}

export default createTask;
