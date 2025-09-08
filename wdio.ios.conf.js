// wdio.ios.conf.js
import path from 'path';

/** @type import('@wdio/types').Options.Testrunner */
export const config = {
  runner: 'local',

  specs: [],
  suites: {
    classic: ['./test/specs/e2e.registration.test.{js,ts}'],
    ai: ['./test/specs/e2e.registration.ai.test.{js,ts}'],
    ollama: ['./test/specs/e2e.registration.ollama.test.{js,ts}'],
    llm: ['./test/specs/e2e.registration.llm.test.{js,ts}'],
  },

  framework: 'mocha',
  mochaOpts: {timeout: 600000},

  reporters: [
    'spec',
    [
      'allure',
      {
        outputDir: 'allure-results',
        disableWebdriverStepsReporting: true,
        disableWebdriverScreenshotsReporting: true,
        addConsoleLogs: true,
      },
    ],
  ],

  protocol: 'http',
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  services: [
    [
      'appium',
      {
        command: 'appium',
        args: {
          address: '127.0.0.1',
          port: 4723,
          relaxedSecurity: true,
          allowCors: true,
        },
        logPath: '.logs',
      },
    ],
  ],

  afterTest(test, context, {error, passed}) {
    if (!passed) {
      try {
        const {driver} = require('@wdio/globals');
        driver.takeScreenshot();
      } catch {}
    }
  },

  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': process.env.IOS_DEVICE_NAME || 'iPhone 16 Pro',
      'appium:platformVersion': process.env.IOS_PLATFORM_VERSION || '18.6',
      'appium:app': path.resolve(
        process.cwd(),
        'ios/build/Build/Products/Debug-iphonesimulator/AppiumReactNatDemo.app',
      ),
      'appium:newCommandTimeout': 240,
      'appium:autoAcceptAlerts': false,
      'appium:shouldWaitForQuiescence': false,
      'appium:sendKeyStrategy': 'setValue',
    },
  ],
};

export default config;
