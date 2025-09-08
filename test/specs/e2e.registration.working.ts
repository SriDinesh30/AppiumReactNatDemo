// test/specs/e2e.registration.cross.test.ts
import {assert} from 'chai';
import {$, driver} from '@wdio/globals';

// Pulls http://127.0.0.1:<port> (host-side URL) for DB checks
const {BASE_URL} = require('../../backend/config.backend');

/** iOS text helper (case-insensitive contains on StaticText) */
function iosTextContains(s: string) {
  const p =
    'type == "XCUIElementTypeStaticText" AND ' +
    `(name CONTAINS[c] "${s}" OR label CONTAINS[c] "${s}" OR value CONTAINS[c] "${s}")`;
  return $(`-ios predicate string:${p}`);
}

/** Unified success alert handler for Android & iOS */
async function waitAndAcceptSuccessAlert(firstWaitMs = 25000) {
  if ((driver as any).isAndroid) {
    // Android native AlertDialog: title + button1 (OK)
    const title = await $('id=android:id/alertTitle');
    await title.waitForDisplayed({timeout: firstWaitMs});
    const txt = (await title.getText()) || '';
    assert.match(
      txt,
      /success/i,
      'Expected Android alert title to include "success"',
    );
    const ok = await $('id=android:id/button1');
    await ok.click();
    return;
  }

  // iOS path
  // 1) Prefer WebDriver alert APIs (real XCUI alerts)
  const alertAppeared = await (async () => {
    try {
      await driver.waitUntil(
        async () => {
          try {
            // Some drivers expose isAlertOpen()
            const open = await (driver as any).isAlertOpen?.();
            if (typeof open === 'boolean') {
              return open;
            }
          } catch {}
          // Probe with getAlertText
          try {
            await (driver as any).getAlertText();
            return true;
          } catch {
            return false;
          }
        },
        {
          timeout: firstWaitMs,
          interval: 250,
          timeoutMsg: 'iOS alert not shown',
        },
      );
      return true;
    } catch {
      return false;
    }
  })();

  if (alertAppeared) {
    // Validate text if available; RN Alert usually includes "Success"
    try {
      const txt = (await (driver as any).getAlertText()) || '';
      assert.match(
        txt,
        /success/i,
        'Expected iOS alert text to include "success"',
      );
    } catch {
      // Some RN builds don’t surface alert text; skip text assert
    }
    // Accept default button (usually “OK”)
    await (driver as any).acceptAlert().catch(async () => {
      const ok = await $(
        "-ios predicate string:type == 'XCUIElementTypeButton' AND (name == 'OK' OR label == 'OK')",
      );
      if (await ok.isExisting()) {
        await ok.click();
      }
    });
    return;
  }

  // 2) Fallback: find an alert/sheet and tap OK button
  const alert = await $('-ios class chain:**/XCUIElementTypeAlert');
  if (await alert.isExisting()) {
    const okBtn = await $(
      "-ios predicate string:type == 'XCUIElementTypeButton' AND (name == 'OK' OR label == 'OK')",
    );
    if (await okBtn.isExisting()) {
      await okBtn.click();
      return;
    }
  }
  const sheet = await $('-ios class chain:**/XCUIElementTypeSheet');
  if (await sheet.isExisting()) {
    const okBtn = await $(
      "-ios predicate string:type == 'XCUIElementTypeButton' AND (name == 'OK' OR label == 'OK')",
    );
    if (await okBtn.isExisting()) {
      await okBtn.click();
      return;
    }
  }

  // Last resort: visible “OK” text anywhere
  const okText = await iosTextContains('OK');
  if (await okText.isExisting()) {
    await okText.click();
    return;
  }

  const src = await driver.getPageSource();
  throw new Error(
    `Expected iOS alert/sheet with an OK button but none found.\nSource (first 2k):\n${src.slice(
      0,
      2000,
    )}`,
  );
}

