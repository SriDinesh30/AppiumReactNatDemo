import {$, driver} from '@wdio/globals';
import BaseScreen from './Base.screen';
import {clearAndType} from '../helpers/typing';
import {acceptSuccessAlert} from '../helpers/alerts';
import {iosEdgeBack, isIOS} from '../helpers/appActionHelpers';
import {
  typeInto as iosTypeInto,
  iosBlurFast,
} from '../helpers/appActionHelpers';

class RegistrationScreen extends BaseScreen {
  get firstName() {
    return $('~first_nameInput');
  }
  get lastName() {
    return $('~last_nameInput');
  }
  get email() {
    return $('~emailInput');
  }
  get password() {
    return $('~passwordInput');
  }
  get mobile() {
    return $('~mobile_numberInput');
  }
  get registerBtn() {
    return $('~registerButton');
  }

  async waitLoaded() {
    await (await this.firstName).waitForDisplayed({timeout: 15000});
  }

  async fillForm(data: {
    first: string;
    last: string;
    email: string;
    pwd: string;
    mobile: string;
  }) {
    if (!isIOS) {
      await clearAndType(await this.firstName, data.first);
      await clearAndType(await this.lastName, data.last);
      await clearAndType(await this.email, data.email);
      await clearAndType(await this.password, data.pwd);
      await clearAndType(await this.mobile, data.mobile);
      return;
    }

    await iosTypeInto(await this.firstName, data.first);
    await iosTypeInto(await this.lastName, data.last);
    await iosTypeInto(await this.email, data.email);

    await iosTypeInto(await this.password, data.pwd, {blur: true});
    await iosTypeInto(await this.mobile, data.mobile, {blur: true});
  }

  async submitAndCloseAlert() {
    if (isIOS) {
      await iosBlurFast();
    }
    await (await this.registerBtn).click();
    await driver.pause(200);
    await acceptSuccessAlert(20000);
  }

  async backToHome() {
    if (isIOS) {
      await iosEdgeBack();
      try {
        await driver.back();
      } catch {}
    }
  }
}

export default new RegistrationScreen();
