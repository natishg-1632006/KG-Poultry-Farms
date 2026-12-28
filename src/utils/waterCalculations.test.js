import { describe, it, expect } from 'vitest';
import {
  calculateUsableHeight,
  calculateAvailableLitres,
  calculateWaterHeight,
  calculateDistanceFromTop,
  calculatePercentageFromDistance,
  computeTankMetrics,
  clamp
} from './waterCalculations';
import {
  detectWaterMovement,
  WATER_MOVEMENT_STATUS,
  MEDICINE_STATUS
} from './waterStatus';
import { validateTankConfiguration } from './waterValidation';

describe('Smart Water Tank Simulator - Calculations & Validation (Phase 1)', () => {
  // Tank 1 Specifications
  const tank1Config = {
    id: 'TANK_01',
    name: 'Tank 1',
    capacity: 1500, // litres
    height: 180, // cm
    overflowBelowTop: 20, // cm
    minimumAboveBottom: 10, // cm
    lowWaterThreshold: 20, // %
    calibrationOffset: 0
  };

  // Tank 2 Specifications
  const tank2Config = {
    id: 'TANK_02',
    name: 'Tank 2',
    capacity: 700, // litres
    height: 120, // cm
    overflowBelowTop: 20, // cm
    minimumAboveBottom: 10, // cm
    lowWaterThreshold: 20, // %
    calibrationOffset: 0
  };

  it('Test Scenario 1: Tank 1 at 50% displays 750 litres', () => {
    const litres = calculateAvailableLitres(tank1Config.capacity, 50);
    expect(litres).toBe(750);
  });

  it('Test Scenario 2: Tank 2 at 50% displays 350 litres', () => {
    const litres = calculateAvailableLitres(tank2Config.capacity, 50);
    expect(litres).toBe(350);
  });

  it('computes correct usable height for Tank 1 and Tank 2', () => {
    // UsableHeight = TankHeight - OverflowBelowTop - MinimumAboveBottom
    // Tank 1: 180 - 20 - 10 = 150 cm
    expect(calculateUsableHeight(180, 20, 10)).toBe(150);

    // Tank 2: 120 - 20 - 10 = 90 cm
    expect(calculateUsableHeight(120, 20, 10)).toBe(90);
  });

  it('computes correct distance from tank top', () => {
    // DistanceFromTop = OverflowBelowTop + (UsableHeight * (100 - WaterPercentage) / 100)
    // At 100% (Full): Distance = 20 + (150 * 0) = 20 cm
    expect(calculateDistanceFromTop(150, 20, 100)).toBe(20);

    // At 0% (Empty usable): Distance = 20 + (150 * 100 / 100) = 170 cm (which is 180 - 10 cm)
    expect(calculateDistanceFromTop(150, 20, 0)).toBe(170);

    // At 50%: Distance = 20 + (150 * 50 / 100) = 20 + 75 = 95 cm
    expect(calculateDistanceFromTop(150, 20, 50)).toBe(95);
  });

  it('Test Scenario 3: Increasing water level changes status to FILLING', () => {
    const status = detectWaterMovement(55, 50);
    expect(status).toBe(WATER_MOVEMENT_STATUS.FILLING);
  });

  it('Test Scenario 4: Decreasing water level changes status to DRAINING', () => {
    const status = detectWaterMovement(45, 50);
    expect(status).toBe(WATER_MOVEMENT_STATUS.DRAINING);
  });

  it('Test Scenario 5: Unchanged water level displays NOT_CHANGING', () => {
    const status = detectWaterMovement(50, 50);
    expect(status).toBe(WATER_MOVEMENT_STATUS.NOT_CHANGING);

    const smallChange = detectWaterMovement(50.05, 50, 0.2);
    expect(smallChange).toBe(WATER_MOVEMENT_STATUS.NOT_CHANGING);
  });

  it('detects UNKNOWN when previous reading is null or undefined', () => {
    expect(detectWaterMovement(50, null)).toBe(WATER_MOVEMENT_STATUS.UNKNOWN);
    expect(detectWaterMovement(50, undefined)).toBe(WATER_MOVEMENT_STATUS.UNKNOWN);
  });

  it('Test Scenario 9: Changing tank capacity updates available litres', () => {
    expect(calculateAvailableLitres(1000, 50)).toBe(500);
    expect(calculateAvailableLitres(2000, 50)).toBe(1000);
  });

  it('Test Scenario 10: Changing tank height updates distance calculations', () => {
    // Height 200, Overflow 20, Min 10 => Usable = 170 cm
    const usable1 = calculateUsableHeight(200, 20, 10);
    const dist1 = calculateDistanceFromTop(usable1, 20, 50);
    // 20 + (170 * 0.5) = 105 cm
    expect(dist1).toBe(105);

    // Height 300, Overflow 20, Min 10 => Usable = 270 cm
    const usable2 = calculateUsableHeight(300, 20, 10);
    const dist2 = calculateDistanceFromTop(usable2, 20, 50);
    // 20 + (270 * 0.5) = 155 cm
    expect(dist2).toBe(155);
  });

  it('Test Scenario 11: Changing overflow and minimum water levels updates usable height', () => {
    // Height 180, Overflow 30, Min 20 => Usable = 130 cm
    expect(calculateUsableHeight(180, 30, 20)).toBe(130);
  });

  it('Test Scenario 12: Invalid configurations display validation errors', () => {
    // Capacity <= 0
    const val1 = validateTankConfiguration({ capacity: 0, height: 180, overflowBelowTop: 20, minimumAboveBottom: 10, lowWaterThreshold: 20, calibrationOffset: 0 });
    expect(val1.isValid).toBe(false);
    expect(val1.errors.capacity).toBeDefined();

    // Height <= 0
    const val2 = validateTankConfiguration({ capacity: 1500, height: -10, overflowBelowTop: 20, minimumAboveBottom: 10, lowWaterThreshold: 20, calibrationOffset: 0 });
    expect(val2.isValid).toBe(false);
    expect(val2.errors.height).toBeDefined();

    // Overflow + Min Level >= Height
    const val3 = validateTankConfiguration({ capacity: 1500, height: 100, overflowBelowTop: 60, minimumAboveBottom: 50, lowWaterThreshold: 20, calibrationOffset: 0 });
    expect(val3.isValid).toBe(false);
    expect(val3.errors.usableHeight).toBeDefined();

    // Low water threshold > 100
    const val4 = validateTankConfiguration({ capacity: 1500, height: 180, overflowBelowTop: 20, minimumAboveBottom: 10, lowWaterThreshold: 120, calibrationOffset: 0 });
    expect(val4.isValid).toBe(false);
    expect(val4.errors.lowWaterThreshold).toBeDefined();

    // Valid configuration
    const valValid = validateTankConfiguration(tank1Config);
    expect(valValid.isValid).toBe(true);
    expect(Object.keys(valValid.errors).length).toBe(0);
  });

  it('clamps percentages strictly between 0 and 100', () => {
    expect(clamp(-15, 0, 100)).toBe(0);
    expect(clamp(150, 0, 100)).toBe(100);
    expect(clamp(75.5, 0, 100)).toBe(75.5);
  });

  it('computes complete tank metrics bundle accurately', () => {
    const metrics = computeTankMetrics(tank1Config, 75);
    expect(metrics.percentage).toBe(75);
    expect(metrics.usableHeight).toBe(150);
    expect(metrics.availableLitres).toBe(1125);
    expect(metrics.currentWaterHeight).toBe(112.5);
    expect(metrics.distanceFromTop).toBe(57.5);
    expect(metrics.isLowWater).toBe(false);
    expect(metrics.isFull).toBe(false);
  });
});
