export const OTHER_CATEGORY_VALUE = 'Other';

export const INCOME_CATEGORIES = [
  { value: 'Manure', en: 'Manure', ta: 'எரு' },
  { value: 'Empty Bag', en: 'Empty Bag', ta: 'காலிப் பை' },
  { value: 'Final Amount Given by Company', en: 'Final Amount Given by Company', ta: 'நிறுவனம் வழங்கிய இறுதி தொகை' },
  { value: OTHER_CATEGORY_VALUE, en: 'Other (Manual Entry)', ta: 'மற்றவை (கைமுறை உள்ளீடு)' }
];

export const EXPENSE_CATEGORIES = [
  { value: 'Brooding', en: 'Brooding', ta: 'குஞ்சு சூடேற்றம் (Brooding)' },
  { value: 'Electricity Bill', en: 'Electricity Bill', ta: 'மின்சார கட்டணம்' },
  { value: 'Coco Peat', en: 'Coco Peat', ta: 'கோகோ பீட் (Coco Peat)' },
  { value: 'Cleaning', en: 'Cleaning', ta: 'சுத்தம் செய்தல்' },
  { value: OTHER_CATEGORY_VALUE, en: 'Other (Manual Entry)', ta: 'மற்றவை (கைமுறை உள்ளீடு)' }
];

export function isPresetFinanceCategory(type, value) {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.some(c => c.value === value && c.value !== OTHER_CATEGORY_VALUE);
}

export function getFinanceCategoryLabel(type, value, language = 'en') {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const found = list.find(c => c.value === value);
  if (!found) return value || (language === 'ta' ? 'மற்றவை' : 'Other');
  return language === 'ta' ? found.ta : found.en;
}
