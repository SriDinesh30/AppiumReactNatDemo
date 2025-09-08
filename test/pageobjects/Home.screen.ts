/* eslint-disable @typescript-eslint/no-unused-vars */
import {$, driver} from '@wdio/globals';
import BaseScreen from './Base.screen';
import {clearAndType} from '../helpers/typing';
import {isIOS} from '../helpers/appActionHelpers';
import {typeInto as iosTypeInto} from '../helpers/appActionHelpers';

class HomeScreen extends BaseScreen {
  get username() {
    return $('~usernameInput');
  }
  get password() {
    return $('~loginPasswordInput');
  } // fallback handled in method
  get loginBtn() {
    return $('~loginButton');
  }
  get signUpLink() {
    return $('~signUpLink');
  }

  async waitLoaded() {
    await this.username.waitForDisplayed({timeout: 15000});
  }

  async gotoRegister(aiFallback?: () => Promise<WebdriverIO.Element>) {
    try {
      await this.signUpLink.click();
      return;
    } catch {
      if (aiFallback) {
        await (await aiFallback()).click();
      } else {
        throw new Error('Failed to navigate to register');
      }
    }
  }

  async login(email: string, pwd: string) {
    if (isIOS) {
      await iosTypeInto(await this.username, email, {blur: true});

      let pwdEl = await this.password;
      if (!(await pwdEl.isExisting())) {
        pwdEl = await $('~passwordInput');
      }
      await iosTypeInto(pwdEl, pwd, {blur: true});
    } else {
      await clearAndType(await this.username, email);

      let pwdEl = await this.password;
      if (!(await pwdEl.isExisting())) {
        pwdEl = await $('~passwordInput');
      }
      await clearAndType(pwdEl, pwd);
    }

    await (await this.loginBtn).click();
  }
}

export default new HomeScreen();
