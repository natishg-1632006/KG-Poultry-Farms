import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { TankVisualization } from './TankVisualization';
import { WaterLevelControl } from './WaterLevelControl';
import { MedicineControl } from './MedicineControl';
import { TankConfigurationModal } from './TankConfigurationModal';
import { LatestTankActivity } from './LatestTankActivity';
import {
  Droplets,
  Clock,
  Ruler,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  FlaskConical,
  Radio,
  Settings
} from 'lucide-react';

export const TankCard = ({
  sim,
  accentColor = 'blue',
  mode = 'SIMULATION'
}) => {
  const { language } = useLanguage();
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const {
    config,
    waterPercentage,
    movementStatus,
    medicineStatus,
    medicineHistory,
    simulationMode,
    isSimulating,
    lastReadingTime,
    latestActivity,
    metrics,
    setWaterLevel,
    increaseWaterLevel,
    decreaseWaterLevel,
    simulateFilling,
    simulateDraining,
    startAutoSimulation,
    pauseSimulation,
    resetSimulation,
    addMedicine,
    updateConfig
  } = sim;

  // Formatted Clean Tank Name (prevents awkward line wrapping)
  const displayName = config.id === 'TANK_01'
    ? (language === 'ta' ? 'தொட்டி 1 (பிரதான கொட்டகை)' : 'Tank 1 (Main Shed)')
    : (language === 'ta' ? 'தொட்டி 2 (குஞ்சு கொட்டகை)' : 'Tank 2 (Brooder Shed)');

  return (
    <div className="relative flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-6 shadow-md transition-all hover:shadow-lg space-y-5 min-w-0 h-full">
      {/* Top Card Gradient Accent */}
      <div className={`absolute top-0 left-0 right-0 h-2 rounded-t-3xl bg-gradient-to-r ${
        accentColor === 'cyan'
          ? 'from-cyan-600 via-teal-500 to-blue-500'
          : 'from-blue-600 via-indigo-600 to-cyan-500'
      }`} />

      {/* Tank Header Info (Clean Single-Line Alignment for Both Tanks) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25">
            <Droplets className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate">
                {displayName}
              </h2>
              <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-mono font-black text-slate-700 shrink-0">
                {config.id}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-500 truncate">
              {config.capacity} Litres • {config.height} cm height
            </p>
          </div>
        </div>

        {/* Live / Simulation Mode Badge, Configure & Clock */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
          {mode === 'SIMULATION' ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-2.5 py-1 border border-amber-300 text-[10px] font-black uppercase tracking-wider text-amber-900 shadow-2xs">
              <FlaskConical className="h-3.5 w-3.5 text-amber-700" />
              <span>{language === 'ta' ? 'உருவக மாதிரி' : 'Simulation'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-2.5 py-1 border border-emerald-300 text-[10px] font-black uppercase tracking-wider text-emerald-900 shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <Radio className="h-3 w-3 text-emerald-700" />
              <span>{language === 'ta' ? 'அசல் நேரலை' : 'Live'}</span>
            </span>
          )}

          {/* Quick Tank Settings Popup Trigger */}
          <button
            type="button"
            onClick={() => setIsConfigModalOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 shadow-2xs text-xs font-bold transition-all active:scale-95 cursor-pointer"
            title="Configure Tank & Sensor Parameters"
          >
            <Settings className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">{language === 'ta' ? 'அளவு & உணரி' : 'Configure'}</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-1 border border-slate-200 shadow-2xs text-[11px] font-semibold text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-mono font-bold text-slate-800">{lastReadingTime}</span>
          </div>
        </div>
      </div>

      {/* 3 Clean Farmer-Focused Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* 1. Available Litres */}
        <div className="rounded-2xl border border-blue-200/80 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block mb-1 flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5" />
            <span>{language === 'ta' ? 'இருப்பு நீர்' : 'Available Water'}</span>
          </span>
          <span className="text-2xl font-black text-slate-900 block truncate">
            {metrics.availableLitres} <span className="text-xs font-bold text-slate-400">/ {config.capacity} L</span>
          </span>
          <span className="text-[11px] font-semibold text-emerald-700 block mt-0.5">
            {metrics.percentage}% {language === 'ta' ? 'நிறைவு' : 'of full tank'}
          </span>
        </div>

        {/* 2. Distance From Top Sensor */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1 flex items-center gap-1">
            <Ruler className="h-3.5 w-3.5 text-slate-400" />
            <span>{language === 'ta' ? 'நீருக்கு இடைவெளி' : 'Distance To Water'}</span>
          </span>
          <span className="text-2xl font-black text-slate-900 block truncate font-mono">
            {metrics.distanceFromTop} <span className="text-xs font-bold text-slate-400">cm</span>
          </span>
          <span className="text-[11px] font-medium text-slate-500 block mt-0.5">
            {language === 'ta' ? 'மேல் உணரியிலிருந்து' : 'Measured from top'}
          </span>
        </div>

        {/* 3. Tank Level Status & Refill Warning */}
        <div className={`rounded-2xl border p-3.5 shadow-2xs ${
          metrics.isLowWater
            ? 'bg-rose-50/80 border-rose-300'
            : metrics.isFull
            ? 'bg-cyan-50/80 border-cyan-300'
            : 'bg-white border-slate-200/80'
        }`}>
          <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 flex items-center gap-1 ${
            metrics.isLowWater ? 'text-rose-700' : 'text-slate-500'
          }`}>
            {metrics.isLowWater ? (
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 animate-pulse" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            )}
            <span>{language === 'ta' ? 'தொட்டி நிலை' : 'Tank Level Status'}</span>
          </span>
          <span className={`text-xl font-black block truncate ${
            metrics.isLowWater ? 'text-rose-900' : metrics.isFull ? 'text-cyan-900' : 'text-emerald-900'
          }`}>
            {metrics.isLowWater
              ? (language === 'ta' ? 'குறைந்த நீர் (நிரப்பவும்)' : 'Low (Refill Alert)')
              : metrics.isFull
              ? (language === 'ta' ? 'முழு கொள்ளளவு' : 'Tank Full (100%)')
              : (language === 'ta' ? 'பாதுகாப்பான அளவு' : 'Normal & Safe')}
          </span>
          <span className="text-[11px] font-medium text-slate-500 block mt-0.5">
            {language === 'ta' ? `எச்சரிக்கை வரம்பு: ${metrics.lowWaterThreshold}%` : `Cutoff alert: ${metrics.lowWaterThreshold}% (${Math.round((config.capacity * metrics.lowWaterThreshold) / 100)} L)`}
          </span>
        </div>
      </div>

      {/* Main Tank Visualizer (Clean Centered Display in Original Mode; Split with Controls in Simulation Mode) */}
      {mode === 'SIMULATION' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Visual Tank Graphic */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col items-center justify-between p-3.5 h-full">
            <TankVisualization
              tankId={config.id}
              percentage={waterPercentage}
              availableLitres={metrics.availableLitres}
              capacity={metrics.capacity}
              usableHeight={metrics.usableHeight}
              distanceFromTop={metrics.distanceFromTop}
              movementStatus={movementStatus}
              medicineStatus={medicineStatus}
              isLowWater={metrics.isLowWater}
              isFull={metrics.isFull}
              lowWaterThreshold={metrics.lowWaterThreshold}
            />
          </div>

          {/* Right: Interactive Simulator Controls */}
          <div className="lg:col-span-7 flex flex-col h-full justify-between space-y-3">
            <WaterLevelControl
              tankName={displayName}
              percentage={waterPercentage}
              availableLitres={metrics.availableLitres}
              capacity={metrics.capacity}
              simulationMode={simulationMode}
              isSimulating={isSimulating}
              onLevelChange={setWaterLevel}
              onIncrease={increaseWaterLevel}
              onDecrease={decreaseWaterLevel}
              onSimulateFilling={simulateFilling}
              onSimulateDraining={simulateDraining}
              onStartAuto={startAutoSimulation}
              onPause={pauseSimulation}
              onReset={resetSimulation}
            />

            <MedicineControl
              tankId={config.id}
              tankName={displayName}
              medicineStatus={medicineStatus}
              medicineHistory={medicineHistory}
              lowWaterThreshold={metrics.lowWaterThreshold}
              onAddMedicine={addMedicine}
            />
          </div>
        </div>
      ) : (
        /* Original Mode: Clean, Centered, Spacious Visual Tank View without Any Unwanted Side Cards */
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col items-center justify-center p-4 sm:p-6 min-h-[380px]">
          <TankVisualization
            tankId={config.id}
            percentage={waterPercentage}
            availableLitres={metrics.availableLitres}
            capacity={metrics.capacity}
            usableHeight={metrics.usableHeight}
            distanceFromTop={metrics.distanceFromTop}
            movementStatus={movementStatus}
            medicineStatus={medicineStatus}
            isLowWater={metrics.isLowWater}
            isFull={metrics.isFull}
            lowWaterThreshold={metrics.lowWaterThreshold}
          />
        </div>
      )}

      {/* Latest Tank Activity: When Start, When End, When Opened (Clean Timestamps & Dosing Action) */}
      <LatestTankActivity
        tankName={displayName}
        movementStatus={movementStatus}
        medicineStatus={medicineStatus}
        latestActivity={latestActivity}
        isLowWater={metrics.isLowWater}
        isFull={metrics.isFull}
        waterPercentage={waterPercentage}
        availableLitres={metrics.availableLitres}
        capacity={metrics.capacity}
        onAddMedicine={addMedicine}
      />

      {/* Tank & Sensor Configuration Popup Modal (Opens when user clicks Configure button) */}
      <TankConfigurationModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        tankId={config.id}
        tankName={displayName}
        config={config}
        onSaveConfig={updateConfig}
      />
    </div>
  );
};
