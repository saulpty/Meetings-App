import { action } from '@uibakery/data';

function draftEmailAI() {
  return action('draftEmailAI', 'HTTP', {
    datasourceName: 'OPENAI',
    options: {
      method: 'POST',
      url: '/chat/completions',
      headers: { 'Content-Type': 'application/json' },
      bodyType: 'raw',
      body: `{{JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.5,
        messages: [
          {
            role: "system",
            content: "You are an executive assistant for Saul Fallembaum, Managing Director at GAF Healthcare Services Panama (GAFHSP). Draft professional, clear, and appropriately toned emails based on meeting outcomes. Always include a subject line at the top in the format 'Subject: ...' followed by a blank line, then the email body. Sign off as Saul Fallembaum, Managing Director, GAFHSP.",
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

export default draftEmailAI;
