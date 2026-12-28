import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useWaterSimulation } from '../hooks/useWaterSimulation';
import { TankCard } from '../components/water-monitoring/TankCard';
import { WaterModeToggle } from '../components/water-monitoring/WaterModeToggle';
import {
  Droplets,
  Cpu,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Radio,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Activity,
  Wifi
} from 'lucide-react';
import '../styles/water-monitoring.css';

// Initial Specifications for Tank 1 (Section 3)
const INITIAL_TANK_1 = {
  id: 'TANK_01',
  name: 'Tank 1 (Main Shed Tank)',
  capacity: 1500, // 1,500 litres
  height: 180, // cm
  overflowBelowTop: 20, // cm
  minimumAboveBottom: 10, // cm
  lowWaterThreshold: 20, // %
  calibrationOffset: 0
};

// Initial Specifications for Tank 2 (Section 3)
const INITIAL_TANK_2 = {
  id: 'TANK_02',
  name: 'Tank 2 (Brooder / Auxiliary Tank)',
  capacity: 700, // 700 litres
  height: 120, // cm
  overflowBelowTop: 20, // cm
  minimumAboveBottom: 10, // cm
  lowWaterThreshold: 20, // %
  calibrationOffset: 0
};

const STORAGE_KEY = 'kg_water_monitoring_dashboard_mode';

const formatMovement = (status, lang) => {
  if (status === 'FILLING') return lang === 'ta' ? 'நிரம்புகிறது' : 'Filling';
  if (status === 'DRAINING') return lang === 'ta' ? 'குறைகிறது' : 'Draining';
  if (status === 'NOT_CHANGING') return lang === 'ta' ? 'நிலையானது' : 'Stable';
  return lang === 'ta' ? 'காத்திருப்பு' : 'Standby';
};

