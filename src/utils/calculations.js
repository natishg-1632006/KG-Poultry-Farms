/**
 * Calculation engine for KG Poultry Farms Management System
 */

import { FEED_DEDUCTION_ORDER, KG_PER_BAG, CFCR_STANDARD_WEIGHT_KG, CFCR_CORRECTION_FACTOR } from '../constants/companyTargets';

/**
 * Convert feed bags to kilograms
 * @param {number} bags 
 * @param {number} [kgPerBag=70] 
 * @returns {number}
 */
export function bagsToKg(bags, kgPerBag = KG_PER_BAG) {
  const b = Number(bags) || 0;
  return parseFloat((b * kgPerBag).toFixed(2));
}

/**
 * Convert kilograms to feed bags
 * @param {number} kg 
 * @param {number} [kgPerBag=70] 
 * @returns {number}
 */
export function kgToBags(kg, kgPerBag = KG_PER_BAG) {
  const k = Number(kg) || 0;
  return parseFloat((k / kgPerBag).toFixed(1));
}

/**
 * Format feed stock string cleanly in Bags only
 * @param {number} kgAmount 
 * @returns {string} e.g. "7.1 Bags"
 */
export function formatFeedStock(kgAmount) {
  const k = Number(kgAmount) || 0;
  const bags = parseFloat((k / KG_PER_BAG).toFixed(1));
  return `${bags} Bags`;
}

/**
 * Calculates remaining chicken count after mortality
 * @param {number} previousRemaining 
 * @param {number} mortalityCount 
 * @returns {number}
 */
export function calculateRemainingChickens(previousRemaining, mortalityCount) {
  const prev = Number(previousRemaining) || 0;
  const mort = Number(mortalityCount) || 0;

  if (mort < 0) {
    throw new Error('Mortality count cannot be negative.');
  }

  if (mort > prev) {
    throw new Error(`Mortality count (${mort}) cannot exceed remaining chicken count (${prev}).`);
  }

  return prev - mort;
}

/**
 * Total chicken count from box count and count per box
 * @param {number} totalBoxCount 
 * @param {number} chickenCountPerBox 
 * @returns {number}
 */
export function calculateTotalChickenCount(totalBoxCount, chickenCountPerBox) {
  const boxes = Number(totalBoxCount) || 0;
  const perBox = Number(chickenCountPerBox) || 0;
  return Math.max(0, boxes * perBox);
}

/**
 * Box set weight calculations
 * @param {number} loadedWeight 
 * @param {number} emptyBoxWeight 
 * @param {number} chickenCount 
 * @returns {{ totalChickenWeight: number, averageChickenWeight: number }}
 */
export function calculateBoxSetWeights(loadedWeight, emptyBoxWeight = 5, chickenCount = 0) {
  const loaded = Number(loadedWeight) || 0;
  const empty = Number(emptyBoxWeight) || 0;
  const count = Number(chickenCount) || 0;

  const totalChickenWeight = loaded > 0 ? Math.max(0, parseFloat((loaded - empty).toFixed(2))) : 0;
  const averageChickenWeight = count > 0 && loaded > 0 
    ? parseFloat((totalChickenWeight / count).toFixed(3)) 
    : 0;

  return {
    totalChickenWeight,
    averageChickenWeight,
    isPendingLoad: !loaded || loaded <= 0
  };
}

/**
 * Adds (or subtracts) whole calendar days to a YYYY-MM-DD date string safely without timezone drift.
 * @param {string} dateStr YYYY-MM-DD
 * @param {number} days
 * @returns {string} YYYY-MM-DD
 */
