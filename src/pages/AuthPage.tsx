import { signInWithPopup } from 'firebase/auth';
import { useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { loginPortalUser, registerPortalUser } from '../lib/api';
import { auth, googleProvider, VERIFIED_ADMIN_EMAIL } from '../lib/firebase';
import type { AppUser } from '../types';

interface AuthPageProps {
  onSuccess: (user: AppUser, portalToken?: string) => void;
}

export function AuthPage({ onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [adNo, setAdNo] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginPortalUser(identifier, password);
        onSuccess(res.user, res.token);
      } else {
        const res = await registerPortalUser({ displayName, adNo, email, password });
        onSuccess(res.user, res.token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      onSuccess({
        uid: u.uid,
        displayName: u.displayName || u.email || 'Class Member',
        email: u.email || '',
        adNo: '',
        about: '',
        notifyAnnouncements: true,
        notifyResults: true,
        authSource: 'firebase',
        isAdmin: Boolean(u.emailVerified && u.email === VERIFIED_ADMIN_EMAIL),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was canceled.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-8 px-2">
      <div className="w-full max-w-md bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-3xl p-7 sm:p-9">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandLogo size={52} className="mb-3" />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141A18] dark:text-[#F2F4F2]">
            {mode === 'login' ? 'Welcome Back' : 'Join the Portal'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64706B] dark:text-[#92A39C] mt-1">
            Sign in with your admission number, email, or Google account.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#ECE9E2] dark:bg-[#16211E] mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-[#0D1412] text-[#141A18] dark:text-[#F2F4F2]'
                : 'text-[#5D6964] dark:text-[#92A39C]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-white dark:bg-[#0D1412] text-[#141A18] dark:text-[#F2F4F2]'
                : 'text-[#5D6964] dark:text-[#92A39C]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                    Ad. No.
                  </label>
                  <input
                    type="text"
                    value={adNo}
                    onChange={(e) => setAdNo(e.target.value)}
                    placeholder="AMF-2401"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'login' && (
            <div>
              <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
                Ad. No. or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="AMF-2401 or email"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4F5B56] dark:text-[#A3B0AA] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F8F7F4] dark:bg-[#0E1614] border border-[#E5E2DA] dark:border-[#24342F] text-[#141A18] dark:text-[#F2F4F2] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/40"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium rounded-xl bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#EAE6DD] dark:border-[#1E2B27]" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white dark:bg-[#121A18] px-3 text-[#7A8680]">or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-2.5 px-4 text-sm font-medium rounded-xl border border-[#DDD8CC] dark:border-[#2A3B35] text-[#141A18] dark:text-[#F2F4F2] hover:bg-[#F5F2EC] dark:hover:bg-[#182420] transition-colors cursor-pointer"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}
