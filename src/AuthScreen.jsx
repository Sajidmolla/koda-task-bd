import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';

const friendlyError = (err) => {
  const code = err?.code || '';
  const map = {
    'auth/invalid-email': 'Email ta thik nai.',
    'auth/missing-password': 'Password din.',
    'auth/weak-password': 'Password kom pokkhe 6 character hote hobe.',
    'auth/email-already-in-use': 'Ei Gmail diye age-i account khola hoyeche. Login korun.',
    'auth/invalid-credential': 'Gmail ba password vul.',
    'auth/user-not-found': 'Ei Gmail diye kono account nai.',
    'auth/wrong-password': 'Password vul.',
    'auth/too-many-requests': 'Onek bar chesta hoyeche. Kichukkhon pore abar try korun.',
    'auth/network-request-failed': 'Internet connection check korun.',
    'auth/operation-not-allowed':
      'Firebase Console e Email/Password sign-in enable kora nai (Authentication → Sign-in method).'
  };
  return map[code] || `Error: ${err?.message || code || 'unknown'}`;
};

const strength = (pw) => {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
};
const strengthMeta = [
  { label: 'Khub durbol', color: 'bg-red-500' },
  { label: 'Durbol', color: 'bg-red-500' },
  { label: 'Moderate', color: 'bg-amber-500' },
  { label: 'Valo', color: 'bg-emerald-500' },
  { label: 'Strong', color: 'bg-emerald-400' }
];

const Field = ({ label, icon, children, hint }) => (
  <label className="block space-y-1.5">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
      {label}
    </span>
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm opacity-70 pointer-events-none">
        {icon}
      </span>
      {children}
    </div>
    {hint ? <span className="block text-[10px] text-slate-500">{hint}</span> : null}
  </label>
);

const inputCls =
  'w-full bg-[#070d18] border border-slate-800 hover:border-slate-700 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 transition';

