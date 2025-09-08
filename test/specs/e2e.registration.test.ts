/* eslint-disable @typescript-eslint/no-unused-vars */
import {assert} from 'chai';
import {driver} from '@wdio/globals';
import {Home, Register, Welcome} from '../pageobjects';

const {BASE_URL} = require('../../backend/config.backend');

describe('Registration Flow (non-AI) — Android & iOS', () => {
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
    await Home.gotoRegister();

    // Fill + submit
    await Register.waitLoaded();
    await Register.fillForm({first, last, email, pwd: password, mobile});
    await Register.submitAndCloseAlert();

    // Give time to navigate; iOS defensive back if needed
    await Register.backToHome();

    // Ensure Home is visible
    await Home.waitLoaded();

    // Verify in DB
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
    await Welcome.verifyWelcome(first);

    // Logout
    await Welcome.logout();

    // Back to Home
    await Home.waitLoaded();
  });
});
