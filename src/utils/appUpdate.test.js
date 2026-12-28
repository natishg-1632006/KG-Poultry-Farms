import { describe, it, expect } from 'vitest';
import {
  evaluateAppUpdate,
  evaluateWebUpdate,
  evaluateBestUpdate,
  resolveActiveWebVersionCode
} from './appUpdate';

describe('appUpdate helpers', () => {
  describe('evaluateAppUpdate (native APK)', () => {
    it('returns apk update info when remote versionCode is newer with a valid https url', () => {
      const result = evaluateAppUpdate(2, {
        versionCode: 3,
        versionName: '1.2.0',
        apkUrl: 'https://example.com/KG_Poultry_Farms_v1.2.0.apk',
        releaseNotes: 'Native improvements',
        forceUpdate: true
      });

      expect(result).toEqual({
        mode: 'apk',
        versionCode: 3,
        versionName: '1.2.0',
        apkUrl: 'https://example.com/KG_Poultry_Farms_v1.2.0.apk',
        url: 'https://example.com/KG_Poultry_Farms_v1.2.0.apk',
        releaseNotes: 'Native improvements',
        forceUpdate: true
      });
    });

    it('returns null for equal, older, missing, or unsafe URLs', () => {
      expect(evaluateAppUpdate(2, { versionCode: 2, apkUrl: 'https://example.com/app.apk' })).toBeNull();
      expect(evaluateAppUpdate(3, { versionCode: 2, apkUrl: 'https://example.com/app.apk' })).toBeNull();
      expect(evaluateAppUpdate(2, { versionCode: 3, apkUrl: '' })).toBeNull();
      expect(evaluateAppUpdate(2, { versionCode: 3, apkUrl: 'javascript:alert(1)' })).toBeNull();
      expect(evaluateAppUpdate(2, null)).toBeNull();
    });
  });

  describe('evaluateWebUpdate (live bundle)', () => {
    it('returns live update info when remote versionCode is newer with a valid bundleUrl', () => {
      const result = evaluateWebUpdate(2, {
        versionCode: '3',
        versionName: '1.1.1',
        bundleUrl: 'https://example.com/kg-web-v1.1.1.zip',
        releaseNotes: 'Quick UI fix'
      });

      expect(result).toEqual({
        mode: 'live',
        versionCode: 3,
        versionName: '1.1.1',
        bundleUrl: 'https://example.com/kg-web-v1.1.1.zip',
        url: 'https://example.com/kg-web-v1.1.1.zip',
        checksum: undefined,
        releaseNotes: 'Quick UI fix',
        forceUpdate: false
      });
    });

    it('returns null when bundle version is not newer or url is invalid', () => {
      expect(evaluateWebUpdate(3, { versionCode: 3, bundleUrl: 'https://example.com/b.zip' })).toBeNull();
      expect(evaluateWebUpdate(2, { versionCode: 3, bundleUrl: 'ftp://example.com/b.zip' })).toBeNull();
    });
  });

  describe('evaluateBestUpdate', () => {
    it('prioritizes native APK update over live web update when both exist', () => {
      const result = evaluateBestUpdate(
        2,
        2,
        { versionCode: 3, versionName: '2.0.0', apkUrl: 'https://example.com/v2.apk' },
        { versionCode: 4, versionName: '1.1.2', bundleUrl: 'https://example.com/b.zip' }
      );
      expect(result?.mode).toBe('apk');
    });

    it('returns live web update when no newer APK exists', () => {
      const result = evaluateBestUpdate(
        2,
        2,
        { versionCode: 2, apkUrl: 'https://example.com/v1.apk' },
        { versionCode: 3, versionName: '1.1.1', bundleUrl: 'https://example.com/b.zip' }
      );
      expect(result?.mode).toBe('live');
      expect(result?.versionName).toBe('1.1.1');
    });
  });

  describe('resolveActiveWebVersionCode', () => {
    it('uses the higher of native APK code and active CapacitorUpdater bundle version', () => {
      expect(resolveActiveWebVersionCode(2, 'builtin')).toBe(2);
      expect(resolveActiveWebVersionCode(2, '1')).toBe(2);
      expect(resolveActiveWebVersionCode(2, '5')).toBe(5);
    });
  });
});
