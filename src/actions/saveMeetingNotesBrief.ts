import { action } from '@uibakery/data';

function saveMeetingNotesBrief() {
  return action('saveMeetingNotesBrief', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      UPDATE meetings
        SET notes_transcript = {{params.notesTranscript}},
            notes_brief = {{params.notesBrief}},
            notes_brief_generated_at = NOW(),
            updated_at = NOW()
        WHERE id = {{params.meetingId}}::bigint
        RETURNING id, notes_transcript, notes_brief, notes_brief_generated_at;
    `,
  });
}

export default saveMeetingNotesBrief;
