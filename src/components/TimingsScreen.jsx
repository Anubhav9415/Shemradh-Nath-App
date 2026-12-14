import React, { useState } from 'react';
import { Clock, ArrowLeft, Flame, MapPin } from 'lucide-react';
import { SHIV_TEMPLE_PRESETS } from '../data/shivTempleSchedules';

const TEMPLE_KEYS = ['shemradhnath', 'mahakaleshwar', 'somnath', 'kashi', 'omkareshwar'];

const TEMPLE_LABELS = {
  shemradhnath: 'Shemradhnath Temple',
  mahakaleshwar: 'Mahakal Ujjain',
  somnath: 'Somnath',
  kashi: 'Kashi Vishwanath',
  omkareshwar: 'Omkareshwar',
};

export default function TimingsScreen({ timings, rituals, onBack, onOpenAdmin }) {
  const [selectedTemple, setSelectedTemple] = useState('shemradhnath');
  const referenceTemple = SHIV_TEMPLE_PRESETS[selectedTemple];

  return (
    <div className="space-y-5 pb-24">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back to Home"
            className="touch-target p-2 rounded-xl bg-white dark:bg-gray-800 border border-gold/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold">Temple Timings & Daily Rituals</h2>
        </div>
        {onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gold/30 text-saffron"
          >
            Edit
          </button>
        )}
      </div>

      <div className="rounded-2xl p-5 bg-white dark:bg-gray-800 border border-gold/20">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-saffron" /> Shemradh Nath Timings (Mahakal Ujjain Schedule)
        </h3>
        {timings.length === 0 ? (
          <p className="text-xs opacity-70">
            No official timings published yet. Use the Admin Backend Control panel to add verified timings.
          </p>
        ) : (
          <div className="space-y-2">
            {timings.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-ivory dark:bg-gray-900 text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{item.dayOfWeek}</span>
                  <span>
                    {item.openingTime} – {item.closingTime}
                  </span>
                </div>
                {item.note && <p className="opacity-70">{item.note}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl p-5 bg-white dark:bg-gray-800 border border-gold/20">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <Flame className="w-4 h-4 text-saffron" /> Daily Ritual & Aarti Schedule (IST)
        </h3>
        {rituals.length === 0 ? (
          <p className="text-xs opacity-70">
            No daily rituals published yet. Authorized administrators can publish them in real time.
          </p>
        ) : (
          <div className="space-y-2">
            {rituals.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-ivory dark:bg-gray-900 text-xs">
                <div className="flex justify-between font-semibold gap-2">
                  <span>
                    {r.ritualName}{' '}
                    {r.dayOfWeek && r.dayOfWeek !== 'Daily' ? `(${r.dayOfWeek})` : ''}
                  </span>
                  <span className="text-saffron shrink-0">{r.startTime}</span>
                </div>
                {r.description && <p className="opacity-75 mt-1">{r.description}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Major Shiva & Jyotirlinga Temples Reference */}
      <div className="rounded-2xl p-5 bg-white dark:bg-gray-800 border border-gold/20 space-y-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <MapPin className="w-4 h-4 text-saffron" /> Major Jyotirlinga & Shiv Temple Timings
        </h3>

        <div className="flex flex-wrap gap-1.5">
          {TEMPLE_KEYS.map((key) => {
            const active = selectedTemple === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedTemple(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition ${
                  active
                    ? 'bg-saffron text-white border-saffron'
                    : 'border-gold/30 hover:border-saffron opacity-80'
                }`}
              >
                {TEMPLE_LABELS[key]}
              </button>
            );
          })}
        </div>

        <div className="p-3.5 rounded-xl bg-ivory dark:bg-gray-900 space-y-2 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-sm">{referenceTemple.name}</p>
              <p className="opacity-70">{referenceTemple.location}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-saffron/15 text-saffron font-semibold shrink-0">
              {referenceTemple.hours}
            </span>
          </div>
          <p className="opacity-80">{referenceTemple.note}</p>

          <div className="space-y-1.5 pt-1">
            {referenceTemple.rituals.map((ritual) => (
              <div
                key={ritual.id}
                className="p-2.5 rounded-lg bg-white dark:bg-gray-800 border border-gold/15"
              >
                <div className="flex justify-between font-semibold gap-2">
                  <span>{ritual.ritualName}</span>
                  <span className="text-saffron shrink-0">{ritual.startTime}</span>
                </div>
                {ritual.description && <p className="opacity-70 mt-0.5">{ritual.description}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
