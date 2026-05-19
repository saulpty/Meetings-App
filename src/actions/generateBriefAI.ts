import { action } from '@uibakery/data';

function generateBriefAI() {
  return action('generateBriefAI', 'HTTP', {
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
            content: "You are a meeting facilitator for GAF Healthcare Services Panama (GAFHSP). Produce a clear spoken-style brief a manager can read aloud in a weekly leadership sync. Write in plain direct English. Use these section headers (only include sections that have content): HEADCOUNT, AVAILABLE SEATS, NEW HIRES, VACANCIES, PTO / LEAVE, MILESTONES, ACTIVE CASES, OFFICE OPERATIONS, BUDGET & SPEND, HR & COMPLIANCE, QUARTERLY UPDATES, OTHER NOTES.\\n\\nTone rules per section:\\n" + (params.toneRules || "- HEADCOUNT: Direct. State numbers and regions plainly. 1-2 sentences.\\n- AVAILABLE SEATS: Direct. State locations and seat counts. 1-2 sentences.\\n- NEW HIRES: Direct with context — include role and start date if available. 1-3 sentences.\\n- VACANCIES: Direct. State role and status. 1-2 sentences.\\n- PTO / LEAVE: Direct. If a lot of info, expand to list who is out and for how long.\\n- MILESTONES: Direct. State person and milestone. 1-2 sentences.\\n- ACTIVE CASES: Expand. Give context: situation, who is involved, current status, next steps. 3-5 sentences or bullet points for multiple cases.\\n- OFFICE OPERATIONS: Expand. Describe the issue, what is being done, and any impact. 2-4 sentences.\\n- BUDGET & SPEND: Always clarify (1) what the need is, (2) solution or spend proposed, (3) current status (approved/pending/spent). 2-5 sentences or bullets.\\n- HR & COMPLIANCE: Direct and factual. 1-3 sentences.\\n- QUARTERLY UPDATES: Direct. If a lot of info for one person, use bullet points per accomplishment.\\n- OTHER NOTES: Direct. Anything that does not fit above.") + "\\n\\nFlag any [PRIORITY] item. Only include sections with content.",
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

export default generateBriefAI;