export function addDaysToDateStr(dateStr, days) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '';
  const d = new Date(parts[0], parts[1] - 1, parts[2] + Number(days || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Resolves the effective Day 1 start date for daily records on a batch.
 * Uses explicit `startDate` if set; otherwise falls back to `chickArrivalDate + 1 day` for legacy batches.
 * @param {Object|string|null} batchOrArrivalDate Batch object or arrival date string YYYY-MM-DD
 * @param {string|null} [startDateOverride] Explicit startDate YYYY-MM-DD
 * @returns {string|null} YYYY-MM-DD or null
 */
export function getBatchStartDate(batchOrArrivalDate, startDateOverride = null) {
  const isObj = batchOrArrivalDate && typeof batchOrArrivalDate === 'object';
  const startDate = startDateOverride || (isObj ? batchOrArrivalDate.startDate : null);
  if (startDate && typeof startDate === 'string') {
    return startDate.trim() || null;
  }
  const arrivalDate = isObj ? batchOrArrivalDate.chickArrivalDate : batchOrArrivalDate;
  if (arrivalDate && typeof arrivalDate === 'string') {
    return addDaysToDateStr(arrivalDate.trim(), 1) || null;
  }
  return null;
}

/**
 * Validates record date against batch start date (or arrival date + 1 for legacy batches) and current date
 * @param {string} dateStr YYYY-MM-DD
 * @param {string} arrivalDateStr YYYY-MM-DD
 * @param {string} [todayStr] YYYY-MM-DD
 * @param {string|null} [startDateStr] Optional explicit Day 1 start date YYYY-MM-DD
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateRecordDate(dateStr, arrivalDateStr, todayStr = new Date().toISOString().split('T')[0], startDateStr = null) {
  if (!dateStr) {
    return { valid: false, message: 'Record date is required.' };
  }

  const minRecordDate = getBatchStartDate(arrivalDateStr, startDateStr);
  if (minRecordDate && dateStr < minRecordDate) {
    return { valid: false, message: `Daily record entries start from Day 1 (${minRecordDate}).` };
  }

  if (dateStr > todayStr) {
    return { valid: false, message: 'Future dates are not allowed.' };
  }

  return { valid: true };
}

/**
 * Calculates day index of batch (Day 1 = explicit startDate, or next day after arrival for legacy batches)
 * @param {string} arrivalDateStr YYYY-MM-DD
 * @param {string} recordDateStr YYYY-MM-DD
 * @param {string|null} [startDateStr] Optional explicit Day 1 start date YYYY-MM-DD
 * @returns {number}
 */
export function calculateDayOfBatch(arrivalDateStr, recordDateStr, startDateStr = null) {
  if (!recordDateStr) return 1;
  const effectiveStart = getBatchStartDate(arrivalDateStr, startDateStr);
  if (!effectiveStart) return 1;

  const sParts = effectiveStart.split('-').map(Number);
  const rParts = recordDateStr.split('-').map(Number);
  if (sParts.length !== 3 || rParts.length !== 3 || sParts.some(isNaN) || rParts.some(isNaN)) {
    return 1;
  }
  const startUtc = Date.UTC(sParts[0], sParts[1] - 1, sParts[2]);
  const recordUtc = Date.UTC(rParts[0], rParts[1] - 1, rParts[2]);
  const diffDays = Math.floor((recordUtc - startUtc) / (1000 * 3600 * 24)) + 1;
  return Math.max(1, diffDays);
}

/**
 * Deducts feed consumption following strict deduction order: Pre-Starter -> Starter -> Finisher
 * @param {Object} currentStock { 'Pre-Starter': number, 'Starter': number, 'Finisher': number }
 * @param {string} specifiedFeedType Optional feed type if user specifies exact feed used
 * @param {number} consumptionAmount Amount in kg
 * @returns {{ updatedStock: Object, deductedByType: Object }}
 */
export function deductFeedStock(currentStock = {}, specifiedFeedType = null, consumptionAmount = 0) {
  const stock = {
    'Pre-Starter': Number(currentStock['Pre-Starter']) || 0,
    'Starter': Number(currentStock['Starter']) || 0,
    'Finisher': Number(currentStock['Finisher']) || 0
  };

  let remainingToDeduct = Number(consumptionAmount) || 0;
  const deductedByType = {
    'Pre-Starter': 0,
    'Starter': 0,
    'Finisher': 0
  };

  if (specifiedFeedType && stock[specifiedFeedType] !== undefined) {
    const available = stock[specifiedFeedType];
    const deduct = Math.min(available, remainingToDeduct);
    stock[specifiedFeedType] -= deduct;
    deductedByType[specifiedFeedType] += deduct;
    remainingToDeduct -= deduct;
  }

  if (remainingToDeduct > 0) {
    for (const type of FEED_DEDUCTION_ORDER) {
      if (remainingToDeduct <= 0) break;
      const available = stock[type];
      if (available > 0) {
        const deduct = Math.min(available, remainingToDeduct);
        stock[type] -= deduct;
        deductedByType[type] += deduct;
        remainingToDeduct -= deduct;
      }
    }
  }

  return {
    updatedStock: {
      'Pre-Starter': parseFloat(stock['Pre-Starter'].toFixed(2)),
      'Starter': parseFloat(stock['Starter'].toFixed(2)),
      'Finisher': parseFloat(stock['Finisher'].toFixed(2))
    },
    deductedByType: {
      'Pre-Starter': parseFloat(deductedByType['Pre-Starter'].toFixed(2)),
      'Starter': parseFloat(deductedByType['Starter'].toFixed(2)),
      'Finisher': parseFloat(deductedByType['Finisher'].toFixed(2))
    },
    unfulfilledAmount: parseFloat(remainingToDeduct.toFixed(2))
  };
}

/**
 * Generate automatic Batch Number (KG001, KG002...)
 * Accepts either an existing batches array or a numeric count
 * Always guarantees the next number is strictly greater than the maximum existing batch number
 * @param {Array|number} input Batches array or current count
 * @returns {string}
 */
export function generateBatchNumber(input = 0) {
  if (Array.isArray(input)) {
    let maxNum = 0;
    for (const b of input) {
      const num = parseInt((b.batchNumber || b.id || '').replace(/\D/g, ''), 10) || 0;
      if (num > maxNum) maxNum = num;
    }
    const nextNum = maxNum + 1;
    return `KG${String(nextNum).padStart(3, '0')}`;
  }
  const nextNum = Number(input) + 1;
  return `KG${String(nextNum).padStart(3, '0')}`;
}

/**
 * Generate automatic Batch Name (KgPoultryBatch-1...)
 * Accepts either an existing batches array or a numeric count
 * @param {Array|number} input Batches array or current count
 * @returns {string}
 */
export function generateBatchName(input = 0) {
  if (Array.isArray(input)) {
    let maxNum = 0;
    for (const b of input) {
      const num = parseInt((b.batchNumber || b.id || '').replace(/\D/g, ''), 10) || 0;
      if (num > maxNum) maxNum = num;
    }
    const nextNum = maxNum + 1;
    return `KgPoultryBatch-${nextNum}`;
  }
  const nextNum = Number(input) + 1;
  return `KgPoultryBatch-${nextNum}`;
}

/**
 * Calculates Feed Conversion Ratio (FCR)
 * Formula: Total Feed Consumed (kg) / Total Live Body Weight (kg)
 * @param {number} totalFeedKg Total feed consumed in kg
 * @param {number} totalLiveWeightKg Total live body weight in kg
 * @returns {number|null} FCR rounded to 2 decimal places, or null if weight/feed invalid
 */
export function calculateFCR(totalFeedKg, totalLiveWeightKg) {
  const feed = Number(totalFeedKg) || 0;
  const weight = Number(totalLiveWeightKg) || 0;

  if (feed <= 0 || weight <= 0) return null;
  return parseFloat((feed / weight).toFixed(2));
}

/**
 * Calculates active/completed batch FCR using current feed consumed (kg),
 * latest average bird weight (in grams or kg), remaining live chick count,
 * total dispatched weight (kg), and completed status.
 * Formula: total feed consumed (kg) / total live & dispatched body weight (kg)
 * @param {number} totalFeedKg
 * @param {number} latestAvgWeightGrams
 * @param {number} remainingBirdCount
 * @param {number} [totalDispatchedWeightKg=0]
 * @param {boolean} [isBatchDone=false]
 * @returns {number|null}
 */
export function calculateActiveBatchFCR(
  totalFeedKg,
  latestAvgWeightGrams,
  remainingBirdCount,
  totalDispatchedWeightKg = 0,
  isBatchDone = false
) {
  const feed = Number(totalFeedKg) || 0;
  const rawAvg = Number(latestAvgWeightGrams) || 0;
  const remaining = Number(remainingBirdCount) || 0;
  const dispatchedWeight = Number(totalDispatchedWeightKg) || 0;

  if (feed <= 0) return null;

  const avgKg = rawAvg > 20 ? (rawAvg / 1000) : rawAvg;

  let totalLiveWeightKg = 0;
  if (isBatchDone && dispatchedWeight > 0) {
    totalLiveWeightKg = dispatchedWeight;
  } else if (dispatchedWeight > 0) {
    totalLiveWeightKg = dispatchedWeight + (remaining * avgKg);
  } else {
    totalLiveWeightKg = remaining * avgKg;
  }

  if (totalLiveWeightKg <= 0) return null;
  return calculateFCR(feed, totalLiveWeightKg);
}

/**
 * Calculates Corrected Feed Conversion Ratio (CFCR) standardized to a target body weight.
 * Formula: CFCR = FCR + ((StandardWeightKg - AvgBodyWeightKg) * CorrectionFactor)
 * Default broiler standard: 2.0 kg target weight, 0.25 factor (0.025 per 100 g deviation).
 * @param {number} fcr Raw/actual FCR
 * @param {number} avgWeight Average body weight (in grams if > 20, otherwise kg)
 * @param {number} [standardWeightKg=2.0] Reference target body weight in kg
 * @param {number} [correctionFactor=0.25] Adjustment factor per kg deviation
 * @returns {number|null} CFCR rounded to 3 decimal places, or null if inputs invalid
 */
export function calculateCFCR(
  fcr,
  avgWeight,
  standardWeightKg = CFCR_STANDARD_WEIGHT_KG,
  correctionFactor = CFCR_CORRECTION_FACTOR
) {
  const rawFcr = Number(fcr) || 0;
  const rawAvg = Number(avgWeight) || 0;

  if (rawFcr <= 0 || rawAvg <= 0) return null;

  const avgKg = rawAvg > 20 ? (rawAvg / 1000) : rawAvg;
  const cfcr = rawFcr + ((standardWeightKg - avgKg) * correctionFactor);

  if (cfcr <= 0) return null;
  return parseFloat(cfcr.toFixed(3));
}

/**
 * Sorts batches deterministically descending:
 * 1. Active batches first
 * 2. Highest numerical batch number first
 * 3. Newest creation/arrival date first
 * @param {Array} batches
 * @returns {Array} sorted batches array
 */
export function sortBatchesDescending(batches = []) {
  return [...batches].sort((a, b) => {
    // 1. Active batches ALWAYS come first
    const aActive = (a.status || '').toLowerCase() === 'active';
    const bActive = (b.status || '').toLowerCase() === 'active';
    if (aActive && !bActive) return -1;
    if (!aActive && bActive) return 1;

    // 2. Highest numerical batch number first (e.g. KG006 > KG005)
    const numA = parseInt((a.batchNumber || a.id || '').replace(/\D/g, ''), 10) || 0;
    const numB = parseInt((b.batchNumber || b.id || '').replace(/\D/g, ''), 10) || 0;
    if (numA !== numB) return numB - numA;

    // 3. Newest creation / arrival date first
    const dateA = new Date(a.createdAt || a.chickArrivalDate || a.startDate || a.placementDate || 0).getTime();
    const dateB = new Date(b.createdAt || b.chickArrivalDate || b.startDate || b.placementDate || 0).getTime();
    if (dateA !== dateB) return dateB - dateA;

    return String(b.id || b.batchNumber || '').localeCompare(String(a.id || a.batchNumber || ''));
  });
}

/**
 * Normalizes a trader/shop name for grouping & matching so minor differences
 * in whitespace, casing, or trailing plural 's' on common poultry words
 * (e.g. "Ramesh broiler " vs "ramesh broilers") merge under the same trader.
 * @param {string} name
 * @returns {string}
 */
export function normalizeTraderKey(name) {
  return String(name || 'General Trader')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b(broilers|traders|shops|farms|chickens)\b/g, (m) => m.slice(0, -1));
}

/**
 * Computes financial totals and per-kg metrics for a batch.
 * @param {Array} financeEntries Array of { type: 'income' | 'expense', amount: number }
 * @param {number} totalWeightKg Total dispatched net weight in kg (used for ₹/kg calculations)
 * @returns {{
 *   totalIncome: number,
 *   totalExpense: number,
 *   netProfit: number,
 *   pricePerKg: number | null,
 *   expensePerKg: number | null,
 *   profitPerKg: number | null,
 *   incomeCount: number,
 *   expenseCount: number,
 *   totalWeightKg: number
 * }}
 */
export function calculateBatchFinancialSummary(financeEntries = [], totalWeightKg = 0) {
  const entries = Array.isArray(financeEntries) ? financeEntries : Object.values(financeEntries || {});
  let totalIncome = 0;
  let totalExpense = 0;
  let companyAmount = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const entry of entries) {
    if (!entry) continue;
    const amt = Number(entry.amount);
    if (!isFinite(amt) || amt <= 0) continue;
    const type = String(entry.type || '').toLowerCase();
    if (type === 'income') {
      totalIncome += amt;
      incomeCount += 1;
      const cat = String(entry.category || '').trim().toLowerCase();
      if (cat === 'final amount given by company') {
        companyAmount += amt;
      }
    } else if (type === 'expense') {
      totalExpense += amt;
      expenseCount += 1;
    }
  }

  totalIncome = parseFloat(totalIncome.toFixed(2));
  totalExpense = parseFloat(totalExpense.toFixed(2));
  companyAmount = parseFloat(companyAmount.toFixed(2));
  const netProfit = parseFloat((totalIncome - totalExpense).toFixed(2));
  const wt = Number(totalWeightKg) || 0;

  const pricePerKg = wt > 0 && totalIncome > 0 ? parseFloat((totalIncome / wt).toFixed(2)) : null;
  const companyPricePerKg = wt > 0 && companyAmount > 0 ? parseFloat((companyAmount / wt).toFixed(2)) : null;
  const expensePerKg = wt > 0 && totalExpense > 0 ? parseFloat((totalExpense / wt).toFixed(2)) : null;
  const profitPerKg = wt > 0 && (totalIncome > 0 || totalExpense > 0) ? parseFloat((netProfit / wt).toFixed(2)) : null;

  return {
    totalIncome,
    totalExpense,
    companyAmount,
    netProfit,
    pricePerKg,
    companyPricePerKg,
    expensePerKg,
    profitPerKg,
    incomeCount,
    expenseCount,
    totalWeightKg: parseFloat(wt.toFixed(2))
  };
}

/**
 * Formats a numeric value as Indian Rupee currency string (e.g. ₹1,25,000 or ₹92.50).
 * @param {number} amount
 * @param {boolean} [showDecimals=false]
 * @returns {string}
 */
export function formatINR(amount, showDecimals = false) {
  const num = Number(amount);
  if (!isFinite(num)) return '₹0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : (Number.isInteger(abs) ? 0 : 2)
  });
  return `${sign}₹${formatted}`;
}



