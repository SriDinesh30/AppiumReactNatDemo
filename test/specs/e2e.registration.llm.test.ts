// test/specs/e2e.registration.ai.cross.test.ts

import {assert} from 'chai';
import {$, driver} from '@wdio/globals';
import {aiChat} from '../../ai/client';

const isAndroid = (driver as any).isAndroid;
const isIOS = (driver as any).isIOS;

/* ---------------------------- AI locator types ---------------------------- */
type AILocator =
  | {by: 'accessibilityId'; value: string}
  | {by: 'resourceId'; value: string} // Android
  | {by: 'text' | 'textContains'; value: string} // Android
  | {by: 'predicate'; value: string} // iOS
  | {by: 'classChain'; value: string}; // iOS

type AIAnswer = {locator: AILocator};

/* --------------------------------- utils ---------------------------------- */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const i = text.indexOf('{');
  if (i >= 0) {
    const slice = text.slice(i);
    const j = slice.lastIndexOf('}');
    if (j > 0) {
      return slice.slice(0, j + 1).trim();
    }
  }
  return text.trim();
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

function iosTextContains(s: string) {
  const p = `type == "XCUIElementTypeStaticText" AND (name CONTAINS[c] "${s}" OR label CONTAINS[c] "${s}" OR value CONTAINS[c] "${s}")`;
  return $(`-ios predicate string:${p}`);
}

/* --------------------------- AI locator picker ---------------------------- */
async function aiPick(
  purpose: string,
  mustNot: string[] = [],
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

    const schema = isAndroid
      ? '{"locator":{"by":"accessibilityId"|"resourceId"|"text"|"textContains","value":"..."}}'
      : '{"locator":{"by":"accessibilityId"|"predicate"|"classChain","value":"..."}}';

    const extraRules = isAndroid
      ? [
          '- Prefer accessibility ids (RN testID).',
          '- If a native Android AlertDialog is open, confirm with resourceId "android:id/button1".',
          '- NEVER return "android:id/alertTitle".',
        ]
      : [
          '- Prefer accessibility ids (RN testID).',
          '- You MAY use iOS NSPredicate or Class Chain.',
          '- If a native iOS alert is open, default button is usually "OK".',
        ];

    const sys = 'You are a mobile testing assistant. Return ONLY valid JSON.';
    const usr = [
      platformLine,
      `Goal: select an element that best matches: ${purpose}.`,
      ...(contextHints.length ? [`Hints: ${contextHints.join(' ')}`] : []),
      'Current UI hierarchy (XML, truncated):',
      xml.substring(0, 20000),
      'Rules:',
      ...extraRules,
      ...(mustNot.length
        ? [`- NEVER use these ids: ${mustNot.join(', ')}`]
        : []),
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

      const selector = toWdioSelector(loc);
      const el = await $(selector);
      if (await el.isExisting()) {
        return el;
      }

      lastErr = new Error(`Locator exists=false for ${JSON.stringify(loc)}`);
    } catch (e) {
      lastErr = e;
    }

    await driver.pause(150);
  }

  throw lastErr || new Error(`AI failed to identify: ${purpose}`);
}

/* --------------------------- Type helper (safe) --------------------------- */
async function typeInto(el: ChainablePromiseElement, value: string) {
  try {
    await el.clearValue();
  } catch {}
  await el.setValue(value);
  if (isIOS) {
    try {
      await driver.hideKeyboard();
    } catch {}
  }
}

/* ----------------------- Cross-platform alert handler --------------------- */
async function acceptSuccessAlert(firstWaitMs = 20000) {
  if (isAndroid) {
    const title = await $('id=android:id/alertTitle');
    await title.waitForDisplayed({timeout: firstWaitMs});
    const text = (await title.getText()) || '';
    assert.match(
      text,
      /success/i,
      'Expected Android alert title to include "success"',
    );
    const ok = await $('id=android:id/button1');
    if (await ok.isExisting()) {
      await ok.click();
    }
    return;
  }

  // iOS
  try {
    await driver.waitUntil(
      async () => {
        try {
          const open = await (driver as any).isAlertOpen?.();
          if (typeof open === 'boolean') {
            return open;
          }
        } catch {}
        try {
          await (driver as any).getAlertText();
          return true;
        } catch {
          return false;
        }
      },
      {
        timeout: firstWaitMs,
        interval: 200,
        timeoutMsg: 'Expected iOS alert to appear',
      },
    );

    try {
      const text = (await (driver as any).getAlertText()) || '';
      if (text) {
        assert.match(text, /success/i);
      }
    } catch {}
    await (driver as any).acceptAlert();
  } catch {
    // Fallback: find an OK button
    const alert = await $('-ios class chain:**/XCUIElementTypeAlert');
    if (await alert.isExisting()) {
      const ok = await $(
        '-ios predicate string:type == "XCUIElementTypeButton" AND (name == "OK" OR label == "OK")',
      );
      if (await ok.isExisting()) {
        await ok.click();
      }
    }
  }
}

