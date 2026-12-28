import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import CustomDatePicker from '../common/CustomDatePicker';
import CustomSelect from '../common/CustomSelect';
import { useLanguage } from '../../context/LanguageContext';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES, OTHER_CATEGORY_VALUE, isPresetFinanceCategory } from '../../constants/financeCategories';
import { TrendingUp, TrendingDown, Save, AlertCircle } from 'lucide-react';

/**
 * Reusable modal to add or edit an Income or Expense entry for any batch
 * (Draft, Active, or Completed — intentionally unrestricted by batch status or date).
 */
export const FinanceEntryModal = ({
  isOpen,
  onClose,
  onSave,
  initialEntry = null,
  defaultType = 'expense',
  batchLabel = ''
}) => {
  const { language } = useLanguage();
  const todayIso = new Date().toISOString().split('T')[0];

  const [type, setType] = useState(defaultType);
  const [date, setDate] = useState(todayIso);
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialEntry) {
      const entryType = initialEntry.type === 'income' ? 'income' : 'expense';
      const existingCat = initialEntry.category || '';
      setType(entryType);
      setDate(initialEntry.date || todayIso);
      if (isPresetFinanceCategory(entryType, existingCat)) {
        setCategory(existingCat);
        setCustomCategory('');
      } else if (existingCat) {
        setCategory(OTHER_CATEGORY_VALUE);
        setCustomCategory(existingCat === OTHER_CATEGORY_VALUE ? '' : existingCat);
      } else {
        setCategory(entryType === 'income' ? INCOME_CATEGORIES[0].value : EXPENSE_CATEGORIES[0].value);
        setCustomCategory('');
      }
      setAmount(initialEntry.amount !== undefined && initialEntry.amount !== null ? String(initialEntry.amount) : '');
      setNotes(initialEntry.notes || '');
    } else {
      const nextType = defaultType === 'income' ? 'income' : 'expense';
      setType(nextType);
      setDate(todayIso);
      setCategory(nextType === 'income' ? INCOME_CATEGORIES[0].value : EXPENSE_CATEGORIES[0].value);
      setCustomCategory('');
      setAmount('');
      setNotes('');
    }
  }, [isOpen, initialEntry, defaultType]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.some(c => c.value === category)) {
      setCategory(list[0].value);
      setCustomCategory('');
    }
    setError('');
  };

  const categoryOptions = (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => ({
    value: c.value,
    label: language === 'ta' ? c.ta : c.en
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const amt = Number(amount);
    if (!amount || !isFinite(amt) || amt <= 0) {
      setError(
        language === 'ta'
          ? 'சரியான தொகையை (0-க்கு மேல்) உள்ளிடவும்.'
          : 'Please enter a valid amount greater than ₹0.'
      );
      return;
    }

    if (!date) {
      setError(language === 'ta' ? 'தேதியைத் தேர்ந்தெடுக்கவும்.' : 'Please select a date.');
      return;
    }

    const isOther = category === OTHER_CATEGORY_VALUE;
    const finalCategory = isOther
      ? customCategory.trim()
      : (category || (type === 'income' ? INCOME_CATEGORIES[0].value : EXPENSE_CATEGORIES[0].value));

    if (isOther && !finalCategory) {
      setError(
        language === 'ta'
          ? 'மற்றவை வகையின் பெயரை உள்ளிடவும்.'
          : 'Please enter a custom category name.'
      );
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...(initialEntry || {}),
        type,
        date,
        category: finalCategory,
        amount: parseFloat(amt.toFixed(2)),
        notes: notes.trim()
      });
      onClose();
    } catch (err) {
      setError(err?.message || (language === 'ta' ? 'சேமிக்க முடியவில்லை.' : 'Failed to save entry.'));
    } finally {
      setSaving(false);
    }
  };

  const isIncome = type === 'income';
  const title = initialEntry
    ? language === 'ta'
      ? `${isIncome ? 'வரவு' : 'செலவு'} பதிவைத் திருத்து${batchLabel ? ` • ${batchLabel}` : ''}`
      : `Edit ${isIncome ? 'Income' : 'Expense'}${batchLabel ? ` • ${batchLabel}` : ''}`
    : language === 'ta'
      ? `புதிய ${isIncome ? 'வரவு' : 'செலவு'} பதிவு${batchLabel ? ` • ${batchLabel}` : ''}`
      : `Add ${isIncome ? 'Income' : 'Expense'}${batchLabel ? ` • ${batchLabel}` : ''}`;

  return (
    <Modal isOpen={isOpen} onClose={() => !saving && onClose()} title={title} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Type Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200/80">
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all cursor-pointer ${
              isIncome
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-600/25'
                : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-4 w-4 shrink-0" />
            <span>{language === 'ta' ? 'வரவு (Income)' : 'Income'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition-all cursor-pointer ${
              !isIncome
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/25'
                : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="h-4 w-4 shrink-0" />
            <span>{language === 'ta' ? 'செலவு (Expense)' : 'Expense'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'தேதி *' : 'Date *'}
            </label>
            <CustomDatePicker value={date} onChange={(dStr) => setDate(dStr)} />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'வகை *' : 'Category *'}
            </label>
            <CustomSelect
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value;
                setCategory(nextCat);
                if (nextCat !== OTHER_CATEGORY_VALUE) {
                  setCustomCategory('');
                }
                setError('');
              }}
              options={categoryOptions}
              className="w-full justify-between border-slate-200 bg-white py-2 px-3 text-xs font-bold text-slate-900 shadow-2xs"
            />
          </div>
        </div>

        {category === OTHER_CATEGORY_VALUE && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ta' ? 'வகை பெயர் (கைமுறை உள்ளீடு) *' : 'Enter Custom Category Name *'}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={customCategory}
              onChange={(e) => {
                setCustomCategory(e.target.value);
                setError('');
              }}
              placeholder={
                isIncome
                  ? language === 'ta'
                    ? 'எ.கா. கூடுதல் விற்பனை, போனஸ்...'
                    : 'e.g. Extra bird sale, Bonus...'
                  : language === 'ta'
                    ? 'எ.கா. கூலி, போக்குவரத்து, பழுதுபார்ப்பு...'
                    : 'e.g. Labor, Transport, Repairs...'
              }
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {language === 'ta' ? 'தொகை (₹) *' : 'Amount (₹) *'}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-500">
              ₹
            </span>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 25000"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-3 text-sm font-black text-slate-900 focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {language === 'ta' ? 'குறிப்பு / விவரம் (விருப்பம்)' : 'Notes / Description (Optional)'}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              isIncome
                ? language === 'ta'
                  ? 'எ.கா. வியாபாரி பெயர், ரசீது எண்...'
                  : 'e.g. Trader payment, bill #, bird sale batch...'
                : language === 'ta'
                  ? 'எ.கா. பில் எண், விற்பனையாளர் பெயர்...'
                  : 'e.g. Bill #, vendor name, payment mode...'
            }
            className="w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-600/20 resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {language === 'ta' ? 'ரத்து' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black text-white shadow-sm transition-all active:scale-95 disabled:opacity-50 cursor-pointer ${
              isIncome
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/25 hover:from-amber-600 hover:to-orange-600'
            }`}
          >
            <Save className="h-4 w-4" />
            <span>
              {saving
                ? language === 'ta' ? 'சேமிக்கிறது...' : 'Saving...'
                : initialEntry
                  ? language === 'ta' ? 'புதுப்பி' : 'Update Entry'
                  : language === 'ta' ? 'சேமி' : 'Save Entry'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
