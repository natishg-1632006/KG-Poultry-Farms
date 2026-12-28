import { describe, it, expect } from 'vitest';
import {
  calculateRemainingChickens,
  calculateTotalChickenCount,
  calculateBoxSetWeights,
  validateRecordDate,
  calculateDayOfBatch,
  getBatchStartDate,
  addDaysToDateStr,
  deductFeedStock,
  generateBatchNumber,
  generateBatchName,
  calculateFCR,
  calculateActiveBatchFCR,
  calculateCFCR,
  sortBatchesDescending,
  normalizeTraderKey,
  calculateBatchFinancialSummary,
  formatINR
} from './calculations';

describe('Calculations Utility Tests', () => {
  describe('calculateRemainingChickens', () => {
    it('correctly subtracts mortality from previous remaining count', () => {
      expect(calculateRemainingChickens(1000, 15)).toBe(985);
    });

    it('throws error when mortality count is negative', () => {
      expect(() => calculateRemainingChickens(1000, -5)).toThrow('Mortality count cannot be negative.');
    });

    it('throws error when mortality count exceeds remaining chicken count', () => {
      expect(() => calculateRemainingChickens(500, 501)).toThrow(/cannot exceed remaining chicken count/);
    });
  });

  describe('calculateTotalChickenCount', () => {
    it('calculates box count * count per box', () => {
      expect(calculateTotalChickenCount(50, 10)).toBe(500);
      expect(calculateTotalChickenCount(0, 10)).toBe(0);
    });
  });

  describe('calculateBoxSetWeights', () => {
    it('calculates total weight and average weight with default 5kg empty box', () => {
      const result = calculateBoxSetWeights(25, 5, 10);
      expect(result.totalChickenWeight).toBe(20);
      expect(result.averageChickenWeight).toBe(2);
    });

    it('handles custom empty box weight', () => {
      const result = calculateBoxSetWeights(24, 4, 10);
      expect(result.totalChickenWeight).toBe(20);
      expect(result.averageChickenWeight).toBe(2);
    });
  });

  describe('validateRecordDate', () => {
    it('accepts valid dates between arrival date and today', () => {
      const res = validateRecordDate('2026-09-10', '2026-09-01', '2026-09-13');
      expect(res.valid).toBe(true);
    });

    it('rejects dates on or before arrival date (starts from Day 1)', () => {
      const res = validateRecordDate('2026-09-01', '2026-09-01', '2026-09-13');
      expect(res.valid).toBe(false);
      expect(res.message).toContain('Daily record entries start from Day 1');
    });

    it('rejects future dates', () => {
      const res = validateRecordDate('2026-09-15', '2026-09-01', '2026-09-13');
      expect(res.valid).toBe(false);
      expect(res.message).toBe('Future dates are not allowed.');
    });

    it('uses explicit startDate when provided (allows Day 1 on startDate, rejects earlier)', () => {
      expect(validateRecordDate('2026-09-03', '2026-09-01', '2026-09-13', '2026-09-03').valid).toBe(true);
      const before = validateRecordDate('2026-09-02', '2026-09-01', '2026-09-13', '2026-09-03');
      expect(before.valid).toBe(false);
      expect(before.message).toBe('Daily record entries start from Day 1 (2026-09-03).');
      // Allows startDate equal to chickArrivalDate
      expect(validateRecordDate('2026-09-01', '2026-09-01', '2026-09-13', '2026-09-01').valid).toBe(true);
    });
  });

  describe('getBatchStartDate & addDaysToDateStr', () => {
    it('adds days safely without timezone drift', () => {
      expect(addDaysToDateStr('2026-08-31', 1)).toBe('2026-09-01');
      expect(addDaysToDateStr('2026-12-31', 1)).toBe('2027-01-01');
    });

    it('prefers explicit startDate over arrivalDate + 1', () => {
      expect(getBatchStartDate({ chickArrivalDate: '2026-09-01', startDate: '2026-09-04' })).toBe('2026-09-04');
      expect(getBatchStartDate({ chickArrivalDate: '2026-09-01' })).toBe('2026-09-02');
      expect(getBatchStartDate(null)).toBeNull();
    });
  });

  describe('calculateDayOfBatch', () => {
    it('calculates day index correctly with next day as Day 1', () => {
      expect(calculateDayOfBatch('2026-08-04', '2026-08-05')).toBe(1);
      expect(calculateDayOfBatch('2026-08-04', '2026-08-10')).toBe(6);
    });

    it('calculates day index using explicit startDate as Day 1', () => {
      expect(calculateDayOfBatch('2026-08-04', '2026-08-06', '2026-08-06')).toBe(1);
      expect(calculateDayOfBatch('2026-08-04', '2026-08-10', '2026-08-06')).toBe(5);
      expect(calculateDayOfBatch('2026-08-04', '2026-08-04', '2026-08-04')).toBe(1);
    });
  });

  describe('deductFeedStock (FIFO Deduction Order)', () => {
    it('deducts in order: Pre-Starter -> Starter -> Finisher', () => {
      const stock = {
        'Pre-Starter': 50,
        'Starter': 100,
        'Finisher': 150
      };

      // Deduct 75kg without specifying type
      const res = deductFeedStock(stock, null, 75);
      expect(res.deductedByType['Pre-Starter']).toBe(50);
      expect(res.deductedByType['Starter']).toBe(25);
      expect(res.deductedByType['Finisher']).toBe(0);
      expect(res.updatedStock['Pre-Starter']).toBe(0);
      expect(res.updatedStock['Starter']).toBe(75);
      expect(res.updatedStock['Finisher']).toBe(150);
    });

    it('spills over deduction from Pre-Starter into Starter when Pre-Starter is exhausted', () => {
      const stock = {
        'Pre-Starter': 70, // 1 Bag
        'Starter': 350,   // 5 Bags
        'Finisher': 0
      };

      // Deduct 3 Bags = 210kg
      const res = deductFeedStock(stock, null, 210);
      expect(res.updatedStock['Pre-Starter']).toBe(0);   // 0 Bags
      expect(res.updatedStock['Starter']).toBe(210);      // 3 Bags (210kg / 70kg per bag)
      expect(res.updatedStock['Finisher']).toBe(0);
    });
  });

  describe('Batch ID and Name generators', () => {
    it('generates formatted batch IDs and names', () => {
      expect(generateBatchNumber(0)).toBe('KG001');
      expect(generateBatchNumber(9)).toBe('KG010');
      expect(generateBatchName(0)).toBe('KgPoultryBatch-1');
      expect(generateBatchName(9)).toBe('KgPoultryBatch-10');
    });

    it('generates next batch ID and name strictly above max existing batch in array', () => {
      const existing = [
        { id: 'KG001', batchNumber: 'KG001' },
        { id: 'KG002', batchNumber: 'KG002' },
        { id: 'KG003', batchNumber: 'KG003' },
        { id: 'KG005', batchNumber: 'KG005' },
        { id: 'KG006', batchNumber: 'KG006' }
      ];
      expect(generateBatchNumber(existing)).toBe('KG007');
      expect(generateBatchName(existing)).toBe('KgPoultryBatch-7');
    });
  });

  describe('calculateFCR and calculateActiveBatchFCR', () => {
    it('calculates FCR correctly given total feed kg and total live weight kg', () => {
      expect(calculateFCR(5000, 3125)).toBe(1.60);
      expect(calculateFCR(0, 3125)).toBeNull();
      expect(calculateFCR(5000, 0)).toBeNull();
    });

    it('calculates active batch FCR using feed kg, avg weight grams, bird count, and dispatched weight', () => {
      // 2100 kg feed / (1.4 kg avg weight * 1000 birds) = 2100 / 1400 = 1.50
      expect(calculateActiveBatchFCR(2100, 1400, 1000)).toBe(1.50);
      // Handles avg weight specified directly in kg (< 20)
      expect(calculateActiveBatchFCR(2100, 1.4, 1000)).toBe(1.50);
      expect(calculateActiveBatchFCR(0, 1400, 1000)).toBeNull();

      // Partial dispatches: 13,860 kg feed / (8300 kg dispatched + (19 remaining * 2.23 kg)) = 13860 / 8342.37 = 1.66
      expect(calculateActiveBatchFCR(13860, 2230, 19, 8300, false)).toBe(1.66);

      // Completed batch with dispatches: 13,860 kg feed / 8300 kg dispatched = 13860 / 8300 = 1.67
      expect(calculateActiveBatchFCR(13860, 2230, 0, 8300, true)).toBe(1.67);
    });

    it('calculates CFCR standardized to 2.0 kg with 0.25 correction factor', () => {
      // Heavier than 2.0 kg (2.1 kg): 1.60 + (2.0 - 2.1) * 0.25 = 1.575
      expect(calculateCFCR(1.60, 2.1)).toBe(1.575);
      // Accepts avg weight in grams
      expect(calculateCFCR(1.60, 2100)).toBe(1.575);
      // Lighter than 2.0 kg (1.8 kg): 1.60 + (2.0 - 1.8) * 0.25 = 1.65
      expect(calculateCFCR(1.60, 1.8)).toBe(1.65);
      // Exact 2.0 kg: CFCR equals FCR
      expect(calculateCFCR(1.60, 2000)).toBe(1.6);
      // Invalid inputs
      expect(calculateCFCR(0, 2000)).toBeNull();
      expect(calculateCFCR(null, 2000)).toBeNull();
      expect(calculateCFCR(1.60, 0)).toBeNull();
    });
  });

  describe('sortBatchesDescending', () => {
    it('always prioritizes active batches first over completed batches regardless of batch number', () => {
      const batch5Active = { id: 'b5', batchNumber: 'KG005', status: 'Active', createdAt: '2026-10-01' };
      const batch6Completed = { id: 'b6', batchNumber: 'KG006', status: 'Completed', createdAt: '2026-10-15' };
      const batch4Completed = { id: 'b4', batchNumber: 'KG004', status: 'Completed', createdAt: '2026-09-15' };

      const sorted = sortBatchesDescending([batch6Completed, batch4Completed, batch5Active]);
      expect(sorted[0].id).toBe('b5');
      expect(sorted[0].status).toBe('Active');
      expect(sorted[1].id).toBe('b6');
      expect(sorted[2].id).toBe('b4');
    });

    it('sorts by highest batch number descending within the same status', () => {
      const batch6 = { id: 'b6', batchNumber: 'KG006', status: 'Completed' };
      const batch4 = { id: 'b4', batchNumber: 'KG004', status: 'Completed' };
      const batch2 = { id: 'b2', batchNumber: 'KG002', status: 'Completed' };

      const sorted = sortBatchesDescending([batch2, batch6, batch4]);
      expect(sorted.map(b => b.id)).toEqual(['b6', 'b4', 'b2']);
    });
  });

  describe('normalizeTraderKey', () => {
    it('merges trader names differing only in whitespace, casing, or plural suffix', () => {
      const k1 = normalizeTraderKey('Ramesh broiler');
      expect(normalizeTraderKey('Ramesh broiler ')).toBe(k1);
      expect(normalizeTraderKey('  ramesh   broiler')).toBe(k1);
      expect(normalizeTraderKey('Ramesh broilers')).toBe(k1);
      expect(normalizeTraderKey('RAMESH BROILERS ')).toBe(k1);
      expect(normalizeTraderKey('Venkatesh chicken shop')).not.toBe(k1);
    });
  });

  describe('calculateBatchFinancialSummary & formatINR', () => {
    it('calculates total income, expense, net profit, and per-kg rates', () => {
      const entries = [
        { type: 'income', category: 'Final Amount Given by Company', amount: 100000 },
        { type: 'income', category: 'Manure', amount: 5000 },
        { type: 'expense', category: 'Brooding', amount: 40000 },
        { type: 'expense', category: 'Coco Peat', amount: 15000 }
      ];
      const summary = calculateBatchFinancialSummary(entries, 1000);
      expect(summary.totalIncome).toBe(105000);
      expect(summary.totalExpense).toBe(55000);
      expect(summary.companyAmount).toBe(100000);
      expect(summary.companyPricePerKg).toBe(100); // Strictly Final Amount Given by Company ÷ 1000 kg
      expect(summary.netProfit).toBe(50000);
      expect(summary.pricePerKg).toBe(105);
      expect(summary.expensePerKg).toBe(55);
      expect(summary.profitPerKg).toBe(50);
      expect(summary.incomeCount).toBe(2);
      expect(summary.expenseCount).toBe(2);
    });

    it('handles loss and zero dispatched weight safely', () => {
      const entries = [
        { type: 'income', amount: 20000 },
        { type: 'expense', amount: 35000 }
      ];
      const summary = calculateBatchFinancialSummary(entries, 0);
      expect(summary.netProfit).toBe(-15000);
      expect(summary.pricePerKg).toBeNull();
      expect(summary.expensePerKg).toBeNull();
      expect(summary.profitPerKg).toBeNull();
    });

    it('formats Indian rupees cleanly including negatives and decimals', () => {
      expect(formatINR(125000)).toBe('₹1,25,000');
      expect(formatINR(-15000)).toBe('-₹15,000');
      expect(formatINR(92.5, true)).toBe('₹92.50');
    });
  });
});

