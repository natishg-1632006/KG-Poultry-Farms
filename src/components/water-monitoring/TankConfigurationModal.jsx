import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Modal } from '../common/Modal';
import { Settings, Check, AlertCircle, RotateCcw, Save } from 'lucide-react';
import { calculateUsableHeight } from '../../utils/waterCalculations';

export const TankConfigurationModal = ({
  isOpen,
  onClose,
  tankId,
  tankName,
  config,
  onSaveConfig
}) => {
  const { language } = useLanguage();
  const [formData, setFormData] = useState({ ...config });
  const [errors, setErrors] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({ ...config });
      setErrors({});
      setSavedSuccess(false);
    }
  }, [isOpen, config]);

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
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 1000);
    }
  };

  const handleResetDefaults = () => {
    setFormData({ ...config });
    setErrors({});
    setSavedSuccess(false);
  };

  // Live Calculations Preview
  const computedUsableHeight = calculateUsableHeight(
    formData.height,
    formData.overflowBelowTop,
    formData.minimumAboveBottom
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${tankName} • ${language === 'ta' ? 'அளவு & உணரி கட்டமைப்பு' : 'Tank & Sensor Configuration'}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSave} className="space-y-5 select-none">
        {/* Top Info Banner */}
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80 text-xs text-slate-600">
          <p className="leading-relaxed">
            {language === 'ta'
              ? 'தொட்டியின் கொள்ளளவு, உயரம் மற்றும் மீயொலி உணரி அளவுருக்களை மாற்றியமைக்கலாம். மாற்றங்கள் உடனடியாக நிகழ்நேர கணிப்புகளில் புதுப்பிக்கப்படும்.'
              : 'Configure physical tank dimensions and ultrasonic sensor cutoffs. Changes update all live percentage and litre metrics immediately.'}
          </p>
        </div>

        {/* Input Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 1. Tank Capacity */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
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
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'மொத்த தொட்டி உயரம் (செ.மீ) *' : 'Total Tank Height (cm) *'}
            </label>
            <input
              type="number"
              step="0.5"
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

          {/* 3. Overflow Below Top */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'மேல் வழிதல் இடைவெளி (செ.மீ) *' : 'Overflow Distance Below Top (cm) *'}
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

          {/* 4. Minimum Usable Level Above Bottom */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'குறைந்தபட்ச அடித்தள இடைவெளி (செ.மீ) *' : 'Minimum Level Above Bottom (cm) *'}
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

          {/* 5. Low-Water Threshold */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'குறைந்த நீர் எச்சரிக்கை வரம்பு (%) *' : 'Low-Water Threshold (%) *'}
            </label>
            <input
              type="number"
              step="1"
              min="0"
              max="100"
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
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'உணரி அளவுத்திருத்த வேறுபாடு (செ.மீ)' : 'Sensor Calibration Offset (cm)'}
            </label>
            <input
              type="number"
              step="0.1"
              value={formData.calibrationOffset ?? 0}
              onChange={(e) => handleChange('calibrationOffset', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
              placeholder="e.g. 0.0"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              {language === 'ta' ? 'உணரியின் உயரத்தை சரிசெய்ய' : 'Fine-tune acoustic sensor mount distance'}
            </p>
          </div>
        </div>

        {/* Live Calculation Preview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 p-2.5 text-center border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {language === 'ta' ? 'பயன்பாட்டு உயரம்' : 'Usable Height'}
            </span>
            <span className="text-sm font-black text-slate-800">{computedUsableHeight} cm</span>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 text-center border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {language === 'ta' ? 'அதிகபட்ச நீர்' : 'Nominal Vol'}
            </span>
            <span className="text-sm font-black text-slate-800">{formData.capacity} L</span>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 text-center border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {language === 'ta' ? '100% தூரம்' : 'Sensor @ 100%'}
            </span>
            <span className="text-sm font-black text-slate-800">{formData.overflowBelowTop} cm</span>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 text-center border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              {language === 'ta' ? '0% தூரம்' : 'Sensor @ 0%'}
            </span>
            <span className="text-sm font-black text-slate-800">
              {Number(formData.overflowBelowTop) + computedUsableHeight} cm
            </span>
          </div>
        </div>

        {/* Global Configuration Validation Error */}
        {errors.general && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-800 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errors.general}</span>
          </div>
        )}

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{language === 'ta' ? 'முந்தைய மதிப்பு' : 'Reset'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
            >
              {language === 'ta' ? 'ரத்து' : 'Cancel'}
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20 active:scale-95 cursor-pointer"
            >
              {savedSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5 animate-bounce" />
                  <span>{language === 'ta' ? 'சேமிக்கப்பட்டது!' : 'Saved!'}</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{language === 'ta' ? 'சேமி' : 'Save Configuration'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
