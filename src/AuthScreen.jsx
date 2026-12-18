import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';

const friendlyError = (err) => {
  const code = err?.code || '';
  const map = {
    'auth/invalid-email': 'জিমেইল ঠিকানাটি সঠিক নয়।',
    'auth/missing-password': 'পাসওয়ার্ড দিন।',
    'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
    'auth/email-already-in-use': 'এই জিমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে। অনুগ্রহ করে লগইন করুন।',
    'auth/invalid-credential': 'জিমেইল অথবা পাসওয়ার্ড ভুল।',
    'auth/user-not-found': 'এই জিমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি।',
    'auth/wrong-password': 'পাসওয়ার্ড ভুল।',
    'auth/too-many-requests': 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    'auth/network-request-failed': 'ইন্টারনেট সংযোগ পরীক্ষা করুন।',
    'auth/operation-not-allowed':
      'Firebase Console এ Email/Password সাইন-ইন চালু করা নেই।'
  };
  return map[code] || `সমস্যা হয়েছে: ${err?.message || code || 'অজানা ত্রুটি'}`;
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
  { label: 'খুবই দুর্বল', color: '#ef4444' },
  { label: 'দুর্বল', color: '#ef4444' },
  { label: 'মোটামুটি', color: '#f59e0b' },
  { label: 'ভালো', color: '#10b981' },
  { label: 'শক্তিশালী', color: '#34d399' }
];

const Field = ({ label, icon, children, hint }) => (
  <label className="block space-y-1.5">
    <span className="text-xs font-semibold text-slate-300">{label}</span>
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm opacity-70 pointer-events-none">
        {icon}
      </span>
      {children}
    </div>
    {hint ? <span className="block text-[11px] text-slate-500">{hint}</span> : null}
  </label>
);

const inputCls =
  'w-full bg-[#070d18] border border-slate-800 hover:border-slate-700 focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 transition';

