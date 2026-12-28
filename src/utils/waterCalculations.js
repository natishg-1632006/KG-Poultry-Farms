/**
 * Water Tank Calculation Utilities
 * 
 * Formulas specified in Section 7:
 * - UsableHeight = TankHeight - OverflowBelowTop - MinimumAboveBottom
 * - CurrentUsableWaterHeight = UsableHeight * WaterPercentage / 100
 * - AvailableLitres = TankCapacity * WaterPercentage / 100
 * - DistanceFromTop = OverflowBelowTop + (UsableHeight * (100 - WaterPercentage) / 100)
 */

/**
 * Clamp a number between min and max bounds
 */
export function clamp(value, min = 0, max = 100) {
  const num = Number(value);
  if (Number.isNaN(num)) return min;
  return Math.min(Math.max(num, min), max);
}

/**
 * Calculate the effective usable physical height of the tank
 * @param {number} tankHeight - Total physical height of tank (cm)
 * @param {number} overflowBelowTop - Distance from top rim to overflow point (cm)
 * @param {number} minimumAboveBottom - Distance from bottom to outlet/unusable zone (cm)
 * @returns {number} Usable height (cm), non-negative
 */
export function calculateUsableHeight(tankHeight, overflowBelowTop, minimumAboveBottom) {
  const height = Math.max(0, Number(tankHeight) || 0);
  const overflow = Math.max(0, Number(overflowBelowTop) || 0);
  const minBottom = Math.max(0, Number(minimumAboveBottom) || 0);
  const usable = height - overflow - minBottom;
  return Math.max(0, usable);
}

/**
 * Calculate the available water in litres from capacity and percentage
 * @param {number} tankCapacity - Total usable tank capacity in litres
 * @param {number} waterPercentage - Current percentage (0 to 100)
 * @returns {number} Available litres rounded to 1 decimal place
 */
export function calculateAvailableLitres(tankCapacity, waterPercentage) {
  const capacity = Math.max(0, Number(tankCapacity) || 0);
  const pct = clamp(waterPercentage, 0, 100);
  const litres = (capacity * pct) / 100;
  return Math.round(litres * 10) / 10;
}

/**
 * Calculate the current height of the usable water column (cm)
 * @param {number} usableHeight - Total usable height in cm
 * @param {number} waterPercentage - Current percentage (0 to 100)
 * @returns {number} Water height in cm rounded to 1 decimal place
 */
export function calculateWaterHeight(usableHeight, waterPercentage) {
  const usable = Math.max(0, Number(usableHeight) || 0);
  const pct = clamp(waterPercentage, 0, 100);
  const height = (usable * pct) / 100;
  return Math.round(height * 10) / 10;
}

/**
 * Calculate physical distance from the top sensor mounting position to the water surface (cm)
 * DistanceFromTop = OverflowBelowTop + (UsableHeight * (100 - WaterPercentage) / 100) + sensorCalibrationOffset
 * @param {number} usableHeight - Usable height in cm
 * @param {number} overflowBelowTop - Overflow offset below top rim in cm
 * @param {number} waterPercentage - Current percentage (0 to 100)
 * @param {number} [calibrationOffset=0] - Sensor calibration offset in cm
 * @returns {number} Distance in cm rounded to 1 decimal place
 */
export function calculateDistanceFromTop(usableHeight, overflowBelowTop, waterPercentage, calibrationOffset = 0) {
  const usable = Math.max(0, Number(usableHeight) || 0);
  const overflow = Math.max(0, Number(overflowBelowTop) || 0);
  const pct = clamp(waterPercentage, 0, 100);
  const offset = Number(calibrationOffset) || 0;
  
  const distance = overflow + (usable * (100 - pct)) / 100 + offset;
  return Math.round(Math.max(0, distance) * 10) / 10;
}

/**
 * Inverse calculation: calculate water percentage given a measured distance from top (cm)
 * @param {number} measuredDistance - Distance from sensor to water (cm)
 * @param {number} usableHeight - Usable height in cm
 * @param {number} overflowBelowTop - Overflow offset below top in cm
 * @param {number} [calibrationOffset=0] - Sensor calibration offset in cm
 * @returns {number} Water percentage (0 to 100) clamped and rounded to 1 decimal place
 */
export function calculatePercentageFromDistance(measuredDistance, usableHeight, overflowBelowTop, calibrationOffset = 0) {
  const usable = Math.max(0.1, Number(usableHeight) || 0);
  const overflow = Math.max(0, Number(overflowBelowTop) || 0);
  const dist = Number(measuredDistance) || 0;
  const offset = Number(calibrationOffset) || 0;

  const adjustedDist = dist - overflow - offset;
  const pct = 100 - (adjustedDist / usable) * 100;
  return clamp(Math.round(pct * 10) / 10, 0, 100);
}

/**
 * Complete tank metrics computation bundle
 */
export function computeTankMetrics(config, waterPercentage) {
  const {
    capacity = 1000,
    height = 150,
    overflowBelowTop = 20,
    minimumAboveBottom = 10,
    lowWaterThreshold = 20,
    calibrationOffset = 0
  } = config || {};

  const pct = clamp(waterPercentage, 0, 100);
  const usableHeight = calculateUsableHeight(height, overflowBelowTop, minimumAboveBottom);
  const availableLitres = calculateAvailableLitres(capacity, pct);
  const currentWaterHeight = calculateWaterHeight(usableHeight, pct);
  const distanceFromTop = calculateDistanceFromTop(usableHeight, overflowBelowTop, pct, calibrationOffset);
  const isLowWater = pct <= Number(lowWaterThreshold);
  const isFull = pct >= 100;

  return {
    percentage: pct,
    usableHeight,
    availableLitres,
    currentWaterHeight,
    distanceFromTop,
    isLowWater,
    isFull,
    lowWaterThreshold: Number(lowWaterThreshold),
    capacity: Number(capacity),
    tankHeight: Number(height),
    overflowBelowTop: Number(overflowBelowTop),
    minimumAboveBottom: Number(minimumAboveBottom),
    calibrationOffset: Number(calibrationOffset)
  };
}
