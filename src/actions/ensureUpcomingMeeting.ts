import { action } from '@uibakery/data';

function ensureUpcomingMeeting() {
  return action('ensureUpcomingMeeting', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO meetings (meeting_date, status)
        SELECT
          -- Next Thursday strictly after the latest existing meeting date
          (
            SELECT (MAX(meeting_date) + INTERVAL '1 day')
                   + (((4 - EXTRACT(DOW FROM MAX(meeting_date) + INTERVAL '1 day')::int) + 7) % 7) * INTERVAL '1 day'
            FROM meetings
          )::date,
          'upcoming'
        WHERE NOT EXISTS (
          SELECT 1 FROM meetings WHERE status = 'upcoming'
        );
    `,
  });
}

export default ensureUpcomingMeeting;
