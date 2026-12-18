import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';

const friendlyError = (err) => {
  const code = err?.code || '';
  const map = {
    'auth/invalid-email': 'Email ta thik nai.',
    'auth/missing-password': 'Password din.',
    'auth/weak-password': 'Password kom pokkhe 6 character hote hobe.',
    'auth/email-already-in-use': 'Ei email diye age-i account khola hoyeche. Login korun.',
    'auth/invalid-credential': 'Email ba password vul.',
    'auth/user-not-found': 'Ei email diye kono account nai.',
    'auth/wrong-password': 'Password vul.',
    'auth/too-many-requests': 'Onek bar chesta hoyeche. Kichukkhon pore abar try korun.',
    'auth/network-request-failed': 'Internet connection check korun.',
    'auth/popup-closed-by-user': 'Google login bondho kora hoyeche.',
    'auth/popup-blocked': 'Browser popup block korechhe. Popup allow korun.',
    'auth/unauthorized-domain':
      'Ei domain Firebase Authorized domains e add kora nai (Authentication → Settings).',
    'auth/operation-not-allowed':
      'Firebase Console e ei sign-in method enable kora nai (Email/Password ba Google).'
  };
  return map[code] || `Error: ${err?.message || code || 'unknown'}`;
};

const inputCls =
  'w-full bg-[#070d18] border border-slate-800 focus:border-blue-500/60 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600';

export default function AuthScreen({ auth, pendingProfileRef, logoUrl }) {
  const params = new URLSearchParams(window.location.search);
  const [mode, setMode] = useState(params.get('ref') ? 'signup' : 'login'); // login | signup | reset
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referral, setReferral] = useState(params.get('ref') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await fn();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'login') {
      run(() => signInWithEmailAndPassword(auth, email.trim(), password));
    } else if (mode === 'signup') {
      if (name.trim().length < 2) return setError('Apnar nam din.');
      if (!/^01\d{9}$/.test(phone.trim()))
        return setError('Mobile number 01XXXXXXXXX format e din (11 digit).');
      run(async () => {
        // Auth state change hoyar age profile data rakhi, jate user doc e jay
        pendingProfileRef.current = {
          name: name.trim(),
          phone: phone.trim(),
          referredBy: referral.trim()
        };
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      });
    } else {
      run(async () => {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo('Password reset link email e pathano hoyeche. Spam folder o check korun.');
      });
    }
  };

  const handleGoogle = () =>
    run(async () => {
      pendingProfileRef.current = {
        name: '',
        phone: '',
        referredBy: referral.trim()
      };
      await signInWithPopup(auth, new GoogleAuthProvider());
    });

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-200 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Logo"
              className="w-14 h-14 mx-auto rounded-2xl object-contain bg-slate-900 border border-slate-700 p-1"
            />
          ) : null}
          <h1 className="text-2xl font-extrabold text-blue-400 tracking-wide">KODA Task</h1>
          <p className="text-xs text-slate-400">
            {mode === 'login' && 'Account e login korun'}
            {mode === 'signup' && 'Notun account create korun'}
            {mode === 'reset' && 'Password reset korun'}
          </p>
        </div>

        <div className="bg-[#0d1526] border border-slate-800/80 p-6 rounded-2xl shadow-2xl space-y-4">
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 gap-1 bg-[#070d18] p-1 rounded-xl border border-slate-800">
              {[
                ['login', 'Login'],
                ['signup', 'Create Account']
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMode(id);
                    setError('');
                    setInfo('');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    mode === id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <>
                <input
                  className={inputCls}
                  placeholder="Full Name / পুরো নাম"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <input
                  className={inputCls}
                  placeholder="Mobile (01XXXXXXXXX)"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  required
                />
              </>
            )}
            <input
              className={inputCls}
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {mode !== 'reset' && (
              <input
                className={inputCls}
                type="password"
                placeholder="Password (min 6)"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            )}
            {mode === 'signup' && (
              <input
                className={inputCls}
                placeholder="Referral Code (optional)"
                value={referral}
                onChange={(e) => setReferral(e.target.value)}
              />
            )}

            {error && (
              <p className="text-xs text-red-300 bg-red-950/50 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            {info && (
              <p className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-lg px-3 py-2">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-bold rounded-xl transition"
            >
              {busy
                ? 'Wait...'
                : mode === 'login'
                ? 'Login'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="flex items-center gap-3 text-[10px] text-slate-500">
                <div className="flex-1 h-px bg-slate-800" />
                <span>OR</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full py-3 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 text-sm font-bold rounded-xl transition flex items-center justify-center gap-2"
              >
                <span className="text-base">G</span>
                <span>Continue with Google</span>
              </button>
            </>
          )}

          <div className="text-center text-xs text-slate-400">
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="hover:text-blue-400 underline"
              >
                Password bhule gechen?
              </button>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="hover:text-blue-400 underline"
              >
                ← Login e fire jan
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