export const WaterMonitoringPage = () => {
  const { language, t } = useLanguage();

  // Mode Toggle State ('SIMULATION' | 'ORIGINAL')
  const [activeMode, setActiveMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'SIMULATION';
    } catch {
      return 'SIMULATION';
    }
  });

  const [isSyncing, setIsSyncing] = useState(false);

  const handleModeChange = (newMode) => {
    setActiveMode(newMode);
    try {
      localStorage.setItem(STORAGE_KEY, newMode);
    } catch {
      // ignore
    }
  };

  // Two completely independent simulation instances
  const tank1Sim = useWaterSimulation(INITIAL_TANK_1, 65);
  const tank2Sim = useWaterSimulation(INITIAL_TANK_2, 50);

  // Global Combined Farm Water Metrics
  const totalFarmCapacity = tank1Sim.config.capacity + tank2Sim.config.capacity;
  const totalFarmAvailable = Math.round((tank1Sim.metrics.availableLitres + tank2Sim.metrics.availableLitres) * 10) / 10;
  const totalFarmPercentage = totalFarmCapacity > 0
    ? Math.round((totalFarmAvailable / totalFarmCapacity) * 100)
    : 0;

  const isAnySimulating = tank1Sim.isSimulating || tank2Sim.isSimulating;

  const handlePauseAll = () => {
    tank1Sim.pauseSimulation();
    tank2Sim.pauseSimulation();
  };

  const handleStartAllAuto = () => {
    tank1Sim.startAutoSimulation();
    tank2Sim.startAutoSimulation();
  };

  const handleResetAll = () => {
    tank1Sim.resetSimulation();
    tank2Sim.resetSimulation();
  };

  const handleSyncSensors = () => {
    setIsSyncing(true);
    // Refresh reading time on both tanks
    tank1Sim.setWaterLevel(tank1Sim.waterPercentage);
    tank2Sim.setWaterLevel(tank2Sim.waterPercentage);
    setTimeout(() => {
      setIsSyncing(false);
    }, 700);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-cyan-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {language === 'ta' ? 'ஸ்மார்ட் தண்ணீர் தொட்டி கண்காணிப்பு' : 'Smart Water Tank Monitoring'}
              </h1>
              <p className="text-xs font-semibold text-slate-500">
                {language === 'ta'
                  ? 'இரட்டைத் தொட்டி நிகழ்நேர மீயொலி உணரிக் கட்டமைப்பு'
                  : 'Dual Tank Real-Time Ultrasonic Sensor Telemetry'}
              </p>
            </div>
          </div>
        </div>

        {/* Prominent Mode Toggle (SIMULATION vs ORIGINAL) & Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Segmented Mode Toggle */}
          <WaterModeToggle mode={activeMode} onChange={handleModeChange} />

          {/* Contextual Action Buttons depending on Mode */}
          {activeMode === 'SIMULATION' ? (
            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <button
                type="button"
                onClick={isAnySimulating ? handlePauseAll : handleStartAllAuto}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all shadow-xs active:scale-95 cursor-pointer ${
                  isAnySimulating
                    ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25'
                }`}
              >
                {isAnySimulating ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>{language === 'ta' ? 'அனைத்தும் நிறுத்து' : 'Pause Both'}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>{language === 'ta' ? 'அனைத்தும் இயக்கு' : 'Auto Both'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Reset both tanks to initial values"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{language === 'ta' ? 'மீட்டமை' : 'Reset All'}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleSyncSensors}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{language === 'ta' ? 'உணரிகளைப் புதுப்பி' : 'Sync Both Sensors'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Mode Notification Banner */}
      {activeMode === 'SIMULATION' ? (
        <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-yellow-50/80 p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-600 text-white p-2 shrink-0 shadow-xs">
              <Cpu className="h-4 w-4" />
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-amber-950 uppercase tracking-wider">
                  {language === 'ta' ? 'உருவகப்படுத்துதல் முறை செயலில் உள்ளது' : 'Simulation Mode Active'}
                </span>
                <span className="rounded-md bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900 border border-amber-300">
                  Interactive Test Controls
                </span>
              </div>
              <p className="text-amber-900/80 leading-relaxed font-medium">
                {language === 'ta'
                  ? 'இந்த முறையில் நீங்கள் ஸ்லைடர்கள், நிரப்புதல்/வடித்தல் பொத்தான்கள் மற்றும் தானியங்கி உருவகப்படுத்துதலைப் பயன்படுத்தி தொட்டியின் நீர் மட்டம் மற்றும் விழிப்பூட்டல்களைச் சோதிக்கலாம்.'
                  : 'You are currently in Simulation Mode. Use the water sliders, fill/drain buttons, and automatic simulation to experiment with tank calculations, threshold warnings, and push-button medicine tracking.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-300/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-cyan-50/80 p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-600 text-white p-2 shrink-0 shadow-xs">
              <Radio className="h-4 w-4" />
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-emerald-950 uppercase tracking-wider">
                  {language === 'ta' ? 'அசல் நேரலை முறை செயலில் உள்ளது' : 'Original Hardware Mode Active'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-900 border border-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping" />
                  Live Sensor Telemetry
                </span>
                <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-700">
                  2/2 Tanks Online
                </span>
              </div>
              <p className="text-emerald-900/80 leading-relaxed font-medium">
                {language === 'ta'
                  ? 'அசல் முறை பண்ணையின் நேரலை உணரிக் கருவிகள் மற்றும் இயற்பியல் பொத்தான்களிலிருந்து வரும் நிகழ்நேர அளவீடுகளைக் காட்டுகிறது. உருவகப்படுத்துதல் கட்டுப்பாடுகள் மறைக்கப்பட்டுள்ளன.'
                  : 'Displaying calibrated production readings from the ultrasonic sensors and physical tank push buttons. Artificial simulation sliders and manual override buttons are hidden for clean operational monitoring.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Farm Total Aggregate Water Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Farm Available Water */}
        <div className="relative overflow-hidden rounded-2xl border border-blue-300/80 bg-gradient-to-br from-white via-blue-50/40 to-cyan-50/30 p-4 sm:p-5 shadow-xs">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600" />
          <span className="text-[11px] font-black uppercase tracking-wider text-blue-700 block mb-1">
            {language === 'ta' ? 'பண்ணை மொத்த இருப்பு நீர்' : 'Total Farm Water Available'}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{totalFarmAvailable}</span>
            <span className="text-sm font-bold text-slate-500">/ {totalFarmCapacity} Litres</span>
          </div>
          <span className="text-xs font-semibold text-emerald-700 block mt-1">
            {totalFarmPercentage}% {language === 'ta' ? 'மொத்த இருப்பு' : 'combined capacity'}
          </span>
        </div>

        {/* Tank 1 Summary Pill */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-xs font-black text-slate-800">
                {language === 'ta' ? 'தொட்டி 1 (பிரதான கொட்டகை)' : 'Tank 1 (Main Shed)'}
              </span>
            </div>
            <span className="text-2xl font-black text-slate-900 block mt-1">
              {tank1Sim.metrics.availableLitres} <span className="text-xs font-bold text-slate-400">/ 1,500 L</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Level: {tank1Sim.waterPercentage}% • {tank1Sim.metrics.distanceFromTop} cm
            </span>
          </div>
          <div className="text-right">
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
              tank1Sim.metrics.isLowWater ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}>
              {formatMovement(tank1Sim.movementStatus, language)}
            </span>
          </div>
        </div>

        {/* Tank 2 Summary Pill */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              <span className="text-xs font-black text-slate-800">
                {language === 'ta' ? 'தொட்டி 2 (குஞ்சு கொட்டகை)' : 'Tank 2 (Brooder Shed)'}
              </span>
            </div>
            <span className="text-2xl font-black text-slate-900 block mt-1">
              {tank2Sim.metrics.availableLitres} <span className="text-xs font-bold text-slate-400">/ 700 L</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Level: {tank2Sim.waterPercentage}% • {tank2Sim.metrics.distanceFromTop} cm
            </span>
          </div>
          <div className="text-right">
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
              tank2Sim.metrics.isLowWater ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}>
              {formatMovement(tank2Sim.movementStatus, language)}
            </span>
          </div>
        </div>
      </div>

      {/* Dual Independent Tank Cards Container (items-stretch for strict equal height) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* TANK 1 */}
        <TankCard sim={tank1Sim} accentColor="blue" mode={activeMode} />

        {/* TANK 2 */}
        <TankCard sim={tank2Sim} accentColor="cyan" mode={activeMode} />
      </div>
    </div>
  );
};
