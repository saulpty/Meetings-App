import { action } from '@uibakery/data';

function getAgendaItems() {
  return action('getAgendaItems', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT * FROM agenda_items
        WHERE meeting_id = {{params.meetingId}}::bigint
        ORDER BY section, is_priority DESC, order_index, id;
    `,
  });
}

export default getAgendaItems;
