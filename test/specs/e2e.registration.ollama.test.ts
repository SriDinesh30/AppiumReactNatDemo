/* eslint-disable @typescript-eslint/no-unused-vars */
import {assert} from 'chai';
import {$, driver} from '@wdio/globals';

import {aiPickOllama} from '../helpers/ai';
import {acceptSuccessAlert} from '../helpers/alerts';
import {
  isAndroid,
  isIOS,
  typeInto as typeIOS,
} from '../helpers/appActionHelpers';

import {clearAndType} from '../helpers/typing';

const {BASE_URL} = require('../../backend/config.backend');

async function typeSmart(el: ChainablePromiseElement, value: string) {
  if (isIOS) {
    await typeIOS(el, value);
  } else {
    await clearAndType(el, value);
  }
}

async function aiPickInput(
  purpose: string,
  extraHints: string[] = [],
  timeoutMs = 15000,
) {
  const hints = [
    ...extraHints,
    isIOS
      ? 'It MUST be XCUIElementTypeTextField or XCUIElementTypeSecureTextField.'
      : 'It MUST be an EditText (focusable text input).',
  ];
  return aiPickOllama(`the ${purpose} input field`, hints);
}

describe('Registration Flow (Heavy AI-assisted) — Android & iOS', () => {
  it('registers, verifies DB, logs in, then logs out to Home', async () => {
    const ts = Date.now();
    const email = `test${ts}@example.com`;
    const password = `Pass${ts}`;
    const first = `First${ts}`;
    const last = `Last${ts}`;
    const mobile = `04${Math.floor(10000000 + Math.random() * 89999999)}`;

    if (isAndroid) {
      await driver.updateSettings?.({
        waitForIdleTimeout: 0,
        actionAcknowledgmentTimeout: 0,
      } as any);
    }

    // -------- Home → Register (AI first, minimal hint) --------
    let signUp;
    try {
      signUp = await aiPickOllama(
        'the "Sign Up" link that opens registration',
        ['Often has testID "signUpLink". Prefer accessibility id if present.'],
      );
    } catch {
      signUp = await $('~signUpLink'); // last resort
    }
    await signUp.click();

    // -------- Fill Registration (AI chooses inputs) --------
    // First name
    const firstNameInput = await aiPickInput('first name', [
      'Nearby label text could be "first name" or placeholder "Enter first name".',
      'If multiple, choose the first visible one near "first name".',
      'If a container has name "first_nameInput", pick its TextField child.',
    ]);
    await typeSmart(firstNameInput, first);

    // Last name
    const lastNameInput = await aiPickInput('last name', [
      'Nearby label: "last name". Placeholder may be "Enter last name".',
      'If you see "last_nameInput" container, target its TextField child.',
    ]);
    await typeSmart(lastNameInput, last);

    // Email
    const emailInput = await aiPickInput('email', [
      'Label/placeholder like "email" / "Enter email".',
      'Prefer accessibility id "emailInput" if present.',
    ]);
    await typeSmart(emailInput, email);

    // Password
    const passwordInput = await aiPickInput('password', [
      'It may be secure text field (iOS) or password EditText (Android).',
      'Prefer accessibility id "passwordInput" if present.',
    ]);
    await typeSmart(passwordInput, password);

    // Mobile
    const mobileInput = await aiPickInput('mobile/phone number', [
      'Label text might be "mobile number" / "Enter mobile number".',
      'Prefer accessibility id "mobile_numberInput" if present.',
    ]);
    await typeSmart(mobileInput, mobile);

    // -------- Submit Register (AI button) --------
    let registerBtn;
    try {
      registerBtn = await aiPickOllama(
        'the "Register" button to submit the form',
        [
          'Prefer accessibility id "registerButton" if present.',
          'Otherwise choose a Button near the form footer with text "Register".',
        ],
      );
    } catch {
      registerBtn = await $('~registerButton');
    }
    await registerBtn.click();

    // -------- Success Alert (shared helper) --------
    await driver.pause(250);
    await acceptSuccessAlert(20000).catch(() => {});

    // -------- Back on Home  --------
    const homeUsernameById = await $('~usernameInput');
    if (!(await homeUsernameById.isExisting())) {
      try {
        const homeUser = await aiPickOllama(
          'the home screen username/email login field',
          [
            'Look for a text input near label "Username" or placeholder "Enter username (email)".',
            'Prefer accessibility id "usernameInput" if present.',
          ],
        );
        await homeUser.isExisting();
      } catch {}
    }

    // -------- DB verify --------
    const fetchMod = await import('node-fetch');
    const fetch = (fetchMod.default || fetchMod) as any;
    const res = await fetch(`${BASE_URL}/user/${encodeURIComponent(email)}`);
    assert.isTrue(res.ok, `GET /user failed with ${res.status}`);
    const data = await res.json();
    assert.isTrue(data.exists, 'User not found in DB');
    assert.equal(data.user.email, email);
    assert.equal(data.user.first_name, first);
    assert.equal(data.user.last_name, last);

    // -------- Login (AI fields + button) --------
    let loginUser;
    try {
      loginUser = await aiPickOllama(
        'the login username/email field on the home screen',
        [
          'Prefer "usernameInput" accessibility id.',
          'Nearby label "Username" or placeholder "Enter username (email)".',
        ],
      );
    } catch {
      loginUser = await $('~usernameInput');
    }
    await typeSmart(loginUser, email);

    let loginPwd;
    try {
      loginPwd = await aiPickOllama(
        'the login password field on the home screen',
        [
          'Prefer "loginPasswordInput" accessibility id; fallback "passwordInput".',
          'On iOS this is usually a SecureTextField.',
        ],
      );
    } catch {
      loginPwd = (await $('~loginPasswordInput').isExisting())
        ? await $('~loginPasswordInput')
        : await $('~passwordInput');
    }
    await typeSmart(loginPwd, password);

    let loginBtn;
    try {
      loginBtn = await aiPickOllama('the "Login" button on the home screen', [
        'Prefer accessibility id "loginButton".',
      ]);
    } catch {
      loginBtn = await $('~loginButton');
    }
    await loginBtn.click();

    // -------- Verify Welcome (AI first) --------
    let welcomeOk = false;
    try {
      const welcomeLabel = await aiPickOllama(
        `a label containing "Welcome" and "${first}"`,
        ['Choose visible StaticText/TextView that shows greeting.'],
      );
      const t = ((await welcomeLabel.getText()) || '').toLowerCase();
      assert.include(t, 'welcome');
      assert.include(t, first.toLowerCase());
      welcomeOk = true;
    } catch {
      try {
        if (isAndroid) {
          const txt = await $(
            `android=new UiSelector().textContains("Welcome").textContains("${first}")`,
          );
          await txt.waitForDisplayed({timeout: 12000});
          welcomeOk = true;
        } else {
          const p =
            `type == "XCUIElementTypeStaticText" AND (` +
            `name CONTAINS[c] "Welcome" OR label CONTAINS[c] "Welcome" OR value CONTAINS[c] "Welcome")`;
          const txt = await $(`-ios predicate string:${p}`);
          await txt.waitForDisplayed({timeout: 12000});
          const t = await txt.getText();
          assert.match(t, new RegExp(first, 'i'));
          welcomeOk = true;
        }
      } catch {}
    }
    if (!welcomeOk) {
      throw new Error('Failed to verify Welcome text');
    }

    // -------- Logout (AI first) --------
    let logoutBtn;
    try {
      logoutBtn = await aiPickOllama(
        'the "Logout" / "Sign Out" button on the welcome screen',
        [
          'Prefer accessibility id "logoutButton".',
          'Else choose a Button whose text contains "Logout" or "Sign Out".',
        ],
      );
    } catch {
      if (isAndroid) {
        logoutBtn = await $('android=new UiSelector().textContains("Logout")');
      } else {
        const p =
          `type == "XCUIElementTypeStaticText" AND (` +
          `name CONTAINS[c] "Logout" OR label CONTAINS[c] "Logout" OR value CONTAINS[c] "Logout")`;
        logoutBtn = await $(`-ios predicate string:${p}`);
      }
    }
    await logoutBtn.click();

    // -------- Back on Home --------
    const homeUser = await $('~usernameInput');
    await homeUser.waitForDisplayed({timeout: 15000});
  });
});
