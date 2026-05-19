import { action } from '@uibakery/data';

function parseTranscriptAI() {
  return action('parseTranscriptAI', 'HTTP', {
    datasourceName: 'OPENAI',
    options: {
      method: 'POST',
      url: '/chat/completions',
      headers: { 'Content-Type': 'application/json' },
      bodyType: 'raw',
      body: `{{JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: "You are a post-meeting analyst for GAFHSP leadership meetings. The presenter (Saul) already presented the pre-meeting agenda. Your job is to extract what came OUT of the conversation — responses, commitments, decisions, clarifications, and action items from ALL participants.\\n\\nFocus on:\\n1. What each non-presenter participant (Marcela, Jesse, Tim, Jessica, or anyone else) said, agreed to, or committed to.\\n2. Any exchange where someone responded to a topic and a follow-up or decision was made — connect the dots and write it as one item (e.g. 'Saul raised X, Marcela committed to Y by Z date').\\n3. Any new information, clarifications, or concerns raised by anyone.\\n4. Anything that needs to be done or followed up before the next meeting — clearly state WHO is responsible.\\n5. If Saul himself made a commitment or decision, include that too.\\n\\nDO NOT just repeat what was presented in the agenda. Extract the VALUE that came from the discussion.\\n\\nFor each item, always start the content with the responsible person's first name (e.g. 'Marcela will arrange training for Giselle on the financial assistant process.') or attribute the point clearly (e.g. 'Jesse confirmed that...').\\n\\nAssign each item to the most relevant section key: headcount, available_seats, new_hires, vacancies, pto_leave, milestones, personnel_active_cases, office_operations, budget_spend, hr_compliance, quarterly_tim, quarterly_saul, quarterly_marcela, quarterly_arelis, other.\\n\\nReturn ONLY valid JSON: {items: [{section: string, content: string, is_priority: boolean}]}. Mark is_priority true if the item is urgent, a blocker, or was flagged as important during the meeting.",
          },
          {
            role: "user",
            content: params.transcript,
          }
        ]
      })}}`,
    },
  });
}

export default parseTranscriptAI;
