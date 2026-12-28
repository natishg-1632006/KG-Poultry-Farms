import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { WATER_MOVEMENT_STATUS, MEDICINE_STATUS } from '../../utils/waterStatus';
import { Ruler, Activity, Pill, AlertTriangle, ArrowUpRight, ArrowDownRight, Zap } from 'lucide-react';

export const TankVisualization = ({
  tankId,
  percentage,
  availableLitres,
  capacity,
  usableHeight,
  distanceFromTop,
  movementStatus,
  medicineStatus,
  isLowWater,
  isFull,
  lowWaterThreshold
}) => {
  const { language } = useLanguage();

  const isFilling = movementStatus === WATER_MOVEMENT_STATUS.FILLING;
  const isDraining = movementStatus === WATER_MOVEMENT_STATUS.DRAINING;
  const isMedicineActive = medicineStatus === MEDICINE_STATUS.FILLED;

  // Determine water gradient colors based on state
  const getWaterColors = () => {
    if (isMedicineActive) {
      return {
        gradient: 'from-purple-500 via-indigo-500 to-purple-700',
        waveFill: '#a855f7',
        surfaceBorder: 'border-purple-300',
        textColor: 'text-purple-700',
        glowColor: 'rgba(168, 85, 247, 0.4)'
      };
    }
    if (isLowWater) {
      return {
        gradient: 'from-rose-500 via-amber-500 to-red-600',
        waveFill: '#f43f5e',
        surfaceBorder: 'border-rose-300',
        textColor: 'text-rose-700',
        glowColor: 'rgba(244, 63, 94, 0.4)'
      };
    }
    if (isFull) {
      return {
        gradient: 'from-cyan-500 via-blue-500 to-emerald-600',
        waveFill: '#06b6d4',
        surfaceBorder: 'border-cyan-200',
        textColor: 'text-cyan-700',
        glowColor: 'rgba(6, 182, 212, 0.4)'
      };
    }
    if (isFilling) {
      return {
        gradient: 'from-sky-400 via-cyan-500 to-blue-600',
        waveFill: '#38bdf8',
        surfaceBorder: 'border-sky-300',
        textColor: 'text-cyan-700',
        glowColor: 'rgba(56, 189, 248, 0.5)'
      };
    }
    if (isDraining) {
      return {
        gradient: 'from-amber-400 via-sky-500 to-blue-600',
        waveFill: '#38bdf8',
        surfaceBorder: 'border-amber-300',
        textColor: 'text-amber-700',
        glowColor: 'rgba(245, 158, 11, 0.5)'
      };
    }
    // Normal level
    return {
      gradient: 'from-blue-400 via-sky-500 to-blue-600',
      waveFill: '#60a5fa',
      surfaceBorder: 'border-blue-300',
      textColor: 'text-blue-700',
      glowColor: 'rgba(96, 165, 250, 0.3)'
    };
  };

  const colors = getWaterColors();
  const fillPercentage = Math.min(Math.max(percentage, 0), 100);

  // Dynamic Movement Wave Speed Class
  const waveClass = isFilling
    ? 'animate-water-wave-fast'
    : isDraining
    ? 'animate-water-wave'
    : 'animate-water-wave-calm';

  // Dynamic Border & Vessel Halo Class based on movement
  const vesselBorderClass = isFilling
    ? 'animate-inflow-halo border-cyan-400 ring-4 ring-cyan-400/30'
    : isDraining
    ? 'animate-outflow-halo border-amber-400 ring-4 ring-amber-400/30'
    : 'border-slate-300/80';

  return (
    <div className="flex flex-col items-center justify-between w-full h-full select-none py-1">
      {/* Top Header: Distance Readout & Dynamic Movement Status Pill */}
      <div className="flex flex-col items-center mb-2 gap-1.5 w-full">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {/* Distance Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 shadow-2xs text-[10px] font-mono font-bold text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{distanceFromTop} cm</span>
            <span className="text-slate-400 font-sans font-semibold">
              {language === 'ta' ? 'நீருக்கு இடைவெளி' : 'to water surface'}
            </span>
          </div>

          {/* Movement-Based Active Status Pill */}
          {isFilling && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-900 border border-cyan-300 shadow-2xs text-[10px] font-black uppercase tracking-wider animate-pulse">
              <ArrowUpRight className="h-3 w-3 text-cyan-600 animate-bounce" />
              <span>{language === 'ta' ? 'நீர் ஏறுகிறது' : 'INFLOW ACTIVE'}</span>
            </span>
          )}

          {isDraining && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs text-[10px] font-black uppercase tracking-wider animate-pulse">
              <ArrowDownRight className="h-3 w-3 text-amber-600 animate-bounce" />
              <span>{language === 'ta' ? 'நீர் குறைகிறது' : 'OUTFLOW ACTIVE'}</span>
            </span>
          )}

          {!isFilling && !isDraining && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              <span>{language === 'ta' ? 'நிலையான மட்டம்' : 'STEADY'}</span>
            </span>
          )}
        </div>

        {/* Sensor Bracket Horn Graphic with Acoustic Ping Waves */}
        <div className="relative flex flex-col items-center mt-0.5">
          <div className="h-1.5 w-14 rounded-t-sm bg-slate-700 shadow-xs" />
          <div className="h-2 w-5 bg-slate-800 rounded-b-sm border-t border-slate-600 relative flex items-center justify-center">
            {/* Ultrasonic Acoustic Echo Rings */}
            {(isFilling || isDraining) && (
              <span className="absolute -bottom-1 w-6 h-3 rounded-full border border-cyan-400/80 animate-acoustic-echo pointer-events-none" />
            )}
          </div>
        </div>
      </div>

      {/* Main Physical Tank Vessel Container */}
      <div className={`relative w-48 sm:w-56 h-72 sm:h-80 rounded-3xl border-4 ${vesselBorderClass} bg-slate-50/70 p-1 shadow-inner overflow-hidden flex flex-col justify-end backdrop-blur-xs transition-all duration-300`}>
        
        {/* Scale Markings */}
        <div className="absolute left-1.5 inset-y-4 flex flex-col justify-between text-[9px] font-bold font-mono text-slate-400 pointer-events-none z-20">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-[1.5px] bg-slate-400 inline-block" />
            <span className="text-slate-600">100%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-[1px] bg-slate-300 inline-block" />
            <span>75%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-[1.5px] bg-slate-400 inline-block" />
            <span className="text-slate-600">50%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-[1px] bg-slate-300 inline-block" />
            <span>25%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-[1.5px] bg-slate-400 inline-block" />
            <span className="text-slate-600">0%</span>
          </div>
        </div>

        {/* Low Water Threshold Dashed Marker */}
        <div 
          className="absolute left-0 right-0 border-b border-dashed border-rose-400/90 z-20 pointer-events-none flex items-center justify-end pr-2"
          style={{ bottom: `${lowWaterThreshold}%` }}
        >
          <span className="text-[9px] font-extrabold uppercase font-mono text-rose-600 bg-white/90 px-1 py-0.5 rounded shadow-2xs border border-rose-200">
            {lowWaterThreshold}% LOW
          </span>
        </div>

        {/* TOP INLET PIPE & JET STREAM (Active when FILLING) */}
        {isFilling && (
          <div className="absolute top-0 right-4 flex flex-col items-center pointer-events-none z-30">
            {/* Pipe nozzle */}
            <div className="w-4 h-3 bg-slate-700 rounded-b-md border border-slate-600 shadow-xs" />
            {/* Pouring water jet stream */}
            <div
              className="w-1.5 bg-gradient-to-b from-cyan-400 via-sky-400 to-transparent rounded-full animate-water-jet shadow-sm shadow-cyan-400/50"
              style={{ height: `${Math.max(10, 100 - fillPercentage)}%` }}
            />
          </div>
        )}

        {/* BOTTOM OUTLET DRAIN PIPE (Active when DRAINING) */}
        {isDraining && (
          <div className="absolute bottom-1 right-2 flex items-center pointer-events-none z-30">
            <div className="w-4 h-2 rounded-r-md pipe-stream-draining border border-amber-500 shadow-xs animate-pulse" />
          </div>
        )}

        {/* Animated Liquid Water Body */}
        <div
          className={`relative w-full rounded-b-[20px] transition-all duration-700 ease-out bg-gradient-to-t ${colors.gradient} shadow-md overflow-hidden`}
          style={{ height: `${fillPercentage}%` }}
        >
          {/* Surface Animated Wave SVG */}
          <div className="absolute top-0 left-0 right-0 -translate-y-[85%] w-full overflow-hidden leading-none pointer-events-none z-10">
            <svg
              className={`w-[200%] h-4 sm:h-5 text-white/40 ${waveClass}`}
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
            >
              <path
                d="M0,0 C150,90 350,-40 500,50 C650,140 900,10 1200,40 L1200,120 L0,120 Z"
                fill={colors.waveFill}
              />
            </svg>
          </div>

          {/* RISING BUBBLE STREAMS (Active when FILLING) */}
          {isFilling && (
            <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
              <div className="h-2 w-2 rounded-full bg-white/70 animate-water-bubbles absolute bottom-1 left-1/4" style={{ animationDelay: '0.2s' }} />
              <div className="h-3 w-3 rounded-full bg-white/80 animate-water-bubbles absolute bottom-3 right-1/3" style={{ animationDelay: '0.6s' }} />
              <div className="h-1.5 w-1.5 rounded-full bg-white/60 animate-water-bubbles absolute bottom-2 left-1/2" style={{ animationDelay: '1s' }} />
              <div className="h-2.5 w-2.5 rounded-full bg-white/70 animate-water-bubbles absolute bottom-4 right-1/4" style={{ animationDelay: '1.4s' }} />
            </div>
          )}

          {/* SINKING CURRENT STREAMS (Active when DRAINING) */}
          {isDraining && (
            <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
              <div className="w-1 h-6 rounded-full bg-white/40 animate-downward-current absolute top-2 right-1/3" style={{ animationDelay: '0.3s' }} />
              <div className="w-1 h-8 rounded-full bg-white/50 animate-downward-current absolute top-4 right-1/4" style={{ animationDelay: '0.7s' }} />
              <div className="w-0.5 h-5 rounded-full bg-white/40 animate-downward-current absolute top-1 left-1/2" style={{ animationDelay: '1.1s' }} />
            </div>
          )}

          {/* Medicine Active Indicator Tint Effect */}
          {isMedicineActive && (
            <div className="absolute inset-0 bg-purple-600/20 backdrop-blur-[0.5px] pointer-events-none" />
          )}

          {/* Main Percentage & Litres Readout (Inside Water if level allows) */}
          {fillPercentage >= 25 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white drop-shadow-md pointer-events-none z-20">
              <span className="text-3xl font-black tracking-tight">{percentage}%</span>
              <span className="text-xs sm:text-sm font-bold tracking-wide opacity-95">
                {availableLitres} / {capacity} L
              </span>
            </div>
          )}
        </div>

        {/* Text readout in air column if water is below 25% */}
        {fillPercentage < 25 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-20 text-slate-800">
            <span className="text-3xl font-black">{percentage}%</span>
            <span className="text-xs sm:text-sm font-bold text-slate-600">
              {availableLitres} / {capacity} L
            </span>
          </div>
        )}

        {/* Glass reflection highlight overlay */}
        <div className="absolute top-2 left-3 w-3 h-52 bg-gradient-to-b from-white/70 via-white/20 to-transparent rounded-full pointer-events-none z-20" />
      </div>

      {/* Clean Bottom Caption */}
      <div className="text-center pt-2">
        <span className="text-[11px] font-semibold text-slate-400 font-mono">
          {capacity} Litre Vessel • {usableHeight} cm Column
        </span>
      </div>
    </div>
  );
};
