import { action } from '@uibakery/data';

function globalSearch() {
  return action('globalSearch', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT 'agenda' AS type, ai.content AS snippet, m.id AS meeting_id, m.meeting_date
      FROM agenda_items ai
      JOIN meetings m ON m.id = ai.meeting_id
      WHERE ai.content ILIKE {{ '%' + params.query + '%' }}

      UNION ALL

      SELECT 'task' AS type, t.title AS snippet, m.id AS meeting_id, m.meeting_date
      FROM tasks t
      JOIN meetings m ON m.id = t.meeting_id
      WHERE t.title ILIKE {{ '%' + params.query + '%' }}

      UNION ALL

      SELECT 'comment' AS type, tc.comment_text AS snippet, m.id AS meeting_id, m.meeting_date
      FROM task_comments tc
      JOIN tasks t ON t.id = tc.task_id
      JOIN meetings m ON m.id = t.meeting_id
      WHERE tc.comment_text ILIKE {{ '%' + params.query + '%' }}

      ORDER BY meeting_date DESC
      LIMIT 50;
    `,
  });
}

export default globalSearch;
