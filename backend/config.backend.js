// // backend/config.backend.js
// const path = require('path');
// require('dotenv').config({path: path.join(__dirname, '.env')});
// const BASE_URL = `http://127.0.0.1:${process.env.PORT || 3001}`;
// module.exports = {BASE_URL};

// backend/config.backend.js
const path = require('path');
require('dotenv').config({path: path.join(__dirname, '.env')});

const PORT = Number(process.env.PORT || process.env.BACKEND_PORT || 3000);

// WDIO tests run on your Mac, so localhost is correct here:
const BASE_URL_HOST = `http://127.0.0.1:${PORT}`;

// (These are for reference if you need them elsewhere)
const BASE_URL_ANDROID_EMU = `http://10.0.2.2:${PORT}`;
const BASE_URL_IOS_SIM = `http://127.0.0.1:${PORT}`;
const BASE_URL_BS = process.env.BASE_URL_BS || `http://bs-local.com:${PORT}`;

module.exports = {
  PORT,
  BASE_URL_HOST,
  BASE_URL_ANDROID_EMU,
  BASE_URL_IOS_SIM,
  BASE_URL_BS,
  // Back-compat for your tests that import BASE_URL:
  BASE_URL: BASE_URL_HOST,
};
