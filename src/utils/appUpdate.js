/**
 * Validates remote Firebase `appVersion` config and determines whether
 * an update popup should be shown to the user.
 *
 * Expected Firebase Realtime Database node (`appVersion`):
 * {
 *   "versionCode": 3,
 *   "versionName": "1.2.0",
 *   "apkUrl": "https://.../KG_Poultry_Farms_v1.2.0.apk",
 *   "releaseNotes": "Bug fixes and improvements",
 *   "forceUpdate": false
 * }
 */
export function evaluateAppUpdate(currentVersionCode, remoteConfig) {
  if (!remoteConfig || typeof remoteConfig !== 'object') return null;

  const currentCode = Number(currentVersionCode);
  const remoteCode = Number(remoteConfig.versionCode);
  if (!Number.isFinite(currentCode) || !Number.isFinite(remoteCode)) return null;
  if (remoteCode <= currentCode) return null;

  const apkUrl = typeof remoteConfig.apkUrl === 'string' ? remoteConfig.apkUrl.trim() : '';
  if (!/^https?:\/\/\S+$/i.test(apkUrl)) return null;

  return {
    versionCode: remoteCode,
    versionName: String(remoteConfig.versionName || `${remoteCode}.0.0`).trim(),
    apkUrl,
    releaseNotes: typeof remoteConfig.releaseNotes === 'string' ? remoteConfig.releaseNotes.trim() : '',
    forceUpdate: Boolean(remoteConfig.forceUpdate)
  };
}
