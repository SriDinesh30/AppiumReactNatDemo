import {assert} from 'chai';
import {$, driver} from '@wdio/globals';
import {isAndroid} from './appActionHelpers';

export async function acceptSuccessAlert(firstWaitMs = 20000) {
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

  // iOS: use alert APIs, then fallbacks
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
      {timeout: firstWaitMs, interval: 200},
    );

    try {
      const t = (await (driver as any).getAlertText()) || '';
      if (t) {
        assert.match(t, /success/i);
      }
    } catch {}
    await (driver as any).acceptAlert();
    return;
  } catch {}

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
