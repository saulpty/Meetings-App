import { action } from '@uibakery/data';

function deleteAgendaItem() {
  return action('deleteAgendaItem', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `DELETE FROM agenda_items WHERE id = {{params.id}}::bigint;`,
  });
}

export default deleteAgendaItem;
