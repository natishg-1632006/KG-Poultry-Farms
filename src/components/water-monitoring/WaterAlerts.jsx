import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Bell, AlertTriangle, CheckCircle, Info, X, Trash2 } from 'lucide-react';

export const WaterAlerts = ({
  alerts = [],
  tankName,
  onDismiss,
  onClearAll
}) => {
  const { language } = useLanguage();

  if (alerts.length === 0) {
    return null;
  }

  const getAlertStyles = (level) => {
    switch (level) {
      case 'warning':
      case 'danger':
        return {
          card: 'bg-rose-50 border-rose-200 text-rose-900',
          icon: <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />,
          badge: 'bg-rose-100 text-rose-800'
        };
      case 'success':
        return {
          card: 'bg-emerald-50 border-emerald-200 text-emerald-900',
          icon: <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />,
          badge: 'bg-emerald-100 text-emerald-800'
        };
      case 'info':
      default:
        return {
          card: 'bg-cyan-50 border-cyan-200 text-cyan-900',
          icon: <Info className="h-4 w-4 text-cyan-600 shrink-0 mt-0.5" />,
          badge: 'bg-cyan-100 text-cyan-800'
        };
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3 min-w-0">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-amber-500 animate-pulse" />
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
            {language === 'ta' ? 'உருவகப்படுத்தப்பட்ட எச்சரிக்கைகள்' : 'Simulated Alerts'} ({alerts.length})
          </h4>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="text-[10px] font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
          <span>{language === 'ta' ? 'அனைத்தும் நீக்கு' : 'Clear All'}</span>
        </button>
      </div>

      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
        {alerts.map((alert) => {
          const style = getAlertStyles(alert.level);
          return (
            <div
              key={alert.id}
              className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs transition-all animate-in fade-in duration-150 ${style.card}`}
            >
              <div className="flex items-start gap-2 min-w-0">
                {style.icon}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-black text-slate-900 text-xs">{alert.title}</span>
                    <span className="text-[10px] font-mono text-slate-400">{alert.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{alert.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(alert.id)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md hover:bg-black/5 shrink-0 cursor-pointer"
                title="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
