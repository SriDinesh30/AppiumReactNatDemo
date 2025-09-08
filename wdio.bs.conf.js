// wdio.bs.conf.js
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({path: path.resolve(process.cwd(), '.env.bs')});

export const config = {
  runner: 'local',
  specs: [],
  suites: {
    classic: ['./test/specs/e2e.registration.test.ts'],
    ai: ['./test/specs/e2e.registration.ai.test.ts'],
    ollama: ['./test/specs/e2e.registration.ollama.test.ts'],
    llm: ['./test/specs/e2e.registration.llm.test.ts'],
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

  afterTest(test, context, {error, passed}) {
    if (!passed) {
      try {
        const {driver} = require('@wdio/globals');
        driver.takeScreenshot();
      } catch {}
    }
  },

  services: [
    [
      'browserstack',
      {
        browserstackLocal: true,
        opts: {localIdentifier: process.env.BS_LOCAL_ID},
      },
    ],
  ],

  user: process.env.BROWSERSTACK_USERNAME,
  key: process.env.BROWSERSTACK_ACCESS_KEY,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:app': process.env.BROWSERSTACK_APP_ID,
      'bstack:options': {
        deviceName: 'Google Pixel 8',
        osVersion: '14.0',
        projectName: 'Shine RN Appium Demo',
        buildName: 'BS-Android',
        sessionName: 'Registration flow',
        local: true,
        localIdentifier: process.env.BS_LOCAL_ID,
      },
    },
  ],
};
export default config;
