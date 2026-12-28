import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { Download, Sparkles, ShieldCheck, ArrowRight, RefreshCw, AlertCircle, Zap } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { dbGetAppVersionConfig, dbGetWebUpdateConfig } from '../../services/dbService';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../../constants/appVersion';
import { evaluateBestUpdate, resolveActiveWebVersionCode } from '../../utils/appUpdate';

const DISMISSED_KEY_PREFIX = 'kg_update_dismissed_';
const LIVE_VERSION_NAME_KEY = 'kg_live_bundle_version_name';
const LIVE_VERSION_CODE_KEY = 'kg_live_bundle_version_code';

export function getDisplayAppVersion() {
  try {
    const savedCode = Number(localStorage.getItem(LIVE_VERSION_CODE_KEY) || 0);
    const savedName = localStorage.getItem(LIVE_VERSION_NAME_KEY);
    if (savedCode > APP_VERSION_CODE && savedName) {
      return savedName;
    }
  } catch (_e) {}
  return APP_VERSION_NAME;
}

export const AppUpdateModal = () => {
  const { language } = useLanguage();
  const { userProfile } = useAuth();
  const location = useLocation();
  const [updateInfo, setUpdateInfo] = useState(null);
  const [currentVersionName, setCurrentVersionName] = useState(getDisplayAppVersion());
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const downloadListenerRef = useRef(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isMounted = true;

    const bootAndCheck = async () => {
      // 1. Confirm current bundle booted cleanly so CapacitorUpdater never rolls it back
      try {
        await CapacitorUpdater.notifyAppReady();
      } catch (err) {
        console.warn('CapacitorUpdater.notifyAppReady notice:', err?.message || err);
      }

      // 2. Determine currently active bundle version
      let activeWebCode = APP_VERSION_CODE;
      try {
        const current = await CapacitorUpdater.current();
        const bundleVer = current?.bundle?.version;
        activeWebCode = resolveActiveWebVersionCode(APP_VERSION_CODE, bundleVer);
        const savedCode = Number(localStorage.getItem(LIVE_VERSION_CODE_KEY) || 0);
        const savedName = localStorage.getItem(LIVE_VERSION_NAME_KEY);

        if (activeWebCode <= APP_VERSION_CODE) {
          // Running the APK's built-in bundle (e.g. fresh APK install)
          localStorage.removeItem(LIVE_VERSION_CODE_KEY);
          localStorage.removeItem(LIVE_VERSION_NAME_KEY);
          if (isMounted) setCurrentVersionName(APP_VERSION_NAME);
        } else if (savedCode === activeWebCode && savedName && isMounted) {
          setCurrentVersionName(savedName);
        }
      } catch (err) {
        console.warn('CapacitorUpdater.current notice:', err?.message || err);
      }

      // 3. Check Firebase for native APK update (`appVersion`) or live bundle update (`webUpdate`)
      try {
        const [apkConfig, webConfig] = await Promise.all([
          dbGetAppVersionConfig(),
          dbGetWebUpdateConfig()
        ]);
        const available = evaluateBestUpdate(APP_VERSION_CODE, activeWebCode, apkConfig, webConfig);
        if (!isMounted || !available) return;

        if (!available.forceUpdate) {
          try {
            const dismissed = sessionStorage.getItem(`${DISMISSED_KEY_PREFIX}${available.mode}_${available.versionCode}`);
            if (dismissed === '1') return;
          } catch (_e) {}
        }

        setUpdateInfo(available);
      } catch (err) {
        console.warn('App update check skipped:', err?.message || err);
      }
    };

    // Slight delay so initial screen renders smoothly first
    const timer = setTimeout(bootAndCheck, 1000);
    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (downloadListenerRef.current) {
        downloadListenerRef.current.remove().catch(() => {});
        downloadListenerRef.current = null;
      }
    };
  }, []);

  // Never interrupt the login screen; show the update popup only after the user is signed in
  if (!updateInfo || !userProfile || location.pathname === '/login') return null;

  const isLiveUpdate = updateInfo.mode === 'live';

  const handleLater = () => {
    if (updateInfo.forceUpdate || updating) return;
    try {
      sessionStorage.setItem(`${DISMISSED_KEY_PREFIX}${updateInfo.mode}_${updateInfo.versionCode}`, '1');
    } catch (_e) {}
    setUpdateInfo(null);
  };

  const handleUpdateNow = async () => {
    setErrorMsg('');
    setUpdating(true);

    if (isLiveUpdate) {
      setProgress(0);
      setStatusText(language === 'ta' ? 'புதுப்பிப்பு பதிவிறக்கப்படுகிறது...' : 'Downloading update...');
      try {
        if (downloadListenerRef.current) {
          await downloadListenerRef.current.remove().catch(() => {});
        }
        downloadListenerRef.current = await CapacitorUpdater.addListener('download', (info) => {
          if (typeof info?.percent === 'number') {
            setProgress(Math.max(0, Math.min(100, Math.round(info.percent))));
          }
        });

        const downloadOpts = {
          url: updateInfo.bundleUrl,
          version: String(updateInfo.versionCode)
        };
        if (updateInfo.checksum) {
          downloadOpts.checksum = updateInfo.checksum;
        }

        const bundle = await CapacitorUpdater.download(downloadOpts);

        setProgress(100);
        setStatusText(language === 'ta' ? 'புதுப்பிப்பு நிறுவப்படுகிறது...' : 'Applying update...');

        try {
          localStorage.setItem(LIVE_VERSION_CODE_KEY, String(updateInfo.versionCode));
          localStorage.setItem(LIVE_VERSION_NAME_KEY, updateInfo.versionName);
        } catch (_e) {}

        // Immediately switches to the new bundle and reloads the app
        await CapacitorUpdater.set(bundle);
      } catch (err) {
        console.error('Live update failed:', err);
        const detail = err?.message ? ` (${err.message})` : '';
        setErrorMsg(
          language === 'ta'
            ? `புதுப்பிப்பைப் பதிவிறக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.${detail}`
            : `Download failed. Please check your internet connection and try again.${detail}`
        );
        setUpdating(false);
        setStatusText('');
      } finally {
        if (downloadListenerRef.current) {
          await downloadListenerRef.current.remove().catch(() => {});
          downloadListenerRef.current = null;
        }
      }
      return;
    }

    // Native APK update fallback
    try {
      await Browser.open({ url: updateInfo.apkUrl });
    } catch (_err) {
      if (typeof window !== 'undefined') {
        window.open(updateInfo.apkUrl, '_system');
      }
    } finally {
      setUpdating(false);
    }
  };

  const notesLines = updateInfo.releaseNotes
    ? updateInfo.releaseNotes
        .split(/\r?\n/)
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean)
    : [];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
    >
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Top gradient accent */}
        <div className="h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

        <div className="p-6 space-y-4">
          {/* Header */}
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
              {isLiveUpdate ? <Zap className="h-7 w-7" /> : <Sparkles className="h-7 w-7" />}
            </div>
            <h2 id="app-update-title" className="text-lg font-black tracking-tight text-slate-900">
              {language === 'ta' ? 'புதிய புதுப்பிப்பு உள்ளது!' : 'New Update Available!'}
            </h2>

            {/* Version transition pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold">
              <span className="text-slate-500">v{currentVersionName}</span>
              <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">v{updateInfo.versionName}</span>
            </div>

            {isLiveUpdate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-black text-teal-700 uppercase tracking-wider">
                <Zap className="h-3 w-3" />
                {language === 'ta' ? 'உடனடி புதுப்பிப்பு • APK தேவையில்லை' : 'Instant Update • No APK Needed'}
              </span>
            )}
          </div>

          {/* Release notes */}
          {notesLines.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {language === 'ta' ? 'புதிய மாற்றங்கள்' : "What's New"}
              </p>
              <ul className="space-y-1 text-xs font-semibold text-slate-700">
                {notesLines.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Download progress bar (for live update) */}
          {updating && isLiveUpdate && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  {statusText}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-200/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error message */}
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Safety hint */}
          {!updating && (
            <div className="flex items-center gap-2 rounded-xl bg-sky-50/80 border border-sky-200/70 px-3 py-2 text-[11px] font-semibold text-sky-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                {isLiveUpdate
                  ? language === 'ta'
                    ? 'ஆப் உள்ளேயே புதுப்பிக்கப்படும். உங்கள் தரவு பாதுகாப்பாக இருக்கும்.'
                    : 'Updates right inside the app. All your farm data stays safe.'
                  : language === 'ta'
                    ? 'பதிவிறக்கம் முடிந்ததும் "Install" அழுத்தவும். உங்கள் தரவு பாதுகாப்பாக இருக்கும்.'
                    : 'Tap Install once downloaded. All your farm data stays safe.'}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className={`grid gap-2.5 pt-1 ${updateInfo.forceUpdate ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {!updateInfo.forceUpdate && (
              <button
                type="button"
                onClick={handleLater}
                disabled={updating}
                className="rounded-xl border border-slate-200 bg-white py-2.5 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                {language === 'ta' ? 'பின்னர்' : 'Later'}
              </button>
            )}
            <button
              type="button"
              onClick={handleUpdateNow}
              disabled={updating}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2.5 px-4 text-xs font-black text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-95 transition-all disabled:opacity-70 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>
                {updating
                  ? (language === 'ta' ? 'புதுப்பிக்கிறது...' : 'Updating...')
                  : errorMsg
                    ? (language === 'ta' ? 'மீண்டும் முயற்சி' : 'Retry Update')
                    : (language === 'ta' ? 'இப்போது புதுப்பி' : 'Update Now')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
