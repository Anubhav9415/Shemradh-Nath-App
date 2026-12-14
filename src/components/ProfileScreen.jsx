import React, { useEffect, useState } from 'react';
import { User, LogOut, Shield, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { updateUserProfile } from '../services/authService';

export default function ProfileScreen({
  user,
  onUserUpdated,
  onLogout,
  largeText,
  setLargeText,
  lang,
  setLang,
  onOpenAdmin,
}) {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setFullName(user?.fullName || '');
    setPhoneNumber(user?.phoneNumber || '');
  }, [user]);

  const isGuest = !user?.uid || user?.role === 'guest';

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (isGuest) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateUserProfile(user.uid, {
        fullName: fullName.trim() || user.fullName,
        phoneNumber: phoneNumber.trim(),
        preferredLanguage: lang,
      });
      onUserUpdated?.({
        ...user,
        fullName: fullName.trim() || user.fullName,
        phoneNumber: phoneNumber.trim(),
        preferredLanguage: lang,
      });
      setFeedback({ type: 'success', text: 'Profile updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not update profile.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="p-5 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-saffron/15 flex items-center justify-center shrink-0">
          <User className="w-7 h-7 text-saffron" />
        </div>
        <div className="min-w-0">
          <h2 className="font-bold truncate">{user?.fullName || 'Guest Devotee'}</h2>
          <p className="text-xs opacity-70 truncate">{user?.email || 'Guest Mode'}</p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-gold/20 text-[10px] font-semibold uppercase">
            Role: {user?.role || 'guest'}
          </span>
        </div>
      </div>

      {!isGuest && (
        <form
          onSubmit={handleSaveProfile}
          className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-saffron">Devotee Profile</p>
          <input
            type="text"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <input
            type="tel"
            placeholder="Phone Number"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          {feedback && (
            <div
              className={`p-2 rounded-lg text-xs flex items-center gap-1.5 ${
                feedback.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{feedback.text}</span>
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-saffron text-white font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}

      <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Large Text (Accessibility)</p>
          <p className="text-xs opacity-70">Easier reading for elderly devotees</p>
        </div>
        <button
          type="button"
          onClick={() => setLargeText(!largeText)}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            largeText ? 'bg-saffron text-white' : 'bg-gray-200 dark:bg-gray-700'
          }`}
        >
          {largeText ? 'Large' : 'Normal'}
        </button>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Preferred Language</p>
          <p className="text-xs opacity-70">English, हिंदी, or ગુજરાતી</p>
        </div>
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="text-xs bg-white dark:bg-gray-900 border border-gold/30 rounded-lg px-3 py-2"
        >
          <option value="en">English</option>
          <option value="hi">हिंदी</option>
          <option value="gu">ગુજરાતી</option>
        </select>
      </div>

      {onOpenAdmin && (
        <button
          type="button"
          onClick={onOpenAdmin}
          className="touch-target w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-gold/40 text-saffron font-semibold text-sm"
        >
          <Shield className="w-4 h-4" /> Open Admin Backend Control
        </button>
      )}

      <button
        type="button"
        onClick={onLogout}
        className="touch-target w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-red-300 text-red-600 font-semibold text-sm"
      >
        <LogOut className="w-4 h-4" /> Sign Out / Switch Account
      </button>
    </div>
  );
}
