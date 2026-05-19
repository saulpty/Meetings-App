# Panama SYNC — Post-Meeting Notes & Meeting Mode

## Sub-tasks

[x] 1. Migration: add meeting_notes table + notes_brief/notes_transcript/brief_generated_at columns to meetings
[x] 2. Create SQL actions: getMeetingNotes, saveMeetingNote, updateMeetingNote, deleteMeetingNote, saveMeetingNotesBrief
[x] 3. Create HTTP actions: parseTranscriptAI, generateNotesBriefAI
[x] 4. Build MeetingNotesPanel component (transcript paste → parsed items with section dropdowns → notes brief)
[x] 5. Build MeetingModeModal component (fullscreen reading view)
[x] 6. Add brief_generated_at timestamp to MeetingBriefPanel and wire MeetingModeModal
[x] 7. Wire MeetingNotesPanel into UpcomingMeetingPane, PreviousMeetingPane, PastMeetingDetail
[x] 8. Lint and fix
