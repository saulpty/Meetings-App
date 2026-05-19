import { action } from '@uibakery/data';

function getAllTasks() {
  return action('getAllTasks', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT
        t.*,
        m.meeting_date,
        (SELECT COUNT(*) FROM task_comments WHERE task_id = t.id)::int AS comment_count
      FROM tasks t
      JOIN meetings m ON m.id = t.meeting_id
      ORDER BY t.created_at DESC;
    `,
  });
}

export default getAllTasks;