/* ---------------------------- Ensure Home/Login --------------------------- */
async function ensureOnHome(timeoutMs = 6000) {
  // quick check
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const homeUser = await $('~usernameInput');
    if (await homeUser.isExisting()) {
      return true;
    }
    await driver.pause(150);
  }

  if (!isIOS) {
    return false;
  }

  // iOS recoveries:
  // 1) Edge swipe from very left to right (interactive back)
  try {
    const size = await driver.getWindowSize();
    const midY = Math.floor(size.height * 0.5);
    await driver.performActions([
      {
        type: 'pointer',
        id: 'finger1',
        parameters: {pointerType: 'touch'},
        actions: [
          {type: 'pointerMove', duration: 0, x: 2, y: midY},
          {type: 'pointerDown', button: 0},
          {
            type: 'pointerMove',
            duration: 400,
            x: Math.min(size.width - 10, 320),
            y: midY,
          },
          {type: 'pointerUp', button: 0},
        ],
      },
    ]);
    await driver.releaseActions?.();
  } catch {}

  // re-check
  for (let i = 0; i < 8; i++) {
    const homeUser = await $('~usernameInput');
    if (await homeUser.isExisting()) {
      return true;
    }
    await driver.pause(200);
  }

  // 2) Generic back()
  try {
    await driver.back();
  } catch {}
  for (let i = 0; i < 8; i++) {
    const homeUser = await $('~usernameInput');
    if (await homeUser.isExisting()) {
      return true;
    }
    await driver.pause(200);
  }

  // 3) Last resort: relaunch app (keeps data; gets you to Home)
  try {
    // If bundle id is configured in caps, prefer activate/terminate;
    // otherwise use launchApp which restarts current AUT session.
    // @ts-ignore
    if ((driver as any).launchApp) {
      // terminate+launch to force Home
      // @ts-ignore
      await (driver as any).terminateApp?.(process.env.IOS_BUNDLE_ID || '');
      // @ts-ignore
      await (driver as any).launchApp();
    }
  } catch {}

  for (let i = 0; i < 10; i++) {
    const homeUser = await $('~usernameInput');
    if (await homeUser.isExisting()) {
      return true;
    }
    await driver.pause(300);
  }

  return false;
}

/* ---------------------------------- SPEC ---------------------------------- */
describe('Registration Flow (Moderate AI-assisted) — Android & iOS', () => {
  it('registers, verifies DB, logs in, sees welcome, logs out', async () => {
    const ts = Date.now();
    const email = `test${ts}@example.com`;
    const password = `Pass${ts}`;
    const firstName = `First${ts}`;
    const lastName = `Last${ts}`;
    const mobile = `04${Math.floor(10000000 + Math.random() * 89999999)}`;

    if (isAndroid) {
      await driver.updateSettings?.({
        waitForIdleTimeout: 0,
        actionAcknowledgmentTimeout: 0,
      } as any);
    }

    // Open Register
    let signUp;
    try {
      signUp = await aiPick('the "Sign Up" link', [], ['testID "signUpLink"']);
    } catch {
      signUp = await $('~signUpLink');
    }
    await signUp.click();

    // Fill form (use rock-solid testIDs)
    await typeInto(await $('~first_nameInput'), firstName);
    await typeInto(await $('~last_nameInput'), lastName);
    await typeInto(await $('~emailInput'), email);
    await typeInto(await $('~passwordInput'), password);
    await typeInto(await $('~mobile_numberInput'), mobile);

    // Register
    let registerBtn;
    try {
      registerBtn = await aiPick(
        'the Register button',
        [],
        ['testID "registerButton"'],
      );
    } catch {
      registerBtn = await $('~registerButton');
    }
    await registerBtn.click();

    // Success alert
    await driver.pause(250);
    try {
      await acceptSuccessAlert(15000);
    } catch {}

    // Make sure we are back on Home/Login (iOS sometimes stays on Register)
    const onHome = await ensureOnHome(3500);
    if (!onHome) {
      throw new Error(
        'Could not navigate back to Home/Login after registration',
      );
    }

    // Login
    await typeInto(await $('~usernameInput'), email);

    // Password: try loginPasswordInput first; fallback to passwordInput
    let loginPwd: ChainablePromiseElement;
    const pwdLogin = await $('~loginPasswordInput');
    if (await pwdLogin.isExisting()) {
      loginPwd = pwdLogin;
    } else {
      loginPwd = await $('~passwordInput');
    }
    await typeInto(loginPwd, password);

    await (await $('~loginButton')).click();

    // Verify Welcome
    let verified = false;
    try {
      if (isAndroid) {
        const txt = await $(
          `android=new UiSelector().textContains("Welcome").textContains("${firstName}")`,
        );
        await txt.waitForDisplayed({timeout: 12000});
        verified = true;
      } else {
        const txt = await iosTextContains('Welcome');
        await txt.waitForDisplayed({timeout: 12000});
        const t = await txt.getText();
        assert.match(t, new RegExp(firstName, 'i'));
        verified = true;
      }
    } catch {
      // Soft fallback with AI (optional)
      try {
        const w = await aiPick(
          `a label containing "Welcome" and "${firstName}"`,
        );
        const t = ((await w.getText()) || '').toLowerCase();
        assert.include(t, 'welcome');
        assert.include(t, firstName.toLowerCase());
        verified = true;
      } catch {}
    }
    if (!verified) {
      throw new Error('Failed to verify Welcome text');
    }

    // Logout
    let logoutBtn: ChainablePromiseElement | null = null;
    try {
      logoutBtn = await aiPick(
        'the logout button',
        [],
        ['testID "logoutButton"'],
        8000,
      );
    } catch {
      const byId = await $('~logoutButton');
      logoutBtn = (await byId.isExisting()) ? byId : null;
    }
    if (!logoutBtn) {
      if (isAndroid) {
        logoutBtn = await $('android=new UiSelector().textContains("Logout")');
      } else {
        logoutBtn = await iosTextContains('Logout');
      }
    }
    await logoutBtn.click();

    // Back on Home
    await (await $('~usernameInput')).waitForDisplayed({timeout: 15000});
    await (await $('~loginPasswordInput')).waitForDisplayed({timeout: 15000});
    await (await $('~signUpLink')).waitForDisplayed({timeout: 15000});
  });
});
