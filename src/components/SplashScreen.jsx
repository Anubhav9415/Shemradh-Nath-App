import React from 'react';
import { Sparkles } from 'lucide-react';

export default function SplashScreen({ onContinue, t }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-maroon via-[#4a101b] to-navy text-ivory p-8 text-center">
      <div className="w-24 h-24 rounded-full border-2 border-gold bg-saffron/20 flex items-center justify-center mb-6 shadow-lg">
        <Sparkles className="w-12 h-12 text-gold" />
      </div>
      <h1 className="text-3xl font-bold tracking-wider text-gold mb-2">{t.appName}</h1>
      <p className="text-lg font-medium text-saffron mb-1">{t.tagline}</p>
      <p className="text-sm text-ivory/75 max-w-xs mb-10">{t.subTagline}</p>
      <button
        onClick={onContinue}
        className="touch-target px-8 py-3 rounded-xl bg-saffron text-white font-semibold shadow-md hover:bg-saffron/90 transition"
      >
        {t.getStarted}
      </button>
    </div>
  );
}
