import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { MEDICINE_STATUS } from '../../utils/waterStatus';
import { Pill, History, AlertCircle, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

export const MedicineControl = ({
  tankId,
  tankName,
  medicineStatus,
  medicineHistory,
  lowWaterThreshold,
  onAddMedicine
}) => {
  const { language } = useLanguage();
  const [showHistory, setShowHistory] = useState(false);

  const isFilled = medicineStatus === MEDICINE_STATUS.FILLED;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Pill className="h-4 w-4 text-purple-600" />
          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800">
            {language === 'ta' ? 'மருந்து கலவை மேலாண்மை' : 'Tank Medicine Control'}
          </h3>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          {language === 'ta' ? 'வன்பொருள் பொத்தான் உருவகப்படுத்துதல்' : 'Hardware Button Simulator'}
        </span>
      </div>

      {/* Main Physical Push Button Simulation */}
      <div className="rounded-xl bg-purple-50/70 p-4 border border-purple-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${isFilled ? 'bg-purple-600 animate-ping' : 'bg-slate-300'}`} />
              <span className="text-xs font-black uppercase tracking-wider text-purple-950">
                {isFilled
                  ? (language === 'ta' ? 'மருந்து கலக்கப்பட்டுள்ளது' : 'Medicine Active In Tank')
                  : (language === 'ta' ? 'மருந்து கலக்கப்படவில்லை' : 'No Medicine In Tank')}
              </span>
            </div>
            <p className="text-[11px] text-purple-800/80 mt-1 leading-snug">
              {language === 'ta'
                ? `தண்ணீர் ${lowWaterThreshold}% கீழே செல்லும்போது தானாகவே மீட்டமைக்கப்படும்.`
                : `Resets automatically when water drops to or below ${lowWaterThreshold}%.`}
            </p>
          </div>

          {/* THE PHYSICAL PUSH BUTTON SIMULATION: "Medicine Added" */}
          <button
            type="button"
            onClick={onAddMedicine}
            disabled={isFilled}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer shrink-0 ${
              isFilled
                ? 'bg-purple-200 text-purple-800 cursor-not-allowed opacity-80'
                : 'bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white shadow-purple-500/25 ring-2 ring-purple-400/40'
            }`}
            title="Simulate pressing the physical button on the tank"
          >
            <Pill className="h-4 w-4" />
            <span>{language === 'ta' ? 'மருந்து சேர்க்கப்பட்டது' : 'Medicine Added'}</span>
            <Sparkles className="h-3.5 w-3.5 opacity-80" />
          </button>
        </div>

        <div className="flex items-start gap-1.5 text-[10px] text-purple-900/70 bg-white/80 p-2 rounded-lg border border-purple-100">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-purple-600 mt-0.5" />
          <span>
            {language === 'ta'
              ? 'குறிப்பு: இது பண்ணை தொட்டியின் அருகே பொருத்தப்படும் நேரடி வன்பொருள் புஷ்-பட்டன் உருவகப்படுத்துதல் ஆகும்.'
              : 'Simulates the physical push-button switch installed near the tank.'}
          </span>
        </div>
      </div>

      {/* Expandable In-Memory Event History Log */}
      <div>
        <button
          type="button"
          onClick={() => setShowHistory(prev => !prev)}
          className="flex w-full items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 p-1"
        >
          <span className="flex items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {language === 'ta' ? 'மருந்து பதிவு வரலாறு' : 'Medicine Event History'} ({medicineHistory.length})
            </span>
          </span>
          {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showHistory && (
          <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-2.5 space-y-1.5">
            {medicineHistory.length === 0 ? (
              <p className="text-[11px] text-center text-slate-400 py-3">
                {language === 'ta' ? 'இதுவரை பதிவுகள் ஏதுமில்லை' : 'No medicine events recorded yet.'}
              </p>
            ) : (
              medicineHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg bg-white p-2 border border-slate-200/60 text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${
                      item.eventType === 'MEDICINE_ADDED' ? 'bg-purple-600' : 'bg-amber-500'
                    }`} />
                    <span className="font-bold text-slate-800">
                      {item.eventType === 'MEDICINE_ADDED' ? 'Medicine Added' : 'Auto Reset (Low Water)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-[10px]">
                    {item.litres !== undefined && <span>{item.litres} L</span>}
                    <span>{item.timestamp}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
