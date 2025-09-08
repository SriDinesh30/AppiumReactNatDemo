import {driver} from '@wdio/globals';
import {isAndroid} from '../helpers/appActionHelpers';

export default class BaseScreen {
  async fastAndroidTweaks() {
    if (isAndroid) {
      await driver.updateSettings?.({
        waitForIdleTimeout: 0,
        actionAcknowledgmentTimeout: 0,
      } as any);
    }
  }
}
