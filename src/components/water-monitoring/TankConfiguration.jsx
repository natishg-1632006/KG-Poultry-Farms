import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Settings, ChevronDown, ChevronUp, Check, AlertCircle, RotateCcw } from 'lucide-react';

export const TankConfiguration = ({
  tankId,
  tankName,
  config,
  onSaveConfig
}) => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({ ...config });
  const [errors, setErrors] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setSavedSuccess(false);
    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const result = onSaveConfig(formData);
    if (result && !result.success) {
      setErrors(result.errors || {});
    } else {
      setErrors({});
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  const handleResetDefaults = () => {
    setFormData({ ...config });
    setErrors({});
    setSavedSuccess(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-3 min-w-0">
      {/* Header Accordion Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="flex w-full items-center justify-between text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-emerald-600" />
          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800">
            {language === 'ta' ? 'தொட்டி அளவு & உணரிக் கட்டமைப்பு' : 'Tank & Sensor Configuration'}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <span>{isOpen ? (language === 'ta' ? 'மறை' : 'Hide') : (language === 'ta' ? 'மாற்று' : 'Configure')}</span>
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {/* Accordion Body */}
      {isOpen && (
        <form onSubmit={handleSave} className="space-y-4 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* 1. Tank Capacity */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'தொட்டி கொள்ளளவு (லிட்டர்) *' : 'Tank Capacity (Litres) *'}
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={formData.capacity}
                onChange={(e) => handleChange('capacity', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.capacity ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 1500"
              />
              {errors.capacity && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.capacity}</span>
                </p>
              )}
            </div>

            {/* 2. Tank Total Height */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'மொத்த தொட்டி உயரம் (செ.மீ) *' : 'Total Tank Height (cm) *'}
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={formData.height}
                onChange={(e) => handleChange('height', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.height ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 180"
              />
              {errors.height && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.height}</span>
                </p>
              )}
            </div>

            {/* 3. Overflow Distance Below Top */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'மேலிருந்து நிரம்பி வழியும் அளவு (செ.மீ) *' : 'Overflow Below Top (cm) *'}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={formData.overflowBelowTop}
                onChange={(e) => handleChange('overflowBelowTop', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.overflowBelowTop ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 20"
              />
              {errors.overflowBelowTop && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.overflowBelowTop}</span>
                </p>
              )}
            </div>

            {/* 4. Minimum Water Level Above Bottom */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'அடியிலிருந்து குறைந்தபட்ச மட்டம் (செ.மீ) *' : 'Min Level Above Bottom (cm) *'}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={formData.minimumAboveBottom}
                onChange={(e) => handleChange('minimumAboveBottom', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.minimumAboveBottom ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 10"
              />
              {errors.minimumAboveBottom && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.minimumAboveBottom}</span>
                </p>
              )}
            </div>

            {/* 5. Low-Water Warning Threshold */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'குறைந்த நீர் எச்சரிக்கை வரம்பு (%) *' : 'Low-Water Threshold (%) *'}
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="99"
                value={formData.lowWaterThreshold}
                onChange={(e) => handleChange('lowWaterThreshold', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.lowWaterThreshold ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 20"
              />
              {errors.lowWaterThreshold && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.lowWaterThreshold}</span>
                </p>
              )}
            </div>

            {/* 6. Sensor Calibration Offset */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta' ? 'உணரி அளவுத்திருத்த இழப்பீடு (செ.மீ)' : 'Sensor Offset Calibration (cm)'}
              </label>
              <input
                type="number"
                step="0.5"
                value={formData.calibrationOffset}
                onChange={(e) => handleChange('calibrationOffset', Number(e.target.value))}
                className={`w-full rounded-xl border p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 ${
                  errors.calibrationOffset ? 'border-rose-300 focus:ring-rose-500/20' : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-500/20'
                }`}
                placeholder="e.g. 0"
              />
              {errors.calibrationOffset && (
                <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{errors.calibrationOffset}</span>
                </p>
              )}
            </div>
          </div>

          {/* Usable Height Cross-Validation Error */}
          {errors.usableHeight && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 font-bold border border-rose-200 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errors.usableHeight}</span>
            </div>
          )}

          {/* Success Banner */}
          {savedSuccess && (
            <div className="rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-800 font-bold border border-emerald-200 flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{language === 'ta' ? 'தொட்டி அமைப்புகள் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டன!' : 'Tank configuration successfully updated!'}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{language === 'ta' ? 'மீட்டமை' : 'Revert'}</span>
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-xs font-black shadow-sm transition-all"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{language === 'ta' ? 'அமைப்புகளைச் சேமி' : 'Apply Configuration'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
