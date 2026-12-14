import React from 'react';
import { Clock, Bot, Phone, Flame, Eye, Calendar, Info, Sparkles, WifiOff, Shield } from 'lucide-react';
import { formatIST } from '../services/templeService';

const STATUS_BADGE = {
  open: 'bg-green-100 text-green-800 border-green-300',
  closed: 'bg-red-100 text-red-800 border-red-300',
  temporarily_closed: 'bg-amber-100 text-amber-800 border-amber-300',
  special_timings: 'bg-purple-100 text-purple-800 border-purple-300',
};

export default function HomeScreen({
  templeStatus,
  timings = [],
  offlineMode,
  onNavigate,
  onOpenAdmin,
  t,
}) {
  const actions = [
    { label: t.templeTimings, icon: Clock, target: 'timings' },
    { label: t.askAI, icon: Bot, target: 'ai' },
    { label: t.connectPriest, icon: Phone, target: 'updates:priest' },
    { label: t.dailyAarti, icon: Flame, target: 'timings' },
    { label: t.digitalDarshan, icon: Eye, target: 'darshan' },
    { label: t.pujaSeva, icon: Sparkles, target: 'updates:seva' },
    { label: t.festivals, icon: Calendar, target: 'updates:festivals' },
    { label: t.templeInfo, icon: Info, target: 'info' },
  ];

  return (
    <div className="space-y-5 pb-24">
      {offlineMode && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-medium">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t.offlineWarning}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="rounded-2xl p-6 bg-gradient-to-br from-maroon to-navy text-ivory shadow-md">
        <p className="text-xs uppercase tracking-widest text-gold font-semibold">{t.appName}</p>
        <h2 className="text-2xl font-bold mt-1">{t.tagline} 🙏</h2>
        <p className="text-xs text-ivory/80 mt-1">{t.subTagline}</p>
      </div>

      {/* Live Temple Status Card */}
      <div className="rounded-2xl p-5 bg-white dark:bg-gray-800 border border-gold/25 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm">{t.liveStatus}</h3>
          {templeStatus ? (
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border uppercase ${
                STATUS_BADGE[templeStatus.status] || 'bg-gray-100 text-gray-700'
              }`}
            >
              {templeStatus.status.replace('_', ' ')}
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
              {t.awaitingSync}
            </span>
          )}
        </div>

        {templeStatus ? (
          <div className="space-y-1.5 text-xs opacity-85">
            {templeStatus.message && <p className="font-medium text-sm opacity-100">{templeStatus.message}</p>}
            {templeStatus.reason && <p>Reason: {templeStatus.reason}</p>}
            {timings.length > 0 && (
              <p className="text-saffron font-medium">
                Official Timings: {timings[0].openingTime} – {timings[0].closingTime} (IST)
              </p>
            )}
            <p className="opacity-70">Last Updated: {formatIST(templeStatus.updatedAt)}</p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs opacity-70">
              Official temple timings and live opening status will appear here once published by the temple administration.
            </p>
            {timings.length > 0 && (
              <p className="text-xs text-saffron font-medium">
                Default Schedule: {timings[0].openingTime} – {timings[0].closingTime} (IST)
              </p>
            )}
          </div>
        )}

        {onOpenAdmin && (
          <div className="mt-3 pt-3 border-t border-gold/15 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('timings')}
              className="text-xs font-semibold text-saffron hover:underline"
            >
              View Full Timings →
            </button>
            <button
              type="button"
              onClick={() => onOpenAdmin('status')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-saffron/15 text-saffron text-xs font-semibold hover:bg-saffron/25 transition"
            >
              <Shield className="w-3.5 h-3.5" /> Admin Panel
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="font-semibold text-sm mb-3">{t.quickActions}</h3>
        <div className="grid grid-cols-4 gap-3">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => onNavigate(item.target)}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-white dark:bg-gray-800 border border-gold/20 shadow-sm hover:border-saffron transition text-center"
              >
                <Icon className="w-5 h-5 text-saffron mb-1.5" />
                <span className="text-[11px] font-medium leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
