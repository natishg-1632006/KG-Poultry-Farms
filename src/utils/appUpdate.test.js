import { describe, it, expect } from 'vitest';
import { evaluateAppUpdate } from './appUpdate';

describe('evaluateAppUpdate', () => {
  it('returns update info when remote versionCode is newer with a valid https url', () => {
    const result = evaluateAppUpdate(2, {
      versionCode: 3,
      versionName: '1.2.0',
      apkUrl: 'https://example.com/KG_Poultry_Farms_v1.2.0.apk',
      releaseNotes: 'Income & Expense improvements',
      forceUpdate: true
    });

    expect(result).toEqual({
      versionCode: 3,
      versionName: '1.2.0',
      apkUrl: 'https://example.com/KG_Poultry_Farms_v1.2.0.apk',
      releaseNotes: 'Income & Expense improvements',
      forceUpdate: true
    });
  });

  it('supports numeric string versionCode and defaults forceUpdate to false', () => {
    const result = evaluateAppUpdate(2, {
      versionCode: '4',
      versionName: '1.3.0',
      apkUrl: 'https://example.com/app.apk'
    });

    expect(result?.versionCode).toBe(4);
    expect(result?.forceUpdate).toBe(false);
  });

  it('returns null when remote versionCode is equal or older', () => {
    expect(evaluateAppUpdate(2, { versionCode: 2, apkUrl: 'https://example.com/app.apk' })).toBeNull();
    expect(evaluateAppUpdate(3, { versionCode: 2, apkUrl: 'https://example.com/app.apk' })).toBeNull();
  });

  it('returns null when apkUrl is missing or not http(s)', () => {
    expect(evaluateAppUpdate(2, { versionCode: 3, apkUrl: '' })).toBeNull();
    expect(evaluateAppUpdate(2, { versionCode: 3, apkUrl: 'javascript:alert(1)' })).toBeNull();
    expect(evaluateAppUpdate(2, null)).toBeNull();
  });
});
