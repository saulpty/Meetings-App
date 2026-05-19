import { action } from '@uibakery/data';

function upsertAgendaItem() {
  return action('upsertAgendaItem', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO agenda_items (meeting_id, section, content, order_index)
        VALUES ({{params.meetingId}}::bigint, {{params.section}}, {{params.content}}, {{params.orderIndex}}::int)
        ON CONFLICT (id) DO NOTHING
        RETURNING *;
    `,
  });
}

export default upsertAgendaItem;
