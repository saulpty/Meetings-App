import { action } from '@uibakery/data';

function updateAgendaItem() {
  return action('updateAgendaItem', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE agenda_items
        SET content = {{params.content}},
            is_priority = {{params.isPriority}}::boolean,
            updated_at = NOW()
        WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default updateAgendaItem;
