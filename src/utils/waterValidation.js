/**
 * Water Tank Configuration Validation Utilities
 * 
 * Validation rules specified in Section 6:
 * 1. Capacity must be greater than zero.
 * 2. Tank height must be greater than zero.
 * 3. Overflow distance must be non-negative.
 * 4. Minimum water level must be non-negative.
 * 5. Overflow distance + minimum water level must be less than tank height.
 * 6. Low-water threshold must be between 0 and 100.
 */

export function validateTankConfiguration(config, language = 'en') {
  const errors = {};

  const capacity = Number(config.capacity);
  const height = Number(config.height);
  const overflow = Number(config.overflowBelowTop);
  const minLevel = Number(config.minimumAboveBottom);
  const threshold = Number(config.lowWaterThreshold);
  const offset = Number(config.calibrationOffset);

  // 1. Capacity > 0
  if (Number.isNaN(capacity) || capacity <= 0) {
    errors.capacity = language === 'ta'
      ? 'தொட்டி கொள்ளளவு 0-ஐ விட அதிகமாக இருக்க வேண்டும்.'
      : 'Tank capacity must be greater than zero.';
  }

  // 2. Height > 0
  if (Number.isNaN(height) || height <= 0) {
    errors.height = language === 'ta'
      ? 'தொட்டி உயரம் 0 செ.மீ விட அதிகமாக இருக்க வேண்டும்.'
      : 'Tank height must be greater than zero cm.';
  }

  // 3. Overflow non-negative
  if (Number.isNaN(overflow) || overflow < 0) {
    errors.overflowBelowTop = language === 'ta'
      ? 'நிரம்பி வழியும் இடைவெளி 0 அல்லது அதற்கு மேல் இருக்க வேண்டும்.'
      : 'Overflow distance must be non-negative (>= 0 cm).';
  }

  // 4. Minimum water level non-negative
  if (Number.isNaN(minLevel) || minLevel < 0) {
    errors.minimumAboveBottom = language === 'ta'
      ? 'குறைந்தபட்ச நீர் மட்டம் 0 அல்லது அதற்கு மேல் இருக்க வேண்டும்.'
      : 'Minimum water level must be non-negative (>= 0 cm).';
  }

  // 5. Overflow + Min Level < Height
  if (!errors.height && !errors.overflowBelowTop && !errors.minimumAboveBottom) {
    if (overflow + minLevel >= height) {
      errors.usableHeight = language === 'ta'
        ? `நிரம்பி வழியும் இடைவெளி (${overflow} செ.மீ) + குறைந்தபட்ச மட்டம் (${minLevel} செ.மீ) தொட்டி உயரத்தை (${height} செ.மீ) விட குறைவாக இருக்க வேண்டும்.`
        : `Overflow distance (${overflow}cm) + Minimum water level (${minLevel}cm) must be less than total tank height (${height}cm).`;
    }
  }

  // 6. Low water threshold between 0 and 100
  if (Number.isNaN(threshold) || threshold < 0 || threshold > 100) {
    errors.lowWaterThreshold = language === 'ta'
      ? 'குறைந்த நீர் எச்சரிக்கை வரம்பு 0% முதல் 100% வரை இருக்க வேண்டும்.'
      : 'Low-water threshold must be between 0% and 100%.';
  }

  // Calibration offset validation
  if (Number.isNaN(offset)) {
    errors.calibrationOffset = language === 'ta'
      ? 'அளவுத்திருத்த மதிப்பு ஒரு சரியான எண்ணாக இருக்க வேண்டும்.'
      : 'Sensor calibration offset must be a valid number.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
