#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import FormData from 'form-data';
import crypto from 'crypto';

const envPath = path.resolve(process.cwd(), '.env.bs');
dotenv.config({ path: envPath });

const { BROWSERSTACK_USERNAME, BROWSERSTACK_ACCESS_KEY } = process.env;
if (!BROWSERSTACK_USERNAME || !BROWSERSTACK_ACCESS_KEY) {
  console.error('Missing BrowserStack creds in .env.bs');
  process.exit(1);
}

const apkPath = path.resolve('android/app/build/outputs/apk/debug/app-debug.apk');
if (!fs.existsSync(apkPath)) {
  console.error(`APK not found at ${apkPath}. Build it first.`);
  process.exit(1);
}

// Compute current APK hash
const apkBuffer = fs.readFileSync(apkPath);
const apkHash = crypto.createHash('sha256').update(apkBuffer).digest('hex');

// Read env and check cache
let env = fs.readFileSync(envPath, 'utf8');
const cachedHash = env.match(/^BROWSERSTACK_APP_HASH=(.*)$/m)?.[1];
const cachedAppId = env.match(/^BROWSERSTACK_APP_ID=(.*)$/m)?.[1];

if (cachedHash === apkHash && cachedAppId) {
  console.log(`Reusing cached BrowserStack app: ${cachedAppId}`);
  process.exit(0); // ✅ no upload needed
}

// Upload
const form = new FormData();
form.append('file', fs.createReadStream(apkPath));

const auth = Buffer.from(`${BROWSERSTACK_USERNAME}:${BROWSERSTACK_ACCESS_KEY}`).toString('base64');

fetch('https://api-cloud.browserstack.com/app-automate/upload', {
  method: 'POST',
  headers: { Authorization: `Basic ${auth}` },
  body: form,
})
  .then(res => res.json())
  .then(json => {
    if (!json.app_url) throw new Error(`Upload failed: ${JSON.stringify(json)}`);
    const appUrl = json.app_url;

    // Update env with new ID + hash
    env = env.replace(/^BROWSERSTACK_APP_ID=.*$/m, `BROWSERSTACK_APP_ID=${appUrl}`);
    env = env.replace(/^BROWSERSTACK_APP_HASH=.*$/m, `BROWSERSTACK_APP_HASH=${apkHash}`);
    if (!/^BROWSERSTACK_APP_ID=/m.test(env)) env += `\nBROWSERSTACK_APP_ID=${appUrl}`;
    if (!/^BROWSERSTACK_APP_HASH=/m.test(env)) env += `\nBROWSERSTACK_APP_HASH=${apkHash}`;
    fs.writeFileSync(envPath, env, 'utf8');

    console.log(`Uploaded new app. Updated .env.bs with BROWSERSTACK_APP_ID=${appUrl}`);
  })
  .catch(err => {
    console.error('Upload error:', err.message);
    process.exit(1);
  });