export default function AuthScreen({ auth, pendingProfileRef, logoUrl }) {
  const params = new URLSearchParams(window.location.search);
  const refFromLink = params.get('ref') || '';
  const [mode, setMode] = useState(refFromLink ? 'signup' : 'login'); // login | signup | reset
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [referral, setReferral] = useState(refFromLink);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  let savedLogo = '';
  try {
    savedLogo = localStorage.getItem('koda_logo') || '';
  } catch (e) {
    /* ignore */
  }
  const logo = logoUrl || savedLogo || '/logo.svg';
  const pwScore = strength(password);

  const switchMode = (m) => {
    setMode(m);
    setError('');
    setInfo('');
  };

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
    const mail = email.trim().toLowerCase();
    if (mode === 'login') {
      return run(() => signInWithEmailAndPassword(auth, mail, password));
    }
    if (mode === 'reset') {
      return run(async () => {
        await sendPasswordResetEmail(auth, mail);
        setInfo('Password reset link Gmail e pathano hoyeche. Spam folder o check korun.');
      });
    }
    // signup
    if (name.trim().length < 3) return setError('Apnar full name din (kom pokkhe 3 akkhor).');
    if (!/^01\d{9}$/.test(phone.trim()))
      return setError('Mobile number 01XXXXXXXXX format e din (11 digit).');
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(mail))
      return setError('Shothik Gmail din (example@gmail.com).');
    if (password.length < 6) return setError('Password kom pokkhe 6 character hote hobe.');
    if (password !== password2) return setError('Duita password mile nai.');
    run(async () => {
      // Auth state change hoyar age profile data rakhi, jate user doc e jay
      pendingProfileRef.current = {
        name: name.trim(),
        phone: phone.trim(),
        referredBy: referral.trim()
      };
      const cred = await createUserWithEmailAndPassword(auth, mail, password);
      await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
    });
  };

  const features = [
    ['⚡', 'Daily Task, Daily Income', 'Roj task complete kore earn korun'],
    ['💸', 'Fast Withdrawal', 'bKash / Nagad / Rocket e cashout'],
    ['🤝', 'Referral Bonus', 'Bondhuder invite kore extra income']
  ];

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-200 relative overflow-hidden flex items-center justify-center px-4 py-8">
      {/* background glow */}
      <div className="pointer-events-none absolute -top-40 -left-32 w-[28rem] h-[28rem] rounded-full bg-blue-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden border border-slate-800/80 shadow-2xl shadow-black/50 bg-[#0a1222]">
        {/* Brand panel */}
        <div className="hidden md:flex flex-col justify-between p-9 bg-gradient-to-br from-[#0f1d3a] via-[#0b1630] to-[#0a1222] border-r border-slate-800/80">
          <div className="space-y-5">
            <img
              src={logo}
              alt="KODA Task"
              className="w-16 h-16 rounded-2xl object-contain bg-slate-900/80 border border-slate-700/70 p-1.5 shadow-lg"
            />
            <div>
              <h1 className="text-3xl font-extrabold tracking-wide text-white">
                KODA <span className="text-blue-400">Task</span>
              </h1>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Smart online income platform. Account khulun, membership nin, task
                complete korun ar income withdraw korun.
              </p>
            </div>
          </div>
          <ul className="space-y-4 mt-8">
            {features.map(([icon, title, sub]) => (
              <li key={title} className="flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-center text-base">
                  {icon}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-100">{title}</p>
                  <p className="text-xs text-slate-400">{sub}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-slate-500 mt-8">
            © {new Date().getFullYear()} KODA Task. Shob adhikar songrokkhito.
          </p>
        </div>

        {/* Form panel */}
        <div className="p-6 sm:p-9 space-y-5">
          {/* mobile logo */}
          <div className="md:hidden text-center space-y-2">
            <img
              src={logo}
              alt="KODA Task"
              className="w-16 h-16 mx-auto rounded-2xl object-contain bg-slate-900/80 border border-slate-700/70 p-1.5"
            />
            <h1 className="text-2xl font-extrabold text-white tracking-wide">
              KODA <span className="text-blue-400">Task</span>
            </h1>
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-white">
              {mode === 'login' && 'Welcome back 👋'}
              {mode === 'signup' && 'Notun Account Create Korun'}
              {mode === 'reset' && 'Password Reset'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'login' && 'Gmail ar password diye login korun.'}
              {mode === 'signup' && 'Matro 1 minute e account ready.'}
              {mode === 'reset' && 'Apnar Gmail din, reset link pathabo.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 gap-1 bg-[#070d18] p-1 rounded-xl border border-slate-800">
              {[
                ['login', 'Login'],
                ['signup', 'Create Account']
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchMode(id)}
                  className={`py-2.5 text-xs font-bold rounded-lg transition ${
                    mode === id
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <Field label="Full Name / পুরো নাম" icon="👤">
                  <input
                    className={inputCls}
                    placeholder="Apnar full name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>
                <Field
                  label="Mobile Number / মোবাইল"
                  icon="📱"
                  hint="Format: 01XXXXXXXXX (11 digit)"
                >
                  <input
                    className={`${inputCls} font-mono`}
                    placeholder="01XXXXXXXXX"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    required
                  />
                </Field>
              </>
            )}

            <Field label="Gmail" icon="✉️">
              <input
                className={inputCls}
                type="email"
                placeholder="example@gmail.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>

            {mode !== 'reset' && (
              <Field label="Password" icon="🔒">
                <input
                  className={`${inputCls} pr-16`}
                  type={showPw ? 'text' : 'password'}
                  placeholder="Kom pokkhe 6 character"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </Field>
            )}

            {mode === 'signup' && (
              <>
                {password && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className={`h-1.5 rounded-full ${
                            pwScore >= n ? strengthMeta[pwScore].color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Password: {strengthMeta[pwScore].label}
                    </p>
                  </div>
                )}
                <Field label="Confirm Password" icon="🔐">
                  <input
                    className={inputCls}
                    type={showPw ? 'text' : 'password'}
                    placeholder="Abar password din"
                    autoComplete="new-password"
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    required
                  />
                </Field>
                <Field
                  label="Referral Code (optional)"
                  icon="🎁"
                  hint={refFromLink ? '✓ Invite link theke referral code boshano hoyeche' : 'Kono code thakle din, na thakle khali rakhun'}
                >
                  <input
                    className={`${inputCls} font-mono`}
                    placeholder="Jemon: KODA777"
                    value={referral}
                    onChange={(e) => setReferral(e.target.value)}
                  />
                </Field>
              </>
            )}

            {error && (
              <p className="text-xs text-red-300 bg-red-950/50 border border-red-500/30 rounded-lg px-3 py-2.5">
                ⚠ {error}
              </p>
            )}
            {info && (
              <p className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-lg px-3 py-2.5">
                ✓ {info}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 disabled:opacity-60 text-white text-sm font-extrabold rounded-xl shadow-lg shadow-blue-900/30 transition active:scale-[0.99]"
            >
              {busy
                ? 'Opekkha korun...'
                : mode === 'login'
                ? 'Login'
                : mode === 'signup'
                ? 'Account Create Korun'
                : 'Reset Link Pathan'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-400 space-y-2">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="hover:text-blue-400 underline"
                >
                  Password bhule gechen?
                </button>
                <p>
                  Account nai?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-blue-400 font-semibold hover:text-blue-300"
                  >
                    Create Account
                  </button>
                </p>
              </>
            )}
            {mode === 'signup' && (
              <p>
                Age-i account ache?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-blue-400 font-semibold hover:text-blue-300"
                >
                  Login korun
                </button>
              </p>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="hover:text-blue-400 underline"
              >
                ← Login e fire jan
              </button>
            )}
          </div>

          {mode === 'signup' && (
            <p className="text-[10px] text-slate-500 text-center">
              Account create korle apni platform er niyom-kanun mene nilen.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
