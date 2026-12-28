/**
 * Water Movement Detection and Status Management
 * 
 * Rules specified in Section 8:
 * - Increasing water level beyond a configurable tolerance means FILLING.
 * - Decreasing water level beyond the tolerance means DRAINING.
 * - A change within the tolerance means NOT_CHANGING.
 * - If no previous valid reading exists, use UNKNOWN.
 * 
 * Medicine Status (Section 9):
 * - FILLED: When "Medicine Added" button is pressed.
 * - NOT_FILLED: Automatically reset when water reaches or drops below low-water threshold.
 */

export const WATER_MOVEMENT_STATUS = {
  FILLING: 'FILLING',
  DRAINING: 'DRAINING',
  NOT_CHANGING: 'NOT_CHANGING',
  UNKNOWN: 'UNKNOWN'
};

export const MEDICINE_STATUS = {
  FILLED: 'FILLED',
  NOT_FILLED: 'NOT_FILLED'
};

/**
 * Determine water movement status by comparing current and previous readings
 * @param {number|null} currentPercentage - Current water level (0-100)
 * @param {number|null} previousPercentage - Previous water level (0-100)
 * @param {number} [tolerance=0.2] - Minimum delta in % to trigger status change
 * @returns {string} One of WATER_MOVEMENT_STATUS values
 */
export function detectWaterMovement(currentPercentage, previousPercentage, tolerance = 0.2) {
  if (previousPercentage === null || previousPercentage === undefined || Number.isNaN(Number(previousPercentage))) {
    return WATER_MOVEMENT_STATUS.UNKNOWN;
  }
  if (currentPercentage === null || currentPercentage === undefined || Number.isNaN(Number(currentPercentage))) {
    return WATER_MOVEMENT_STATUS.UNKNOWN;
  }

  const delta = Number(currentPercentage) - Number(previousPercentage);

  if (delta > tolerance) {
    return WATER_MOVEMENT_STATUS.FILLING;
  }
  if (delta < -tolerance) {
    return WATER_MOVEMENT_STATUS.DRAINING;
  }
  return WATER_MOVEMENT_STATUS.NOT_CHANGING;
}

/**
 * Get visual styling parameters based on movement status
 */
export function getMovementStatusDisplay(status, language = 'en') {
  switch (status) {
    case WATER_MOVEMENT_STATUS.FILLING:
      return {
        label: language === 'ta' ? 'நீர் நிரம்புகிறது' : 'Filling Tank',
        badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200 ring-1 ring-cyan-400/30',
        textColor: 'text-cyan-600',
        dotColor: 'bg-cyan-500 animate-ping',
        indicator: '↑'
      };
    case WATER_MOVEMENT_STATUS.DRAINING:
      return {
        label: language === 'ta' ? 'நீர் குறைகிறது' : 'Draining Water',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200 ring-1 ring-amber-400/30',
        textColor: 'text-amber-600',
        dotColor: 'bg-amber-500 animate-pulse',
        indicator: '↓'
      };
    case WATER_MOVEMENT_STATUS.NOT_CHANGING:
      return {
        label: language === 'ta' ? 'நிலையான அளவு' : 'Stable / Holding',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        textColor: 'text-slate-500',
        dotColor: 'bg-slate-400',
        indicator: '—'
      };
    case WATER_MOVEMENT_STATUS.UNKNOWN:
    default:
      return {
        label: language === 'ta' ? 'தெரியவில்லை' : 'Initial Reading',
        badgeClass: 'bg-slate-50 text-slate-500 border-slate-200',
        textColor: 'text-slate-400',
        dotColor: 'bg-slate-300',
        indicator: '•'
      };
  }
}

/**
 * Get visual styling parameters based on medicine status
 */
export function getMedicineStatusDisplay(status, language = 'en') {
  if (status === MEDICINE_STATUS.FILLED) {
    return {
      label: language === 'ta' ? 'மருந்து கலக்கப்பட்டது' : 'Medicine Added',
      sublabel: language === 'ta' ? 'தண்ணீரில் மருந்து செயலில் உள்ளது' : 'Active in Water',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200 ring-1 ring-purple-400/30 shadow-xs',
      buttonClass: 'bg-purple-700 hover:bg-purple-800 text-white shadow-purple-600/30 ring-2 ring-purple-400',
      textColor: 'text-purple-700',
      dotColor: 'bg-purple-600',
      isFilled: true
    };
  }

  return {
    label: language === 'ta' ? 'மருந்து சேர்க்கப்படவில்லை' : 'No Medicine Active',
    sublabel: language === 'ta' ? 'வெற்று நீர் மட்டுமே' : 'Plain Fresh Water',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    buttonClass: 'bg-white hover:bg-purple-50 text-purple-700 border-2 border-purple-300 hover:border-purple-500',
    textColor: 'text-slate-500',
    dotColor: 'bg-slate-400',
    isFilled: false
  };
}
