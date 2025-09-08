import {ChainablePromiseElement} from 'webdriverio';
import {hideKeyboardSafe, isIOS} from './appActionHelpers';

export async function clearAndType(el: ChainablePromiseElement, value: string) {
  try {
    await el.clearValue();
  } catch {}
  await el.setValue(value);
  if (isIOS) {
    await hideKeyboardSafe();
  }
}
