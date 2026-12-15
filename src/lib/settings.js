export const androidAppUrl = import.meta.env.VITE_ANDROID_APP_URL || '';
// The link is either the Play Store page or an APK file. The site words itself to match.
export const appIsOnPlayStore = androidAppUrl.startsWith('https://play.google.com/');