export default function AuthScreen({ auth, pendingProfileRef, branding, onRegister }) {
  const p = branding.portal;
  const params = new URLSearchParams(window.location.search);
  const refFromLink = params.get('ref') || '';
  const [mode, setMode] = useState(refFromLink ? 'signup' : 'login'); // login | signup
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [referral, setReferral] = useState(refFromLink);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const logo = branding.logo || '/logo.svg';
  const pwScore = strength(password);
  const gradient = `linear-gradient(90deg, ${p.accent}, ${p.accent2})`;

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  const run = async (fn) => {
    setBusy(true);
    setError('');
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
    if (name.trim().length < 3) return setError('আপনার পূর্ণ নাম লিখুন (কমপক্ষে ৩ অক্ষর)।');
    if (!/^01\d{9}$/.test(phone.trim()))
      return setError('মোবাইল নম্বর ০১XXXXXXXXX ফরম্যাটে (১১ ডিজিট) দিন।');
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(mail))
      return setError('সঠিক জিমেইল দিন (example@gmail.com)।');
    if (password.length < 6) return setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
    if (password !== password2) return setError('দুইটি পাসওয়ার্ড মিলছে না।');
    run(async () => {
      const profile = {
        name: name.trim(),
        phone: phone.trim(),
        referredBy: p.showReferral ? referral.trim() : ''
      };
      pendingProfileRef.current = profile;
      // Account create hoyei auto login hoy, tarpor profile save hoye dashboard e jay
      const cred = await createUserWithEmailAndPassword(auth, mail, password);
      await updateProfile(cred.user, { displayName: profile.name }).catch(() => {});
      try {
        await onRegister(cred.user, profile);
      } catch (err) {
        setError(
          'অ্যাকাউন্ট তৈরি হয়েছে কিন্তু প্রোফাইল সেভ হয়নি (' +
            (err?.code || err?.message) +
            ')। Firestore Database ও Rules ঠিক আছে কিনা দেখুন।'
        );
      }
    });
  };

  return (
    <div
      className="min-h-screen text-slate-200 relative overflow-hidden flex items-center justify-center px-3 sm:px-4 py-6 sm:py-8"
      style={{ background: p.bg }}
    >
      <div
        className="pointer-events-none absolute -top-40 -left-32 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-20"
        style={{ background: p.accent }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-15"
        style={{ background: p.accent2 }}
      />

      <div className="relative w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden border border-slate-800/80 shadow-2xl shadow-black/50 bg-[#0a1222]">
        {/* ব্র্যান্ড প্যানেল (ডেস্কটপ/ট্যাবলেট) */}
        <div className="hidden md:flex flex-col justify-between p-8 lg:p-9 bg-gradient-to-br from-[#0f1d3a] via-[#0b1630] to-[#0a1222] border-r border-slate-800/80">
          <div className="space-y-5">
            <img
              src={logo}
              alt={branding.brandName}
              className="w-16 h-16 rounded-2xl object-contain bg-slate-900/80 border border-slate-700/70 p-1.5 shadow-lg"
            />
            <div>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-white leading-tight">
                {branding.brandName}
              </h1>
              {branding.tagline ? (
                <p className="text-sm font-semibold mt-1" style={{ color: p.accent2 }}>
                  {branding.tagline}
                </p>
              ) : null}
              {p.brandDesc ? (
                <p className="text-sm text-slate-400 mt-3 leading-relaxed">{p.brandDesc}</p>
              ) : null}
            </div>
          </div>
          <ul className="space-y-4 mt-8">
            {p.features.map((f, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-center text-base">
                  {f.icon}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-100">{f.title}</p>
                  <p className="text-xs text-slate-400">{f.sub}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 mt-8">
            © {new Date().getFullYear()} {branding.brandName}। {p.footer}
          </p>
        </div>

        {/* ফর্ম প্যানেল */}
        <div className="p-5 sm:p-8 space-y-5">
          <div className="md:hidden text-center space-y-1.5">
            <img
              src={logo}
              alt={branding.brandName}
              className="w-16 h-16 mx-auto rounded-2xl object-contain bg-slate-900/80 border border-slate-700/70 p-1.5"
            />
            <h1 className="text-xl font-extrabold text-white">{branding.brandName}</h1>
            {branding.tagline ? (
              <p className="text-xs font-semibold" style={{ color: p.accent2 }}>
                {branding.tagline}
              </p>
            ) : null}
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-white">
              {mode === 'login' ? p.loginTitle : p.signupTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {mode === 'login' ? p.loginSubtitle : p.signupSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 bg-[#070d18] p-1 rounded-xl border border-slate-800">
            {[
              ['login', p.tabLogin],
              ['signup', p.tabSignup]
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchMode(id)}
                className={`py-2.5 text-xs sm:text-sm font-bold rounded-lg transition ${
                  mode === id ? 'text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
                style={mode === id ? { background: gradient } : undefined}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <Field label="পূর্ণ নাম" icon="👤">
                  <input
                    className={inputCls}
                    placeholder="আপনার পূর্ণ নাম লিখুন"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>
                <Field label="মোবাইল নম্বর" icon="📱" hint="ফরম্যাট: ০১XXXXXXXXX (১১ ডিজিট)">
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

            <Field label="জিমেইল" icon="✉️">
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

            <Field label="পাসওয়ার্ড" icon="🔒">
              <input
                className={`${inputCls} pr-16`}
                type={showPw ? 'text' : 'password'}
                placeholder="কমপক্ষে ৬ অক্ষর"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-400 hover:text-blue-300"
              >
                {showPw ? 'লুকান' : 'দেখুন'}
              </button>
            </Field>

            {mode === 'signup' && (
              <>
                {password && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className="h-1.5 rounded-full"
                          style={{
                            background: pwScore >= n ? strengthMeta[pwScore].color : '#1e293b'
                          }}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      পাসওয়ার্ডের মান: {strengthMeta[pwScore].label}
                    </p>
                  </div>
                )}
                <Field label="পাসওয়ার্ড নিশ্চিত করুন" icon="🔐">
                  <input
                    className={inputCls}
                    type={showPw ? 'text' : 'password'}
                    placeholder="পাসওয়ার্ডটি আবার লিখুন"
                    autoComplete="new-password"
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    required
                  />
                </Field>
                {p.showReferral && (
                  <Field
                    label="রেফার কোড (ঐচ্ছিক)"
                    icon="🎁"
                    hint={
                      refFromLink
                        ? '✓ ইনভাইট লিংক থেকে রেফার কোড বসানো হয়েছে'
                        : 'কোনো রেফার কোড থাকলে দিন, না থাকলে ফাঁকা রাখুন'
                    }
                  >
                    <input
                      className={`${inputCls} font-mono`}
                      placeholder="যেমন: KODA777"
                      value={referral}
                      onChange={(e) => setReferral(e.target.value)}
                    />
                  </Field>
                )}
              </>
            )}

            {error && (
              <p className="text-xs text-red-300 bg-red-950/50 border border-red-500/30 rounded-lg px-3 py-2.5">
                ⚠ {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 disabled:opacity-60 text-white text-sm font-extrabold rounded-xl shadow-lg transition active:scale-[0.99] hover:brightness-110"
              style={{ background: gradient }}
            >
              {busy ? 'অপেক্ষা করুন...' : mode === 'login' ? p.loginButton : p.signupButton}
            </button>
          </form>

          <div className="text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <p>
                অ্যাকাউন্ট নেই?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="text-blue-400 font-semibold hover:text-blue-300"
                >
                  নতুন অ্যাকাউন্ট খুলুন
                </button>
              </p>
            ) : (
              <p>
                আগে থেকেই অ্যাকাউন্ট আছে?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-blue-400 font-semibold hover:text-blue-300"
                >
                  লগইন করুন
                </button>
              </p>
            )}
          </div>

          {mode === 'signup' && p.terms ? (
            <p className="text-[11px] text-slate-500 text-center">{p.terms}</p>
          ) : null}
          <p className="md:hidden text-[11px] text-slate-600 text-center">
            © {new Date().getFullYear()} {branding.brandName}। {p.footer}
          </p>
        </div>
      </div>
    </div>
  );
}
