/* eslint-disable @typescript-eslint/no-unused-vars */
import {$, driver} from '@wdio/globals';
import BaseScreen from './Base.screen';
import {assert} from 'chai';
import {iosStaticTextContains, isAndroid} from '../helpers/appActionHelpers';

class WelcomeScreen extends BaseScreen {
  get logoutBtn() {
    return $('~logoutButton');
  }
  get welcomeTextAcc() {
    return $('~welcomeText');
  }

  async verifyWelcome(firstName: string) {
    const acc = await this.welcomeTextAcc;
    if (await acc.isExisting()) {
      await acc.waitForDisplayed({timeout: 15000});
      const t = await acc.getText();
      assert.match(t, new RegExp(firstName, 'i'));
      return;
    }

    if (isAndroid) {
      const txt = await $(
        `android=new UiSelector().textContains("Welcome").textContains("${firstName}")`,
      );
      await txt.waitForDisplayed({timeout: 15000});
      return;
    } else {
      const txt = await iosStaticTextContains('Welcome');
      await txt.waitForDisplayed({timeout: 15000});
      const t = await txt.getText();
      assert.match(t, new RegExp(firstName, 'i'));
      return;
    }
  }

  async logout() {
    const byId = await this.logoutBtn;
    if (await byId.isExisting()) {
      await byId.click();
      return;
    }
    if (isAndroid) {
      await (
        await $('android=new UiSelector().textContains("Logout")')
      ).click();
    } else {
      await (await iosStaticTextContains('Logout')).click();
    }
  }
}

export default new WelcomeScreen();
