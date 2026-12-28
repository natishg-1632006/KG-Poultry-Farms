import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getDisplayAppVersion } from './AppUpdateModal';
import {
  LayoutDashboard,
  Users,
  Layers,
  ClipboardList,
  Wheat,
  Syringe,
  Droplets,
  Truck,
  Wallet,
  BarChart3,
  ShieldCheck,
  History,
  X,
  Globe,
  ChevronRight,
  Lock
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { language, setLanguage, t } = useLanguage();

  const farmNav = [
    {
      name: t('dashboard'),
      path: isAdmin ? '/admin/dashboard' : '/farmer/dashboard',
      icon: LayoutDashboard,
      chipClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/70'
    },
    {
      name: t('dailyFarmRecords'),
      path: '/daily-records',
      icon: ClipboardList,
      chipClass: 'bg-teal-50 text-teal-600 border-teal-200/70'
    },
    {
      name: t('feedManagement'),
      path: '/feed',
      icon: Wheat,
      chipClass: 'bg-amber-50 text-amber-600 border-amber-200/70'
    },
    {
      name: t('medicineAndVaccines'),
      path: '/medicine',
      icon: Syringe,
      chipClass: 'bg-rose-50 text-rose-600 border-rose-200/70'
    },
    {
      name: t('dispatchAndBoxSets'),
      path: '/dispatch',
      icon: Truck,
      chipClass: 'bg-cyan-50 text-cyan-600 border-cyan-200/70'
    },
    {
      name: t('incomeAndExpense'),
      path: '/finance',
      icon: Wallet,
      chipClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
    },
    {
      name: t('reportsAndAnalytics'),
      path: '/reports',
      icon: BarChart3,
      chipClass: 'bg-indigo-50 text-indigo-600 border-indigo-200/70'
    },
    ...(isAdmin
      ? [
          {
            name: t('userManagement'),
            path: '/admin/users',
            icon: Users,
            chipClass: 'bg-violet-50 text-violet-600 border-violet-200/70'
          },
          {
            name: t('auditLogs'),
            path: '/admin/audit-logs',
            icon: ShieldCheck,
            chipClass: 'bg-slate-100 text-slate-600 border-slate-200/80'
          }
        ]
      : []),
    {
      name: t('batchManagement'),
      path: '/admin/batches',
      icon: Layers,
      chipClass: 'bg-purple-50 text-purple-600 border-purple-200/70',
      dividerBefore: true
    },
    {
      name: t('batchHistory'),
      path: '/batch-history',
      icon: History,
      chipClass: 'bg-teal-50 text-teal-700 border-teal-200/70'
    }
  ];

  const handleNavClick = (e, path) => {
    e.preventDefault();
    navigate(path);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 lg:w-[268px] shrink-0 flex-col border-r border-slate-200/80 bg-gradient-to-b from-white via-white to-slate-50/70 shadow-sm lg:shadow-none transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none lg:pointer-events-auto'
        }`}
      >
        {/* Mobile Drawer Header */}
        <div className="relative flex h-16 items-center justify-between border-b border-slate-200/80 px-4 lg:hidden">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />
          <div className="flex items-center gap-2.5">
            <img
              src="/kg-logo.jpg"
              alt="KG Poultry Logo"
              className="h-8 w-8 rounded-xl object-contain bg-white ring-1 ring-emerald-500/20 shadow-xs"
            />
            <span className="text-sm font-black tracking-tight text-slate-900">
              {t('navigationMenu')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-2 flex items-center gap-2 px-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
              {t('farmManagement')}
            </span>
          </div>

          <nav className="space-y-1">
            {farmNav.map((item) => {
              const Icon = item.icon;
              return (
                <React.Fragment key={item.path}>
                  {item.dividerBefore && (
                    <div className="my-2 mx-2 border-t border-slate-200/70" />
                  )}
                  <NavLink
                    to={item.path}
                    onClick={(e) => {
                      handleNavClick(e, item.path);
                    }}
                    className={({ isActive }) =>
                      `group flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-[13px] transition-all duration-150 ${
                        isActive
                          ? 'border-emerald-500/30 bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 font-extrabold text-white shadow-sm shadow-emerald-600/25'
                          : 'border-transparent font-bold text-slate-700 hover:border-slate-200/80 hover:bg-slate-50 hover:text-slate-900 hover:shadow-2xs'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border transition-all duration-150 ${
                            isActive
                              ? 'border-white/25 bg-white/20 text-white shadow-inner'
                              : `${item.chipClass} group-hover:scale-105`
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        {isActive && (
                          <ChevronRight className="h-4 w-4 shrink-0 text-white/85" />
                        )}
                      </>
                    )}
                  </NavLink>
                </React.Fragment>
              );
            })}
          </nav>

          {/* Language Switcher Control */}
          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 space-y-2">
            <div className="flex items-center gap-2 px-0.5">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/70">
                <Globe className="h-3 w-3" />
              </span>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                {t('language')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-white p-0.5 border border-slate-200/80 shadow-2xs">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-md py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  language === 'en'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`rounded-md py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  language === 'ta'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>
        </div>

        {/* Footer Brand Card */}
        <div className="border-t border-slate-200/80 p-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-b from-emerald-50/75 via-white to-white p-3 shadow-2xs">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-emerald-500/20 shadow-xs overflow-hidden">
                  <img
                    src="/kg-logo.jpg"
                    alt="KG Logo"
                    className="h-7 w-7 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black tracking-tight text-slate-900 truncate">
                    KG Poultry
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 truncate">
                    <Lock className="h-2.5 w-2.5 shrink-0 text-emerald-600" />
                    <span className="truncate">Encrypted Cloud Sync</span>
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                v{getDisplayAppVersion()}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
