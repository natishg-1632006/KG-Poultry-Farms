import React from 'react';

const THEME_STYLES = {
  emerald: {
    bar: 'from-emerald-500 to-teal-500',
    wash: 'from-emerald-50/75 via-white to-white',
    iconBg: 'from-emerald-500 to-teal-500 shadow-emerald-500/25',
    eyebrow: 'text-emerald-700',
    ringStroke: '#10b981',
    ringText: 'text-emerald-700',
    footerPill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    dot: 'bg-emerald-500'
  },
  teal: {
    bar: 'from-teal-500 to-cyan-500',
    wash: 'from-teal-50/75 via-white to-white',
    iconBg: 'from-teal-500 to-cyan-500 shadow-teal-500/25',
    eyebrow: 'text-teal-700',
    ringStroke: '#14b8a6',
    ringText: 'text-teal-700',
    footerPill: 'bg-teal-50 text-teal-700 border-teal-200/80',
    dot: 'bg-teal-500'
  },
  amber: {
    bar: 'from-amber-400 to-orange-400',
    wash: 'from-amber-50/80 via-white to-white',
    iconBg: 'from-amber-400 to-orange-400 shadow-amber-400/25',
    eyebrow: 'text-amber-700',
    ringStroke: '#f59e0b',
    ringText: 'text-amber-700',
    footerPill: 'bg-amber-50 text-amber-800 border-amber-200/80',
    dot: 'bg-amber-500'
  },
  sky: {
    bar: 'from-sky-500 to-blue-600',
    wash: 'from-sky-50/75 via-white to-white',
    iconBg: 'from-sky-500 to-blue-600 shadow-sky-500/25',
    eyebrow: 'text-sky-700',
    ringStroke: '#0ea5e9',
    ringText: 'text-sky-700',
    footerPill: 'bg-sky-50 text-sky-700 border-sky-200/80',
    dot: 'bg-sky-500'
  },
  indigo: {
    bar: 'from-indigo-500 to-violet-500',
    wash: 'from-indigo-50/75 via-white to-white',
    iconBg: 'from-indigo-500 to-violet-500 shadow-indigo-500/25',
    eyebrow: 'text-indigo-700',
    ringStroke: '#6366f1',
    ringText: 'text-indigo-700',
    footerPill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    dot: 'bg-indigo-500'
  },
  cyan: {
    bar: 'from-cyan-600 to-teal-500',
    wash: 'from-cyan-50/75 via-white to-white',
    iconBg: 'from-cyan-600 to-teal-500 shadow-cyan-500/25',
    eyebrow: 'text-cyan-700',
    ringStroke: '#0891b2',
    ringText: 'text-cyan-700',
    footerPill: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
    dot: 'bg-cyan-500'
  },
  purple: {
    bar: 'from-purple-600 via-indigo-600 to-violet-500',
    wash: 'from-purple-100/80 via-indigo-50/35 to-white',
    iconBg: 'from-purple-600 to-indigo-600 shadow-purple-500/30',
    eyebrow: 'text-purple-700',
    ringStroke: '#7c3aed',
    ringText: 'text-purple-700',
    footerPill: 'bg-purple-50 text-purple-800 border-purple-200/90',
    dot: 'bg-purple-600'
  }
};

const STATUS_BADGE_STYLES = {
  neutral: 'bg-slate-50 text-slate-500 border-slate-200',
  good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200'
};

