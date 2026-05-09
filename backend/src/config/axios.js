import axios from "axios";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const VNNOX_DOMAIN = process.env.VNNOX_DOMAIN || "https://open-eu.vnnox.com";

const api = axios.create({
  baseURL: VNNOX_DOMAIN,
  headers: {
    "Content-Type": "application/json",
    "Accept-Encoding": "identity",
  },
});

// AK/AS CheckSum authentication interceptor
api.interceptors.request.use(
  (config) => {
    const appKey = process.env.VNNOX_APP_KEY;
    const appSecret = process.env.VNNOX_APP_SECRET;

    if (appKey && appSecret) {
      // Nonce: 8-64 characters. Using 16 hex (8 bytes)
      const nonce = crypto.randomBytes(8).toString("hex");
      const curTime = Math.floor(Date.now() / 1000).toString();
      
      /**
       * CheckSum = SHA256(AppSecret + Nonce + CurTime).toLowerCase()
       */
      const checkSum = crypto
        .createHash("sha256")
        .update(appSecret + nonce + curTime)
        .digest("hex")
        .toLowerCase();

      config.headers["AppKey"] = appKey;
      config.headers["Nonce"] = nonce;
      config.headers["CurTime"] = curTime;
      config.headers["CheckSum"] = checkSum;

      console.log(`[VNNOX DEBUG] Request: ${config.method.toUpperCase()} ${config.baseURL}${config.url}`);

      if (process.env.NODE_ENV !== 'production') {
        console.log(`[VNNOX DEBUG] Auth:`, {
          AppKey: appKey,
          Nonce: nonce,
          CurTime: curTime,
          CheckSum: checkSum
        });
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.status && Array.isArray(response.data.status)) {
      if (response.data.status[0] !== 200 && response.data.status[0] !== 0) {
        console.error(`[VNNOX Error Code] ${response.data.status[0]}`, response.data);
      }
    }
    return response;
  },
  (error) => {
    console.error(`[VNNOX Network Error]`, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;
