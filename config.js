// 食譜 PWA 設定
// GOOGLE_CLIENT_ID：在 Google Cloud Console 建立的 OAuth 網頁用戶端 ID，格式如 xxxx.apps.googleusercontent.com
// DEFAULT_SHEET_ID：預設讀取的 Google Sheet ID（網址 /spreadsheets/d/<這一段>/edit）
// 使用者也可以用網址參數 ?sheet=<Sheet ID> 指定其他 Sheet，或在 App 設定裡更換。
window.RECIPE_APP_CONFIG = {
  GOOGLE_CLIENT_ID: "484021937599-2s1m5vfgcvud8caestjlbiiffntqsgg9.apps.googleusercontent.com",
  DEFAULT_SHEET_ID: "1cwMBEIX4kgskSXU8ciMNgHmKgVP6aif3llraCZFcwiI",
  SHEET_TAB: "recipes"
};
