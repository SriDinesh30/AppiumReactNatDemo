AppiumReactNatDemo

End-to-end mobile test automation demo for a React Native app using WebdriverIO + Appium, with multiple test styles:

Classic tests (no AI)

AI-assisted tests (moderate)

AI-heavy tests using a local LLM via Ollama

Light AI tests (minimal AI help)

Allure reporting for results

Optional BrowserStack runs (Android, with Local enabled)

⚠️ Note: BrowserStack iOS requires signed IPA for real devices. Simulator .app or .zip files are not supported.

📂 Project Structure
.
├─ ai/
│  ├─ client.ts               # Ollama chat client
│  ├─ planTypes.ts, prompt.ts, runner.ts (optional helpers)
├─ backend/                   # Demo backend for DB verification
├─ ios/                       # RN iOS project (Xcode workspace)
├─ android/                   # RN Android project
├─ test/
│  ├─ helpers/                # Test utilities
│  │  ├─ ai.ts                # AI wrappers (aiPick, aiPickOllama)
│  │  ├─ alerts.ts            # Platform alert helpers
│  │  ├─ appActionHelpers.ts  # iOS typing fixes, edge back
│  │  └─ typing.ts            # clearAndType helpers
│  ├─ pageobjects/            # Page Object Model screens
│  │  ├─ Base.screen.ts
│  │  ├─ Home.screen.ts
│  │  ├─ Registration.screen.ts
│  │  └─ Welcome.screen.ts
│  └─ specs/
│     ├─ e2e.registration.test.ts        # Classic (no AI)
│     ├─ e2e.registration.ai.test.ts     # AI-light
│     ├─ e2e.registration.ollama.test.ts # AI-heavy
│     └─ e2e.registration.llm.test.ts    # AI-Moderate
├─ scripts/
│  └─ bs-upload-and-set.mjs   # Upload APK to BrowserStack & cache app ID
├─ wdio.conf.js               # Android local config
├─ wdio.ios.conf.js           # iOS local config
├─ wdio.bs.conf.js            # BrowserStack config (Android)
├─ .env                       # Local env (backend, etc.)
├─ .env.bs                    # BrowserStack creds/config
└─ package.json

⚙️ Requirements
Node.js 18+
Java 11+, Android SDK (for Android builds)
Xcode (for iOS simulator builds)
Appium 3 (via devDependencies)
Allure CLI (npm i -g allure-commandline or npx allure)
BrowserStack account for Android tests
MySql db root user credentials

Optional:
Ollama (AI-heavy tests) → ollama.com

ollama pull llama3.1
ollama serve

🌍 Environment Files
.env → Local backend + config
.env.bs → BrowserStack credentials

Example .env.bs:
BROWSERSTACK_USERNAME=your_username
BROWSERSTACK_ACCESS_KEY=your_key
BROWSERSTACK_APP_ID=bs://<cached_app_id>
BS_LOCAL_ID=RNBS_1

# For AI tests
LLM_PROVIDER=OLLAMA
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.1

📦 Install
npm ci

📱 Build the App

Android (debug APK for emulator & BrowserStack)
npm run android:build:emu     # for local emulator
npm run android:assemble:bs   # for BrowserStack builds

iOS (simulator build)
npm run ios:build:sim

Output: ios/build/Build/Products/Debug-iphonesimulator/AppiumReactNatDemo.app
⚠️ BrowserStack does not accept .app or .zip simulators. Needs signed IPA.

▶️ Run Tests Locally

Pre-requisites:
Ensure to start the below in difefrent terminal consoles before tests are run:
- start Appium Server : npx appium
- start backend server : cd backend && node server.js
- start metro app by clearing cache : npx react-native start --reset-cache
- (optional) start browser stack in local (invokes browser stac web page ato key in the Access Key) : export BS_LOCAL_ID=RNBS_1
  ./BrowserStackLocal --key "$BROWSERSTACK_ACCESS_KEY" --local-identifier "$BS_LOCAL_ID"
- (optional) login to mysql db: mysql -u root -p

Android (Emulator)
npm run android:test       # Classic (no AI)
npm run android:test:ai    # Light AI
npm run android:test:ollama# AI-heavy
npm run android:run:llm    # Moderate AI

iOS (Simulator)
npm run ios:test
npm run ios:test:ai
npm run ios:test:ollama
npm run ios:test:llm

☁️ Run on BrowserStack (Android only)

Build & upload (with caching via bs-upload-and-set.mjs)
source .env.bs
npm run bs:run        # Classic
npm run bs:run:ai     # AI-assisted-Light
npm run bs:run:ollama # AI-heavy

How upload works

scripts/bs-upload-and-set.mjs:
Builds APK (via Gradle)
Uploads it to BrowserStack only if changed   
Updates .env.bs with:
   BROWSERSTACK_APP_ID
   BROWSERSTACK_APP_HASH
This way, unchanged APKs skip re-upload, saving time.

📊 Reporting (Allure)
Run after tests:
npm run allure:gen
npm run allure:open
On failure, screenshots are auto-attached.
For extra screenshots:
import {driver} from '@wdio/globals';
await driver.saveScreenshot(`./allure-results/step-${Date.now()}.png`);

🛠 Troubleshooting

Cannot find ../ai/client → fix import path (should be ../../ai/client)
Ollama not responding → ensure ollama serve is running
Keyboard issues (iOS) → use typeInto from appActionHelpers.ts
BS rejects iOS uploads → only signed IPA works, not simulator builds
Missing elements → dump UI hierarchy:
   console.log(await driver.getPageSource());


💡 Why Appium?

One framework for Android + iOS + hybrid + web
Cross-language (TypeScript, Java, Python, etc.)
Cloud-ready (BrowserStack, Sauce Labs, etc.)
Handles advanced scenarios: biometrics, notifications, deep links, AI element detection
No app rebuild needed (test prod binaries directly)

🚀 Cheat Sheet
# Android local
npm run android:build:emu
npm run android:test:ollama

# iOS local
npm run ios:build:sim
npm run ios:test:ai

# BrowserStack (Android)
source .env.bs
npm run bs:run:ollama

# Allure
npm run allure:gen
npm run allure:open
