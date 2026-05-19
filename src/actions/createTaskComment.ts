import { action } from '@uibakery/data';

function createTaskComment() {
  return action('createTaskComment', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO task_comments (task_id, author, comment_text)
        VALUES ({{params.taskId}}::bigint, {{params.author}}, {{params.commentText}})
        RETURNING *;
    `,
  });
}

export default createTaskComment;
