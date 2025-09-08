// src/config.js
// import Config from 'react-native-config';

// export const BASE_URL =
//   Config.ENV_TARGET === 'bs'
//     ? 'http://bs-local.com:3000' // BrowserStack Local tunnel host
//     : Config.BASE_URL_LOCAL; // Your local backend

import {Platform} from 'react-native';
import Config from 'react-native-config';

/**
 * Priority:
 * 1) If ENV_TARGET === 'bs' → BASE_URL_BS
 * 2) Explicit BASE_URL (if set)
 * 3) Platform defaults: ANDROID → 10.0.2.2, iOS → 127.0.0.1
 */
const PORT = Config.BACKEND_PORT || Config.PORT || '3000';

const DEFAULT_ANDROID = `http://10.0.2.2:${PORT}`;
const DEFAULT_IOS = `http://127.0.0.1:${PORT}`;

const fromEnvTarget =
  Config.ENV_TARGET === 'bs'
    ? Config.BASE_URL_BS || `http://bs-local.com:${PORT}`
    : null;

const platformDefault =
  Platform.OS === 'android'
    ? Config.BASE_URL_ANDROID || DEFAULT_ANDROID
    : Config.BASE_URL_IOS || DEFAULT_IOS;

export const BASE_URL = fromEnvTarget || Config.BASE_URL || platformDefault;
