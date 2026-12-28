import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { FlaskConical, Radio, Sparkles, Activity } from 'lucide-react';

export const WaterModeToggle = ({ mode, onChange }) => {
  const { language } = useLanguage();

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3">
      {/* Mode Switch Container */}
      <div className="relative flex w-full sm:w-auto items-center rounded-2xl bg-slate-200/90 p-1 shadow-inner border border-slate-300/80">
        {/* Simulation Mode Button */}
        <button
          type="button"
          onClick={() => onChange('SIMULATION')}
          className={`relative z-10 flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all duration-200 cursor-pointer ${
            mode === 'SIMULATION'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/25 scale-[1.02]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/40'
          }`}
        >
          <FlaskConical className={`h-4 w-4 ${mode === 'SIMULATION' ? 'animate-bounce' : ''}`} style={{ animationDuration: '2s' }} />
          <span>{language === 'ta' ? 'உருவகப்படுத்துதல்' : 'Simulation Mode'}</span>
          <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
            mode === 'SIMULATION'
              ? 'bg-white/20 text-white'
              : 'bg-slate-300 text-slate-700'
          }`}>
            Test
          </span>
        </button>

        {/* Original Mode Button */}
        <button
          type="button"
          onClick={() => onChange('ORIGINAL')}
          className={`relative z-10 flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition-all duration-200 cursor-pointer ${
            mode === 'ORIGINAL'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 scale-[1.02]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/40'
          }`}
        >
          <Radio className="h-4 w-4" />
          <span>{language === 'ta' ? 'அசல் நேரலை' : 'Original Mode'}</span>
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
            mode === 'ORIGINAL'
              ? 'bg-emerald-400/30 text-white border border-emerald-300/40'
              : 'bg-slate-300 text-slate-700'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${mode === 'ORIGINAL' ? 'bg-emerald-200 animate-ping' : 'bg-slate-400'}`} />
            Live
          </span>
        </button>
      </div>
    </div>
  );
};
