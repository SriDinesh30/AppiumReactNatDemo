/* eslint-disable @typescript-eslint/no-unused-vars */
import {assert} from 'chai';
import {driver} from '@wdio/globals';
import {Home, Register, Welcome} from '../pageobjects';
import {aiPick} from '../helpers/ai';

const {BASE_URL} = require('../../backend/config.backend');

describe('Registration Flow (Light AI-assisted) — Android & iOS', () => {
  it('registers, verifies DB, logs in, then logs out to Home', async () => {
    const ts = Date.now();
    const email = `test${ts}@example.com`;
    const password = `Pass${ts}`;
    const first = `First${ts}`;
    const last = `Last${ts}`;
    const mobile = `04${Math.floor(10000000 + Math.random() * 89999999)}`;

    await await Home.fastAndroidTweaks();

    // Home → Register
    await Home.waitLoaded();
    try {
      await Home.gotoRegister(
        async () =>
          aiPick('the "Sign Up" link', ['testID "signUpLink"']) as Promise<any>,
      );
    } catch {
      await Home.gotoRegister();
    }

    // Fill + submit
    await Register.waitLoaded();
    await Register.fillForm({first, last, email, pwd: password, mobile});
    await Register.submitAndCloseAlert();
    await Register.backToHome();

    // Ensure Home is visible
    await Home.waitLoaded();

    // DB verify
    const fetchMod = await import('node-fetch');
    const fetch = (fetchMod.default || fetchMod) as any;
    const res = await fetch(`${BASE_URL}/user/${encodeURIComponent(email)}`);
    assert.isTrue(res.ok, `GET /user failed with ${res.status}`);
    const data = await res.json();
    assert.isTrue(data.exists, 'User not found in DB');
    assert.equal(data.user.email, email);
    assert.equal(data.user.first_name, first);
    assert.equal(data.user.last_name, last);

    // Login
    await Home.login(email, password);

    // Welcome
    try {
      await Welcome.verifyWelcome(first);
    } catch {
      const getLabel = await aiPick(
        `a label that contains "Welcome" and "${first}"`,
      );
      const getTextFromLabel = ((await getLabel.getText()) || '').toLowerCase();
      assert.include(getTextFromLabel, 'welcome');
      assert.include(getTextFromLabel, first.toLowerCase());
    }

    // Logout
    await Welcome.logout();

    // Back to Home
    await Home.waitLoaded();
  });
});
