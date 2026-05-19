import { action } from '@uibakery/data';

function generateNotesBriefAI() {
  return action('generateNotesBriefAI', 'HTTP', {
    datasourceName: 'OPENAI',
    options: {
      method: 'POST',
      url: '/chat/completions',
      headers: { 'Content-Type': 'application/json' },
      bodyType: 'raw',
      body: `{{JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: "You are a post-meeting summariser for GAFHSP. You are given notes extracted from a meeting transcript — these are commitments, decisions, responses, and action items that came out of the discussion (not the pre-meeting agenda). Write a spoken-style follow-up brief that Saul can read at the start of the NEXT meeting to recap what was decided and what is pending.\\n\\nUse these section headers (only include sections with content): HEADCOUNT, AVAILABLE SEATS, NEW HIRES, VACANCIES, PTO / LEAVE, MILESTONES, ACTIVE CASES, OFFICE OPERATIONS, BUDGET & SPEND, HR & COMPLIANCE, QUARTERLY UPDATES, OTHER NOTES.\\n\\nTone rules per section:\\n" + (params.toneRules || "- HEADCOUNT: Direct. Any changes discussed or confirmed. 1-2 sentences.\\n- AVAILABLE SEATS: Direct. 1-2 sentences.\\n- NEW HIRES: Direct with context — role, start date, who confirmed. 1-3 sentences.\\n- VACANCIES: Direct. Status update and next steps with owner. 1-2 sentences.\\n- PTO / LEAVE: Direct. Who was flagged, any coverage decisions made.\\n- MILESTONES: Direct. Who confirmed what. 1-2 sentences.\\n- ACTIVE CASES: Expand. For each case: what was discussed, what was decided, who owns the follow-up, and by when if stated. Bullet points for multiple cases.\\n- OFFICE OPERATIONS: Expand. What decision was made, who owns it, next steps. 2-4 sentences.\\n- BUDGET & SPEND: Always include: (1) what was requested, (2) who needs to approve or act, (3) current status. Bullet points if multiple items.\\n- HR & COMPLIANCE: Direct. Decision or action item with owner. 1-3 sentences.\\n- QUARTERLY UPDATES: Direct. What each person committed to or confirmed. Bullet points per person if multiple items.\\n- OTHER NOTES: Direct. Include anything that does not fit the sections above.") + "\\n\\nAlways name the person responsible. Flag [PRIORITY] items. Write in plain direct English.",
          },
          {
            role: "user",
            content: params.prompt,
          }
        ]
      })}}`,
    },
  });
}

export default generateNotesBriefAI;
