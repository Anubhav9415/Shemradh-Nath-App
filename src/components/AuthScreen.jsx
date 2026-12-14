import React, { useState } from 'react';
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  resetPassword,
  formatAuthError,
} from '../services/authService';

export default function AuthScreen({ onAuthSuccess, onGuest, t }) {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await registerWithEmail({ fullName, email, password });
      onAuthSuccess(user);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      onAuthSuccess(user);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setNotice('Password reset link sent! Please check your email inbox.');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center p-6 bg-ivory dark:bg-navy text-charcoal dark:text-ivory">
      <div className="max-w-md w-full mx-auto bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gold/20">
        <h2 className="text-2xl font-bold text-center text-maroon dark:text-gold mb-1">
          {t.appName}
        </h2>
        <p className="text-center text-xs opacity-70 mb-6">{t.tagline}</p>

        <div className="flex gap-2 mb-5 bg-ivory dark:bg-gray-900 p-1 rounded-xl">
          {['login', 'signup'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError('');
                setNotice('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize ${
                mode === tab ? 'bg-saffron text-white' : 'opacity-70'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <input
              type="text"
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gold/30 bg-transparent text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gold/30 bg-transparent text-sm"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gold/30 bg-transparent text-sm"
          />

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={handleForgotPassword}
                className="text-xs text-saffron hover:underline"
              >
                Forgot Password?
              </button>
            </div>
          )}

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          {notice && <p className="text-xs text-green-700 dark:text-green-400">{notice}</p>}

          <button
            type="submit"
            disabled={loading}
            className="touch-target w-full py-3 rounded-xl bg-saffron text-white font-semibold disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="touch-target w-full mt-3 py-3 rounded-xl border border-gold/40 text-sm font-medium disabled:opacity-60"
        >
          Continue with Google
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onGuest}
          className="touch-target w-full mt-3 py-2 text-sm text-saffron font-medium"
        >
          {t.guestMode}
        </button>
      </div>
    </div>
  );
}
