import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  clamp,
  computeTankMetrics
} from '../utils/waterCalculations';
import {
  detectWaterMovement,
  WATER_MOVEMENT_STATUS,
  MEDICINE_STATUS
} from '../utils/waterStatus';
import { validateTankConfiguration } from '../utils/waterValidation';

export function useWaterSimulation(initialConfig, initialLevel = 60) {
  // Tank Configuration state
  const [config, setConfig] = useState(initialConfig);
  const [configErrors, setConfigErrors] = useState({});

  // Simulated Water Level (0 to 100%)
  const [waterPercentage, setWaterPercentage] = useState(clamp(initialLevel, 0, 100));
  const [previousPercentage, setPreviousPercentage] = useState(null);

  // Movement & Medicine status
  const [movementStatus, setMovementStatus] = useState(WATER_MOVEMENT_STATUS.NOT_CHANGING);
  const [medicineStatus, setMedicineStatus] = useState(MEDICINE_STATUS.NOT_FILLED);
  const [medicineHistory, setMedicineHistory] = useState([]);

  // Simulation controls
  const [simulationMode, setSimulationMode] = useState('idle'); // 'idle' | 'filling' | 'draining' | 'auto'
  const [lastReadingTime, setLastReadingTime] = useState(() => new Date().toLocaleTimeString());

  // Compact Activity Tracking: When Start, When End, When Opened
  const [latestActivity, setLatestActivity] = useState({
    flowAction: 'STABLE',
    startedAt: null,
    endedAt: null,
    medicineOpenedAt: null,
    medicineEndedAt: null
  });

  // Simulation timer reference
  const timerRef = useRef(null);

  // Compute full metrics based on current config & water percentage
  const metrics = useMemo(() => {
    return computeTankMetrics(config, waterPercentage);
  }, [config, waterPercentage]);

  // Handle Level Transition, Movement Detection & Activity Timestamps
  const applyWaterLevel = useCallback((targetLevel) => {
    const nextLevel = clamp(Math.round(targetLevel * 10) / 10, 0, 100);

    setWaterPercentage(current => {
      if (current === nextLevel) return current;

      setPreviousPercentage(current);
      const newStatus = detectWaterMovement(nextLevel, current, 0.2);
      setMovementStatus(newStatus);
      const nowTime = new Date().toLocaleTimeString();
      setLastReadingTime(nowTime);

      // Update Start / End Activity Tracking
      setLatestActivity(prev => {
        if (newStatus === WATER_MOVEMENT_STATUS.FILLING) {
          return {
            ...prev,
            flowAction: 'FILLING',
            startedAt: prev.flowAction !== 'FILLING' ? nowTime : prev.startedAt,
            endedAt: null
          };
        } else if (newStatus === WATER_MOVEMENT_STATUS.DRAINING) {
          return {
            ...prev,
            flowAction: 'DRAINING',
            startedAt: prev.flowAction !== 'DRAINING' ? nowTime : prev.startedAt,
            endedAt: null
          };
        } else if (newStatus === WATER_MOVEMENT_STATUS.NOT_CHANGING) {
          if (prev.flowAction === 'FILLING' || prev.flowAction === 'DRAINING') {
            return {
              ...prev,
              flowAction: 'STABLE',
              endedAt: nowTime
            };
          }
        }
        return prev;
      });

      // Check Medicine Automatic Reset on Low-Water threshold
      const isCurrentlyLow = nextLevel <= Number(config.lowWaterThreshold);
      if (isCurrentlyLow) {
        setMedicineStatus(prevMed => {
          if (prevMed === MEDICINE_STATUS.FILLED) {
            const resetEvent = {
              id: `med-reset-${Date.now()}`,
              tankId: config.id,
              eventType: 'AUTOMATIC_RESET',
              status: MEDICINE_STATUS.NOT_FILLED,
              reason: 'LOW_WATER_THRESHOLD_REACHED',
              percentage: nextLevel,
              timestamp: nowTime,
              isoDate: new Date().toISOString()
            };

            setMedicineHistory(h => [resetEvent, ...h]);
            setLatestActivity(act => ({
              ...act,
              medicineEndedAt: nowTime
            }));
            return MEDICINE_STATUS.NOT_FILLED;
          }
          return prevMed;
        });
      }

      return nextLevel;
    });
  }, [config]);

  // Push button simulation: "Medicine Added" (When Opened)
  const addMedicine = useCallback(() => {
    const eventTime = new Date().toLocaleTimeString();
    const event = {
      id: `med-added-${Date.now()}`,
      tankId: config.id,
      eventType: 'MEDICINE_ADDED',
      status: MEDICINE_STATUS.FILLED,
      percentage: waterPercentage,
      litres: Math.round((config.capacity * waterPercentage) / 100),
      timestamp: eventTime,
      isoDate: new Date().toISOString()
    };

    setMedicineStatus(MEDICINE_STATUS.FILLED);
    setMedicineHistory(prev => [event, ...prev]);
    setLatestActivity(prev => ({
      ...prev,
      medicineOpenedAt: eventTime,
      medicineEndedAt: null
    }));
  }, [config, waterPercentage]);

  // Manual Adjustments
  const increaseWaterLevel = useCallback((delta = 5) => {
    applyWaterLevel(waterPercentage + delta);
  }, [waterPercentage, applyWaterLevel]);

  const decreaseWaterLevel = useCallback((delta = 5) => {
    applyWaterLevel(waterPercentage - delta);
  }, [waterPercentage, applyWaterLevel]);

  // Simulation mode triggers
  const simulateFilling = useCallback(() => {
    setSimulationMode('filling');
    const nowTime = new Date().toLocaleTimeString();
    setLatestActivity(prev => ({
      ...prev,
      flowAction: 'FILLING',
      startedAt: nowTime,
      endedAt: null
    }));
  }, []);

  const simulateDraining = useCallback(() => {
    setSimulationMode('draining');
    const nowTime = new Date().toLocaleTimeString();
    setLatestActivity(prev => ({
      ...prev,
      flowAction: 'DRAINING',
      startedAt: nowTime,
      endedAt: null
    }));
  }, []);

  const startAutoSimulation = useCallback(() => {
    setSimulationMode('auto');
  }, []);

  const pauseSimulation = useCallback(() => {
    setSimulationMode('idle');
    setMovementStatus(WATER_MOVEMENT_STATUS.NOT_CHANGING);
    const nowTime = new Date().toLocaleTimeString();
    setLatestActivity(prev => {
      if (prev.flowAction === 'FILLING' || prev.flowAction === 'DRAINING') {
        return {
          ...prev,
          flowAction: 'STABLE',
          endedAt: nowTime
        };
      }
      return prev;
    });
  }, []);

  const resetSimulation = useCallback(() => {
    pauseSimulation();
    applyWaterLevel(initialLevel);
    setMedicineStatus(MEDICINE_STATUS.NOT_FILLED);
    setLatestActivity({
      flowAction: 'STABLE',
      startedAt: null,
      endedAt: null,
      medicineOpenedAt: null,
      medicineEndedAt: null
    });
  }, [pauseSimulation, applyWaterLevel, initialLevel]);

  // Configuration Update with strict validation
  const updateConfig = useCallback((newConfig) => {
    const validation = validateTankConfiguration(newConfig);
    if (!validation.isValid) {
      setConfigErrors(validation.errors);
      return { success: false, errors: validation.errors };
    }

    setConfigErrors({});
    setConfig(prev => ({
      ...prev,
      ...newConfig,
      capacity: Number(newConfig.capacity),
      height: Number(newConfig.height),
      overflowBelowTop: Number(newConfig.overflowBelowTop),
      minimumAboveBottom: Number(newConfig.minimumAboveBottom),
      lowWaterThreshold: Number(newConfig.lowWaterThreshold),
      calibrationOffset: Number(newConfig.calibrationOffset)
    }));

    return { success: true };
  }, []);

  // Interval execution for active simulation modes
  useEffect(() => {
    if (simulationMode === 'idle') {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalTime = 1000; // 1s tick

    timerRef.current = setInterval(() => {
      setWaterPercentage(current => {
        let step = 0;
        let next = current;

        if (simulationMode === 'filling') {
          step = 3; // +3% per second
          next = current + step;
          if (next >= 100) {
            next = 100;
            setSimulationMode('idle');
            setLatestActivity(prev => ({
              ...prev,
              flowAction: 'STABLE',
              endedAt: new Date().toLocaleTimeString()
            }));
          }
        } else if (simulationMode === 'draining') {
          step = -2.5; // -2.5% per second
          next = current + step;
          if (next <= 0) {
            next = 0;
            setSimulationMode('idle');
            setLatestActivity(prev => ({
              ...prev,
              flowAction: 'STABLE',
              endedAt: new Date().toLocaleTimeString()
            }));
          }
        } else if (simulationMode === 'auto') {
          // Dynamic cyclic simulation: drains slowly, auto refills when low
          if (current <= Number(config.lowWaterThreshold) + 2) {
            step = 3.5; // auto refill
          } else if (current >= 95) {
            step = -1.5; // consume
          } else {
            // natural consumption
            step = -1.2;
          }
          next = clamp(current + step, 0, 100);
        }

        const clampedNext = clamp(Math.round(next * 10) / 10, 0, 100);
        setPreviousPercentage(current);
        const newStatus = detectWaterMovement(clampedNext, current, 0.2);
        setMovementStatus(newStatus);
        const nowTime = new Date().toLocaleTimeString();
        setLastReadingTime(nowTime);

        // Update Start / End Activity Tracking
        setLatestActivity(prev => {
          if (newStatus === WATER_MOVEMENT_STATUS.FILLING) {
            return {
              ...prev,
              flowAction: 'FILLING',
              startedAt: prev.flowAction !== 'FILLING' ? nowTime : prev.startedAt,
              endedAt: null
            };
          } else if (newStatus === WATER_MOVEMENT_STATUS.DRAINING) {
            return {
              ...prev,
              flowAction: 'DRAINING',
              startedAt: prev.flowAction !== 'DRAINING' ? nowTime : prev.startedAt,
              endedAt: null
            };
          } else if (newStatus === WATER_MOVEMENT_STATUS.NOT_CHANGING) {
            if (prev.flowAction === 'FILLING' || prev.flowAction === 'DRAINING') {
              return {
                ...prev,
                flowAction: 'STABLE',
                endedAt: nowTime
              };
            }
          }
          return prev;
        });

        // Auto reset medicine on low water
        const isCurrentlyLow = clampedNext <= Number(config.lowWaterThreshold);
        if (isCurrentlyLow) {
          setMedicineStatus(prevMed => {
            if (prevMed === MEDICINE_STATUS.FILLED) {
              const resetEvent = {
                id: `med-reset-${Date.now()}`,
                tankId: config.id,
                eventType: 'AUTOMATIC_RESET',
                status: MEDICINE_STATUS.NOT_FILLED,
                reason: 'LOW_WATER_THRESHOLD_REACHED',
                percentage: clampedNext,
                timestamp: nowTime,
                isoDate: new Date().toISOString()
              };
              setMedicineHistory(h => [resetEvent, ...h]);
              setLatestActivity(act => ({
                ...act,
                medicineEndedAt: nowTime
              }));
              return MEDICINE_STATUS.NOT_FILLED;
            }
            return prevMed;
          });
        }

        return clampedNext;
      });
    }, intervalTime);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [simulationMode, config]);

  return {
    config,
    configErrors,
    updateConfig,
    waterPercentage,
    previousPercentage,
    movementStatus,
    medicineStatus,
    medicineHistory,
    simulationMode,
    isSimulating: simulationMode !== 'idle',
    lastReadingTime,
    latestActivity,
    metrics,
    // Actions
    setWaterLevel: applyWaterLevel,
    increaseWaterLevel,
    decreaseWaterLevel,
    simulateFilling,
    simulateDraining,
    startAutoSimulation,
    pauseSimulation,
    resetSimulation,
    addMedicine
  };
}
