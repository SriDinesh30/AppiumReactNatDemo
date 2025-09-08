// ai/prompt.ts
export type UiControl = {
  id?: string; // testID / accessibility id (e.g. ~signUpLink)
  text?: string; // visible text (e.g. "Register")
  hint?: string; // any extra hint
};

export function buildPlanPrompt(goal: string, controls: UiControl[]) {
  const schema = `{
    "steps": [
      {
        "action": "tap" | "type" | "waitFor" | "assertText" | "pause",
        "selector": {
          "by": "id" | "text",
          "value": "string"
        },
        "text": "string (only for 'type')",
        "timeoutMs": "number (optional, default 15000)"
      }
    ]
  }`;

  return [
    {
      role: 'system' as const,
      content:
        'You are a test planner for a React Native app automated by WebdriverIO. ' +
        `You must output a STRICT JSON object that matches this schema:\n${schema}\n\n` +
        'Rules:\n' +
        '- Use only the provided controls.\n' +
        '- Prefer selectors by testID (id) if available.\n' +
        '- Never add commentary, only valid JSON.\n' +
        '- Keep steps minimal to achieve the goal.\n',
    },
    {
      role: 'user' as const,
      content:
        `Goal: ${goal}\n\n` +
        'Available Controls:\n' +
        controls
          .map(
            (c, i) =>
              `${i + 1}. id=${c.id ?? '-'} text=${c.text ?? '-'} ${
                c.hint ? `hint=${c.hint}` : ''
              }`,
          )
          .join('\n'),
    },
  ];
}
