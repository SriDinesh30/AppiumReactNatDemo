// ai/runner.ts
import {aiChat} from './client';

function extractJson(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fence?.[1]) {
    return fence[1].trim();
  }
  const brace = text.indexOf('{');
  if (brace >= 0) {
    const slice = text.slice(brace);
    const last = slice.lastIndexOf('}');
    if (last > 0) {
      return slice.slice(0, last + 1).trim();
    }
  }
  return text.trim();
}

export function parsePlan(raw: string) {
  const cleaned = extractJson(raw);
  return JSON.parse(cleaned);
}

type Step = {
  action: 'tap' | 'type' | 'waitFor' | 'assertText' | 'pause';
  selector?: {by: 'id' | 'text'; value: string};
  text?: string;
  timeoutMs?: number;
};

function sanitizePlan(steps: Step[]): Step[] {
  const out: Step[] = [];
  for (const s of steps) {
    // Drop any tap on alert title
    if (
      s.action === 'tap' &&
      s.selector?.by === 'id' &&
      s.selector.value === 'android:id/alertTitle'
    ) {
      continue;
    }
    out.push(s);
  }

  // Optional: if we see a registerButton tap, make sure we wait for the dialog then tap OK
  for (let i = 0; i < out.length; i++) {
    const s = out[i];
    if (
      s.action === 'tap' &&
      s.selector?.by === 'id' &&
      s.selector.value === 'registerButton'
    ) {
      // ensure there is a wait for the alert title and a tap OK soon after
      const hasWaitForAlert = out
        .slice(i + 1, i + 4)
        .some(
          x =>
            x.action === 'waitFor' &&
            x.selector?.by === 'id' &&
            x.selector.value === 'android:id/alertTitle',
        );
      const hasTapOk = out
        .slice(i + 1, i + 6)
        .some(
          x =>
            x.action === 'tap' &&
            x.selector?.by === 'id' &&
            x.selector.value === 'android:id/button1',
        );
      if (!hasWaitForAlert) {
        out.splice(i + 1, 0, {
          action: 'waitFor',
          selector: {by: 'id', value: 'android:id/alertTitle'},
          timeoutMs: 15000,
        });
      }
      if (!hasTapOk) {
        out.splice(i + 2, 0, {
          action: 'tap',
          selector: {by: 'id', value: 'android:id/button1'},
        });
      }
      i += 2;
    }
  }

  return out;
}

export async function runAiPlan(
  messages: {role: 'system' | 'user' | 'assistant'; content: string}[],
) {
  const raw = await aiChat(messages);
  let plan = parsePlan(raw);
  if (!plan?.steps) {
    throw new Error(`AI failed to return a valid plan. Got:\n${raw}`);
  }
  plan.steps = sanitizePlan(plan.steps);
  return plan;
}
