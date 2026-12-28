import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Download, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { dbGetAppVersionConfig } from '../../services/dbService';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../../constants/appVersion';
import { evaluateAppUpdate } from '../../utils/appUpdate';

const DISMISSED_KEY_PREFIX = 'kg_update_dismissed_v_';

export const AppUpdateModal = () => {
  const { language } = useLanguage();
  const [updateInfo, setUpdateInfo] = useState(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    // Only check for APK updates inside the native Android/iOS app (not web browser)
    if (!Capacitor.isNativePlatform()) return;

    let isMounted = true;
    const checkForUpdate = async () => {
      try {
        const remoteConfig = await dbGetAppVersionConfig();
        const available = evaluateAppUpdate(APP_VERSION_CODE, remoteConfig);
        if (!isMounted || !available) return;

        if (!available.forceUpdate) {
          try {
            const dismissed = sessionStorage.getItem(`${DISMISSED_KEY_PREFIX}${available.versionCode}`);
            if (dismissed === '1') return;
          } catch (_e) {}
        }

        setUpdateInfo(available);
      } catch (err) {
        console.warn('App update check skipped:', err?.message || err);
      }
    };

    // Slight delay so initial screen renders smoothly first
    const timer = setTimeout(checkForUpdate, 1200);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  if (!updateInfo) return null;

  const handleLater = () => {
    if (updateInfo.forceUpdate) return;
    try {
      sessionStorage.setItem(`${DISMISSED_KEY_PREFIX}${updateInfo.versionCode}`, '1');
    } catch (_e) {}
    setUpdateInfo(null);
  };

  const handleUpdateNow = async () => {
    setOpening(true);
    try {
      await Browser.open({ url: updateInfo.apkUrl });
    } catch (_err) {
      if (typeof window !== 'undefined') {
        window.open(updateInfo.apkUrl, '_system');
      }
    } finally {
      setOpening(false);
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
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 id="app-update-title" className="text-lg font-black tracking-tight text-slate-900">
              {language === 'ta' ? 'புதிய புதுப்பிப்பு உள்ளது!' : 'New Update Available!'}
            </h2>

            {/* Version transition pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold">
              <span className="text-slate-500">v{APP_VERSION_NAME}</span>
              <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">v{updateInfo.versionName}</span>
            </div>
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

          {/* Safety hint */}
          <div className="flex items-center gap-2 rounded-xl bg-sky-50/80 border border-sky-200/70 px-3 py-2 text-[11px] font-semibold text-sky-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-sky-600" />
            <span>
              {language === 'ta'
                ? 'பதிவிறக்கம் முடிந்ததும் "Install" அழுத்தவும். உங்கள் தரவு பாதுகாப்பாக இருக்கும்.'
                : 'Tap Install once downloaded. All your farm data stays safe.'}
            </span>
          </div>

          {/* Actions */}
          <div className={`grid gap-2.5 pt-1 ${updateInfo.forceUpdate ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {!updateInfo.forceUpdate && (
              <button
                type="button"
                onClick={handleLater}
                disabled={opening}
                className="rounded-xl border border-slate-200 bg-white py-2.5 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
              >
                {language === 'ta' ? 'பின்னர்' : 'Later'}
              </button>
            )}
            <button
              type="button"
              onClick={handleUpdateNow}
              disabled={opening}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2.5 px-4 text-xs font-black text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>
                {opening
                  ? (language === 'ta' ? 'திறக்கிறது...' : 'Opening...')
                  : (language === 'ta' ? 'இப்போது புதுப்பி' : 'Update Now')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