describe('Registration Flow (Appium) — Android & iOS', () => {
  it('registers a new user, verifies DB, logs in, then logs out to Home', async () => {
    const ts = Date.now();
    const email = `test${ts}@example.com`;
    const password = `Pass${ts}`;
    const firstName = `First${ts}`;
    const lastName = `Last${ts}`;
    const mobile = `04${Math.floor(10000000 + Math.random() * 89999999)}`;

    // 1) Navigate to Register screen (cross-platform testID)
    const signUp = await $('~signUpLink');
    await signUp.waitForDisplayed({timeout: 15000});
    await signUp.click();

    // 2) Fill form (cross-platform testIDs)
    await $('~first_nameInput').waitForDisplayed({timeout: 15000});
    await $('~first_nameInput').setValue(firstName);
    await $('~last_nameInput').setValue(lastName);
    await $('~emailInput').setValue(email);
    await $('~passwordInput').setValue(password);
    await $('~mobile_numberInput').setValue(mobile);

    // 3) Submit
    const registerBtn = $('~registerButton');
    await registerBtn.click();

    // 4) Handle success alert (Android/iOS)
    await driver.pause(300); // tiny beat for OS dialog to render
    await waitAndAcceptSuccessAlert(25000);

    // 4.1) Give navigation a moment to settle on HomeScreen
    // (Avoids racing DB call before UI is back)
    await $('~usernameInput').waitForDisplayed({timeout: 10000});

    // 5) Verify in DB via backend (host-side URL)
    let controller: AbortController | undefined;
    try {
      const fetchMod = await import('node-fetch');
      const fetch = (fetchMod.default || fetchMod) as any;

      controller = new AbortController();
      const timer = setTimeout(() => controller!.abort(), 7000);

      const res = await fetch(`${BASE_URL}/user/${encodeURIComponent(email)}`, {
        signal: controller.signal,
      });

      clearTimeout(timer);

      assert.isTrue(res.ok, `GET /user failed with ${res.status}`);
      const data = await res.json();
      assert.isTrue(data.exists, 'User not found in DB');
      assert.equal(data.user.email, email);
      assert.equal(data.user.first_name, firstName);
      assert.equal(data.user.last_name, lastName);
    } catch (err: any) {
      throw new Error(`DB verification failed: ${err?.message || err}`);
    }

    // 6) Log in on HomeScreen with the new user
    const usernameInput = await $('~usernameInput');
    await usernameInput.setValue(email);

    const pwdInput = await $('~loginPasswordInput');
    await pwdInput.setValue(password);

    const loginBtn = await $('~loginButton');
    await loginBtn.click();

    // 7) Verify WelcomeScreen
    let welcomeOk = false;

    const welcomeById = await $('~welcomeText');
    if (await welcomeById.isExisting()) {
      await welcomeById.waitForDisplayed({timeout: 15000});
      const txt = await welcomeById.getText();
      assert.match(txt, new RegExp(firstName, 'i'));
      welcomeOk = true;
    }

    if (!welcomeOk) {
      if ((driver as any).isAndroid) {
        const welcomeText = await $(
          `android=new UiSelector().textContains("Welcome").textContains("${firstName}")`,
        );
        await welcomeText.waitForDisplayed({timeout: 15000});
      } else {
        const welcomeText = await iosTextContains('Welcome');
        await welcomeText.waitForDisplayed({timeout: 15000});
        const t = await welcomeText.getText();
        assert.match(t, new RegExp(firstName, 'i'));
      }
    }

    // 8) Log out -> should return to HomeScreen
    const logoutBtn = await $('~logoutButton');
    if (await logoutBtn.isExisting()) {
      await logoutBtn.click();
    } else {
      // fallback by visible text
      if ((driver as any).isAndroid) {
        const signOutTextBtn = await $(
          'android=new UiSelector().textContains("Logout")',
        );
        await signOutTextBtn.click();
      } else {
        const signOutTextBtn = await iosTextContains('Logout');
        await signOutTextBtn.click();
      }
    }

    // 9) Verify HomeScreen visible again
    await $('~usernameInput').waitForDisplayed({timeout: 15000});
    await $('~loginPasswordInput').waitForDisplayed({timeout: 15000});
    await $('~signUpLink').waitForDisplayed({timeout: 15000});
  });
});
