/* eslint-disable @typescript-eslint/no-shadow */
import {driver, $} from '@wdio/globals';
import {aiChat} from '../../ai/client';
import {isAndroid} from './appActionHelpers';

const isIOS = (driver as any).isIOS;

type AILocator =
  | {by: 'accessibilityId'; value: string}
  | {by: 'resourceId'; value: string}
  | {by: 'text' | 'textContains'; value: string}
  | {by: 'predicate'; value: string}
  | {by: 'classChain'; value: string};
type AIAnswer = {locator: AILocator};

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const i = text.indexOf('{');
  if (i >= 0) {
    const s = text.slice(i);
    const j = s.lastIndexOf('}');
    if (j > 0) {
      return s.slice(0, j + 1).trim();
    }
  }
  return text.trim();
}
function toSel(loc: AILocator) {
  switch (loc.by) {
    case 'accessibilityId':
      return `~${loc.value}`;
    case 'resourceId':
      return `id=${loc.value}`;
    case 'text':
      return `android=new UiSelector().text("${loc.value}")`;
    case 'textContains':
      return `android=new UiSelector().textContains("${loc.value}")`;
    case 'predicate':
      return `-ios predicate string:${loc.value}`;
    case 'classChain':
      return `-ios class chain:${loc.value}`;
    default:
      throw new Error(`Unsupported by: ${(loc as any).by}`);
  }
}

export async function aiPick(
  purpose: string,
  hints: string[] = [],
  timeoutMs = 10000,
) {
  const start = Date.now();
  let lastErr: any;
  while (Date.now() - start < timeoutMs) {
    const xml = await driver.getPageSource();
    const schema = isAndroid
      ? '{"locator":{"by":"accessibilityId"|"resourceId"|"text"|"textContains","value":"..."}}'
      : '{"locator":{"by":"accessibilityId"|"predicate"|"classChain","value":"..."}}';

    const sys = 'You are a mobile testing assistant. Return ONLY valid JSON.';
    const usr = [
      isAndroid
        ? 'We are testing an ANDROID React Native app via Appium (UiAutomator2).'
        : 'We are testing an IOS React Native app via Appium (XCUITest).',
      `Goal: select an element that best matches: ${purpose}.`,
      ...(hints.length ? [`Hints: ${hints.join(' ')}`] : []),
      'Current UI hierarchy (XML, truncated):',
      xml.substring(0, 20000),
      'Return ONLY this JSON:',
      schema,
    ].join('\n');

    const raw = await aiChat([
      {role: 'system', content: sys},
      {role: 'user', content: usr},
    ]);
    try {
      const parsed = JSON.parse(extractJson(raw)) as AIAnswer;
      const loc = parsed?.locator;
      if (!loc?.by || !loc?.value) {
        throw new Error('Bad locator JSON');
      }
      const el = await $(toSel(loc));
      if (await el.isExisting()) {
        return el;
      }
      lastErr = new Error(`Locator exists=false for ${JSON.stringify(loc)}`);
    } catch (e) {
      lastErr = e;
    }
    await driver.pause(150);
  }
  throw lastErr || new Error(`AI failed for: ${purpose}`);
}

function toWdioSelector(loc: AILocator) {
  switch (loc.by) {
    case 'accessibilityId':
      return `~${loc.value}`;
    case 'resourceId':
      return `id=${loc.value}`;
    case 'text':
      return `android=new UiSelector().text("${loc.value}")`;
    case 'textContains':
      return `android=new UiSelector().textContains("${loc.value}")`;
    case 'predicate':
      return `-ios predicate string:${loc.value}`;
    case 'classChain':
      return `-ios class chain:${loc.value}`;
    default:
      throw new Error(`Unsupported by: ${(loc as any).by}`);
  }
}

function normalizeLocator(loc: AILocator): AILocator {
  if (isAndroid && loc.by === 'resourceId') {
    if (!/^[\w.]+:id\//.test(loc.value)) {
      return {by: 'accessibilityId', value: loc.value};
    }
  }
  // iOS: sometimes model returns text selectors — we don’t allow those here
  if (isIOS && (loc.by === 'text' || loc.by === 'textContains')) {
    return loc.by === 'text'
      ? {
          by: 'predicate',
          value: `type == "XCUIElementTypeStaticText" AND name == "${loc.value}"`,
        }
      : {
          by: 'predicate',
          value:
            'type == "XCUIElementTypeStaticText" AND ' +
            `(name CONTAINS[c] "${loc.value}" OR label CONTAINS[c] "${loc.value}" OR value CONTAINS[c] "${loc.value}")`,
        };
  }
  return loc;
}

export async function aiPickOllama(
  purpose: string,
  contextHints: string[] = [],
  timeoutMs = 12000,
) {
  const start = Date.now();
  let lastErr: any;

  while (Date.now() - start < timeoutMs) {
    const xml = await driver.getPageSource();

    const platformLine = isAndroid
      ? 'We are testing an ANDROID React Native app via Appium (UiAutomator2).'
      : 'We are testing an IOS React Native app via Appium (XCUITest).';

    // Strongly bias toward testIDs
    const extraRules = isAndroid
      ? [
          '- Prefer accessibility ids (React Native testID).',
          '- Only use resource-id when it includes the full package prefix (e.g. "com.app:id/…").',
          '- If you see names like "usernameInput" or "loginButton", those are accessibility ids.',
          '- Avoid returning raw text unless it is actually a visible label we intend to tap.',
        ]
      : [
          '- Prefer accessibility ids (React Native testID).',
          '- You may use iOS NSPredicate or Class Chain.',
        ];

    const schema = isAndroid
      ? '{"locator":{"by":"accessibilityId"|"resourceId"|"text"|"textContains","value":"..."}}'
      : '{"locator":{"by":"accessibilityId"|"predicate"|"classChain","value":"..."}}';

    const sys = 'You are a mobile testing assistant. Return ONLY valid JSON.';
    const usr = [
      platformLine,
      `Goal: select an element that best matches: ${purpose}.`,
      ...(contextHints.length ? [`Hints: ${contextHints.join(' ')}`] : []),
      'Current UI hierarchy (XML, truncated):',
      xml.slice(0, 20000),
      'Rules:',
      ...extraRules,
      'Return ONLY this JSON:',
      schema,
    ].join('\n');
    const raw = await aiChat([
      {role: 'system', content: sys},
      {role: 'user', content: usr},
    ]);

    try {
      const parsed = JSON.parse(extractJson(raw)) as AIAnswer;
      let loc = parsed?.locator;
      if (!loc?.by || !loc?.value) {
        throw new Error('Bad locator JSON');
      }

      // normalize common model errors
      loc = normalizeLocator(loc);

      // try returned selector
      let el = await $(toWdioSelector(loc));
      if (await el.isExisting()) {
        return el;
      }

      // Android fallback: if model insisted on resource-id, also try accessibility id
      if (isAndroid && loc.by === 'resourceId') {
        const maybeId = await $(`~${loc.value.replace(/^[^/]+:id\//, '')}`);
        if (await maybeId.isExisting()) {
          return maybeId;
        }
      }

      lastErr = new Error(`Locator exists=false for ${JSON.stringify(loc)}`);
    } catch (e) {
      lastErr = e;
    }

    await driver.pause(150);
  }

  throw lastErr || new Error(`AI failed to identify: ${purpose}`);
}
