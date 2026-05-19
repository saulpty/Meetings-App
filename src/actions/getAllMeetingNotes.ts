import { action } from '@uibakery/data';

function getAllMeetingNotes() {
  return action('getAllMeetingNotes', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      SELECT mn.id, mn.meeting_id, mn.section, mn.content, mn.order_index,
             m.meeting_date, m.status
        FROM meeting_notes mn
        JOIN meetings m ON m.id = mn.meeting_id
        WHERE m.status = 'past'
        ORDER BY m.meeting_date DESC, mn.order_index ASC, mn.id ASC;
    `,
  });
}

export default getAllMeetingNotes;