export const DashboardKpiCard = ({
  eyebrow,
  title,
  value,
  unitLabel,
  icon: Icon,
  iconImage = null,
  iconImageAlt = '',
  theme = 'emerald',
  highlighted = false,
  badgeText = null,
  statsBreakdown = null, // optional [{ label, value, labelColor, valueColor }]
  ringPercent = null,
  metricBadge = null, // { value: '0.0%', subtext: '0% Mortality Rate', variant: 'good' | 'warn' | 'danger' | 'neutral' }
  statusPill = null, // { text: 'Pending Data', variant: 'neutral' | 'good' | 'warn' | 'danger' | 'info', icon?: Component }
  footerPill,
  footerRight
}) => {
  const styles = THEME_STYLES[theme] || THEME_STYLES.emerald;

  // Circular progress ring math
  const hasRing = ringPercent !== null && ringPercent !== undefined && !isNaN(ringPercent);
  const clampedPct = hasRing ? Math.max(0, Math.min(100, Number(ringPercent))) : 0;
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const StatusIcon = statusPill?.icon;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-b ${styles.wash} p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between min-w-0 ${
        highlighted
          ? 'border-purple-300/90 shadow-md ring-2 ring-purple-500/20'
          : 'border-slate-200/80 shadow-xs'
      }`}
    >
      {/* Top gradient accent bar */}
      <div className={`absolute top-0 left-0 right-0 ${highlighted ? 'h-2' : 'h-1.5'} bg-gradient-to-r ${styles.bar}`} />

      {/* Header Row: Small Circular Logo (or Icon Box) at Top Left + Eyebrow / Title */}
      <div className="flex items-center gap-3 min-w-0 pt-0.5">
        {iconImage ? (
          <div className={`h-11 w-11 shrink-0 rounded-full overflow-hidden ring-2 bg-white ${highlighted ? 'ring-purple-200 shadow-md' : 'ring-white shadow-sm'}`}>
            <img
              src={iconImage}
              alt={iconImageAlt || title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : Icon ? (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${styles.iconBg} text-white shadow-sm`}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          {eyebrow && (
            <span className={`block text-[10px] font-extrabold uppercase tracking-wider truncate ${styles.eyebrow}`}>
              {eyebrow}
            </span>
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className={`text-xs font-black uppercase tracking-wide truncate ${highlighted ? 'text-purple-950' : 'text-slate-800'}`}>
              {title}
            </h3>
            {badgeText && (
              <span className="shrink-0 inline-flex items-center rounded-full border border-purple-200 bg-purple-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-purple-800">
                {badgeText}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content: 3-column breakdown (if provided) OR Value + Right Indicator */}
      {statsBreakdown && statsBreakdown.length > 0 ? (
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200/70 rounded-xl border border-slate-200/70 bg-white/85 p-2 text-center shadow-2xs min-w-0">
          {statsBreakdown.map((item, idx) => (
            <div key={idx} className="px-1.5 py-0.5 min-w-0 overflow-hidden">
              <span
                className={`block text-[10px] font-black uppercase tracking-wider mb-0.5 truncate ${item.labelColor || 'text-slate-500'}`}
                title={item.label}
              >
                {item.label}
              </span>
              <span
                className={`block text-xs sm:text-sm font-black leading-tight pb-0.5 truncate ${item.valueColor || 'text-slate-900'}`}
                title={String(item.value)}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      ) : (
      <div className="mt-4 flex items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div
            className="text-2xl sm:text-[28px] font-black tracking-tight text-slate-900 leading-tight pb-0.5 truncate"
            title={String(value)}
          >
            {value}
          </div>
          {unitLabel && (
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
              {unitLabel}
            </span>
          )}
        </div>

        {/* Right Side Indicator */}
        {hasRing ? (
          <div className="relative h-14 w-14 shrink-0" aria-label={`${Math.round(clampedPct)}%`}>
            <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="5"
              />
              <circle
                cx="30"
                cy="30"
                r={radius}
                fill="none"
                stroke={styles.ringStroke}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <span
              className={`absolute inset-0 flex items-center justify-center text-[11px] font-black ${styles.ringText}`}
            >
              {Math.round(clampedPct)}%
            </span>
          </div>
        ) : metricBadge ? (
          <div className="flex flex-col items-end shrink-0 text-right">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-black tracking-tight ${
                STATUS_BADGE_STYLES[metricBadge.variant] || STATUS_BADGE_STYLES.good
              }`}
            >
              {metricBadge.value}
            </span>
            {metricBadge.subtext && (
              <span className="mt-1 text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                {metricBadge.subtext}
              </span>
            )}
          </div>
        ) : statusPill ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
              STATUS_BADGE_STYLES[statusPill.variant] || STATUS_BADGE_STYLES.neutral
            }`}
          >
            {StatusIcon && <StatusIcon className="h-3 w-3 shrink-0" />}
            <span>{statusPill.text}</span>
          </span>
        ) : null}
      </div>
      )}

      {/* Footer Row: Tinted Dot Pill (Left) + Context Text (Right) */}
      {(footerPill || footerRight) && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 min-w-0">
          {footerPill ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold truncate max-w-[62%] ${styles.footerPill}`}
              title={footerPill}
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`} />
              <span className="truncate">{footerPill}</span>
            </span>
          ) : (
            <span />
          )}
          {footerRight && (
            <span
              className="text-[10px] font-semibold text-slate-500 truncate text-right"
              title={footerRight}
            >
              {footerRight}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
