import React, { useState } from 'react';
import { Bell, Bot, Heart } from 'lucide-react';

const SLIDES = [
  {
    icon: Heart,
    title: 'Stay Connected with Mahadev',
    desc: 'Experience Shemradh Nath Temple from anywhere in the world with verified temple information.',
  },
  {
    icon: Bell,
    title: 'Never Miss a Temple Update',
    desc: 'Get real-time temple opening status, daily aarti timings, festival schedules, and official announcements.',
  },
  {
    icon: Bot,
    title: 'Your Digital Devotional Companion',
    desc: 'Ask Mahadev AI in Hindi, Gujarati, or English, and connect directly with the temple priest.',
  },
];

export default function OnboardingScreen({ onFinish, t }) {
  const [step, setStep] = useState(0);
  const Icon = SLIDES[step].icon;

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-ivory dark:bg-navy text-charcoal dark:text-ivory">
      <div className="flex justify-end">
        <button onClick={onFinish} className="touch-target text-sm font-medium text-saffron">
          {t.skip}
        </button>
      </div>

      <div className="flex flex-col items-center text-center my-auto px-4">
        <div className="w-20 h-20 rounded-2xl bg-saffron/15 flex items-center justify-center mb-6">
          <Icon className="w-10 h-10 text-saffron" />
        </div>
        <h2 className="text-2xl font-bold mb-3">{SLIDES[step].title}</h2>
        <p className="text-sm opacity-80 max-w-sm leading-relaxed">{SLIDES[step].desc}</p>

        <div className="flex gap-2 mt-8">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-8 bg-saffron' : 'w-2 bg-gold/40'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        onClick={() => (step < SLIDES.length - 1 ? setStep(step + 1) : onFinish())}
        className="touch-target w-full py-3.5 rounded-xl bg-saffron text-white font-semibold shadow"
      >
        {step < SLIDES.length - 1 ? t.next : t.getStarted}
      </button>
    </div>
  );
}
