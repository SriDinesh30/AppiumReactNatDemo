import {driver, $} from '@wdio/globals';

export const isAndroid = (driver as any).isAndroid;
export const isIOS = (driver as any).isIOS;

async function iosKeyboardVisible(): Promise<boolean> {
  if (!isIOS) {
    return false;
  }
  try {
    const kbd = await $('-ios class chain:**/XCUIElementTypeKeyboard');
    return await kbd.isDisplayed();
  } catch {
    return false;
  }
}

async function iosPressKeyboardButton(names: string[]): Promise<boolean> {
  for (const n of names) {
    const btn = await $(
      `-ios predicate string:type == "XCUIElementTypeButton" AND (name == "${n}" OR label == "${n}")`,
    );
    if (await btn.isExisting()) {
      try {
        await btn.click();
        return true;
      } catch {}
    }
  }
  return false;
}

export async function iosBlurFast(): Promise<void> {
  if (!isIOS) {
    return;
  }

  if (!(await iosKeyboardVisible())) {
    return;
  }

  const hit = await iosPressKeyboardButton([
    'Return',
    'Done',
    'Go',
    'Next',
    'Search',
  ]);
  if (hit) {
    return;
  }

  try {
    const active = await $(
      '-ios class chain:**/XCUIElementTypeTextField[1] | **/XCUIElementTypeSecureTextField[1]',
    );
    if (await active.isExisting()) {
      await active.addValue('\n');
      if (!(await iosKeyboardVisible())) {
        return;
      }
    }
  } catch {}

  try {
    await driver.execute('mobile: tap', {x: 10, y: 10});
  } catch {}

  try {
    const win = await $('-ios class chain:**/XCUIElementTypeWindow[1]');
    await driver.execute('mobile: scroll', {
      element: await win.elementId,
      direction: 'up',
    });
  } catch {}
}

// Type fast; blur on demand
export async function typeInto(
  el: ChainablePromiseElement,
  value: string,
  opts?: {blur?: boolean},
) {
  await el.waitForDisplayed({timeout: 15000});
  try {
    await el.clearValue();
  } catch {}
  await el.setValue(value);
  if (isIOS && opts?.blur) {
    await iosBlurFast();
  }
}

export function iosStaticTextContains(s: string) {
  const p = `type == "XCUIElementTypeStaticText" AND (name CONTAINS[c] "${s}" OR label CONTAINS[c] "${s}" OR value CONTAINS[c] "${s}")`;
  return $(`-ios predicate string:${p}`);
}

export async function hideKeyboardSafe() {
  try {
    await driver.hideKeyboard();
  } catch {}
}

export async function iosEdgeBack() {
  if (!isIOS) {
    return;
  }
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
            duration: 420,
            x: Math.min(size.width - 10, 320),
            y: midY,
          },
          {type: 'pointerUp', button: 0},
        ],
      },
    ]);
    await driver.releaseActions?.();
  } catch {}
}

/** iOS scroll without typing into focused fields */
export async function iosSafeScroll(direction: 'down' | 'up' = 'down') {
  if (!isIOS) {
    return;
  }
  try {
    await driver.hideKeyboard();
  } catch {}
  // Find a scroll container; fallback to window
  const chains = [
    '**/XCUIElementTypeScrollView[1]',
    '**/XCUIElementTypeTable[1]',
    '**/XCUIElementTypeCollectionView[1]',
    '**/XCUIElementTypeWindow[1]',
  ];
  for (const c of chains) {
    const el = await $(`-ios class chain:${c}`);
    if (await el.isExisting()) {
      try {
        await driver.execute('mobile: scroll', {
          element: await el.elementId,
          direction,
        });
        return;
      } catch {}
    }
  }
}
