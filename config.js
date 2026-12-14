// 食譜 PWA 設定
// GOOGLE_CLIENT_ID：在 Google Cloud Console 建立的 OAuth 網頁用戶端 ID，格式如 xxxx.apps.googleusercontent.com
// DEFAULT_SHEET_ID：留空，不預設綁定任何 Sheet。分享時在網址後加 ?sheet=<Sheet ID>，開啟後會記住。
// 使用者也可以用網址參數 ?sheet=<Sheet ID> 指定其他 Sheet，或在 App 設定裡更換。
window.RECIPE_APP_CONFIG = {
  GOOGLE_CLIENT_ID: "484021937599-2s1m5vfgcvud8caestjlbiiffntqsgg9.apps.googleusercontent.com",
  DEFAULT_SHEET_ID: "",
  SHEET_TAB: "recipes",
  // Google Picker 用：API 金鑰（限制網域 elson-agts.github.io）與專案編號（App ID）
  GOOGLE_API_KEY: "AIzaSyD_HpBHLQmdrTMLI_VG0xISgfgBu0D8ASg",
  GOOGLE_PROJECT_NUMBER: "484021937599"
};
