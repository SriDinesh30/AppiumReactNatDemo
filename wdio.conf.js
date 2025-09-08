/* eslint-disable no-dupe-keys */
// wdio.conf.js
exports.config = {
  runner: 'local',

  specs: [], //./test/specs/**/*.ts'
  suites: {
    classic: ['./test/specs/e2e.registration.test.{js,ts}'],
    ai: ['./test/specs/e2e.registration.ai.test.{js,ts}'],
    ollama: ['./test/specs/e2e.registration.ollama.test.{js,ts}'],
    llm: ['./test/specs/e2e.registration.llm.test.{js,ts}'],
  },
  maxInstances: 1,

  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {timeout: 600000, ui: 'bdd'},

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

  autoCompileOpts: {
    autoCompile: true,
    tsNodeOpts: {
      project: './tsconfig.json',
      transpileOnly: true,
    },
  },

  afterTest(test, context, {error, passed}) {
    if (!passed) {
      try {
        const {driver} = require('@wdio/globals');
        driver.takeScreenshot();
      } catch {}
    }
  },

  services: [['appium', {command: 'appium', args: {relaxedSecurity: true}}]],

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': 'Pixel_8',
      'appium:platformVersion': '15',
      'appium:app': 'android/app/build/outputs/apk/debug/app-debug.apk',
      'appium:appPackage': 'com.appiumreactnatdemo',
      'appium:appActivity': 'com.appiumreactnatdemo.MainActivity',
      'appium:autoGrantPermissions': true,
      'appium:noReset': false,
      'appium:newCommandTimeout': 240,
      'appium:appWaitActivity': '*',
    },
  ],
};
