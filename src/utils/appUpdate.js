/**
 * Validates remote Firebase update configs and determines whether
 * a farmer-approved update popup should be shown.
 *
 * 1) Live Web Bundle Update (NO APK sharing required — `webUpdate` node):
 * {
 *   "versionCode": 3,
 *   "versionName": "1.2.0",
 *   "bundleUrl": "https://.../kg-web-v1.2.0.zip",
 *   "releaseNotes": "Added new features\nFixed bugs",
 *   "forceUpdate": false
 * }
 *
 * 2) Native APK Update (only when native Android code/plugins change — `appVersion` node):
 * {
 *   "versionCode": 3,
 *   "versionName": "1.2.0",
 *   "apkUrl": "https://.../KG_Poultry_Farms_v1.2.0.apk",
 *   "releaseNotes": "Native Android update",
 *   "forceUpdate": false
 * }
 */

function isValidHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/i.test(url.trim());
}

export function evaluateAppUpdate(currentVersionCode, remoteConfig) {
  if (!remoteConfig || typeof remoteConfig !== 'object') return null;

  const currentCode = Number(currentVersionCode);
  const remoteCode = Number(remoteConfig.versionCode);
  if (!Number.isFinite(currentCode) || !Number.isFinite(remoteCode)) return null;
  if (remoteCode <= currentCode) return null;

  const apkUrl = typeof remoteConfig.apkUrl === 'string' ? remoteConfig.apkUrl.trim() : '';
  if (!isValidHttpUrl(apkUrl)) return null;

  return {
    mode: 'apk',
    versionCode: remoteCode,
    versionName: String(remoteConfig.versionName || `${remoteCode}.0.0`).trim(),
    apkUrl,
    url: apkUrl,
    releaseNotes: typeof remoteConfig.releaseNotes === 'string' ? remoteConfig.releaseNotes.trim() : '',
    forceUpdate: Boolean(remoteConfig.forceUpdate)
  };
}

export function evaluateWebUpdate(currentWebVersionCode, remoteWebConfig) {
  if (!remoteWebConfig || typeof remoteWebConfig !== 'object') return null;

  const currentCode = Number(currentWebVersionCode);
  const remoteCode = Number(remoteWebConfig.versionCode);
  if (!Number.isFinite(currentCode) || !Number.isFinite(remoteCode)) return null;
  if (remoteCode <= currentCode) return null;

  const rawUrl = remoteWebConfig.bundleUrl || remoteWebConfig.url || '';
  const bundleUrl = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!isValidHttpUrl(bundleUrl)) return null;

  return {
    mode: 'live',
    versionCode: remoteCode,
    versionName: String(remoteWebConfig.versionName || `bundle-${remoteCode}`).trim(),
    bundleUrl,
    url: bundleUrl,
    checksum: typeof remoteWebConfig.checksum === 'string' ? remoteWebConfig.checksum.trim() : undefined,
    releaseNotes: typeof remoteWebConfig.releaseNotes === 'string' ? remoteWebConfig.releaseNotes.trim() : '',
    forceUpdate: Boolean(remoteWebConfig.forceUpdate)
  };
}

/**
 * Selects the highest-priority update to ask the farmer about.
 * Native APK updates take priority over live web bundle updates.
 */
export function evaluateBestUpdate(currentNativeCode, currentWebCode, apkConfig, webConfig) {
  const apkUpdate = evaluateAppUpdate(currentNativeCode, apkConfig);
  if (apkUpdate) return apkUpdate;
  return evaluateWebUpdate(currentWebCode, webConfig);
}

/**
 * Resolves the active web bundle numeric version, preferring the higher of
 * the APK's built-in APP_VERSION_CODE and any live bundle version reported
 * by CapacitorUpdater (`bundle.version`).
 */
export function resolveActiveWebVersionCode(nativeVersionCode, activeBundleVersion) {
  const base = Number(nativeVersionCode) || 0;
  const bundleNum = Number(activeBundleVersion);
  if (Number.isFinite(bundleNum) && bundleNum > base) {
    return bundleNum;
  }
  return base;
}
