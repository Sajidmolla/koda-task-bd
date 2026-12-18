import React, { useState } from 'react';

// Password plain text e rakha hoyni, shudhu SHA-256 hash
const RESET_HASH = '208518668707e093c6dbb31a624202658e00bb7014ac635910a5020f8ea7e643';

const sha256 = async (text) => {
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

export default function ResetPanel({ onReset, notify }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fails, setFails] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  const run = async () => {
    setError('');
    if (Date.now() < lockedUntil) {
      setError('Onek bhul chesta. Kichukkhon pore abar try korun.');
      return;
    }
    if (!window.crypto?.subtle) {
      setError('Ei browser e password check kora jacchhe na (HTTPS lagbe).');
      return;
    }
    setBusy(true);
    try {
      const ok = (await sha256(pw)) === RESET_HASH;
      if (!ok) {
        const n = fails + 1;
        setFails(n);
        if (n >= 3) {
          setLockedUntil(Date.now() + 30000);
          setFails(0);
          setError('3 bar bhul. 30 second opekkha korun.');
        } else {
          setError('Password vul.');
        }
        return;
      }
      const n = await onReset();
      notify(`Reset complete! ${n} ta document muchhe geche.`, 'success');
      setPw('');
    } catch (err) {
      console.error(err);
      notify('Reset hoyni: ' + (err?.code || err?.message), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#0d1526] border border-red-500/30 p-5 md:p-6 rounded-2xl shadow-xl space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-red-300">🧹 Data Reset (Admin bade shob fresh)</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Ei kaj ta ferot nea jabe na. Password dile tarpor reset hobe.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 text-xs">
        <div className="bg-red-950/30 border border-red-500/30 rounded-xl p-4 space-y-1.5">
          <p className="font-bold text-red-300">❌ Muchhe jabe</p>
          <ul className="list-disc list-inside text-red-200/80 space-y-1">
            <li>Admin chhara shob user er profile ar balance</li>
            <li>Shob deposit request (screenshot shoho)</li>
            <li>Shob withdrawal request</li>
            <li>Admin er nijer wallet/package (0 hoye jabe)</li>
          </ul>
        </div>
        <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 space-y-1.5">
          <p className="font-bold text-emerald-300">✅ Thakbe</p>
          <ul className="list-disc list-inside text-emerald-200/80 space-y-1">
            <li>Admin account</li>
            <li>Packages ar Tasks</li>
            <li>Payment number, bKash/Nagad/Rocket logo</li>
            <li>Website logo, favicon, loading screen, login design</li>
          </ul>
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        Note: login account (Firebase Authentication) client theke muchha jay na. Purano user ra jodi
        abar login kore, taader notun fresh (0 balance) profile toiri hobe. Puro muchte chaile Firebase
        Console → Authentication → Users theke shobai delete korun.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pw && !busy) run();
        }}
        autoComplete="off"
        className="space-y-2"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="submit"
            disabled={!pw || busy}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl whitespace-nowrap"
          >
            {busy ? 'Muchha hocche...' : '🧹 Data Reset'}
          </button>
          <input
            type="password"
            name="reset-secret"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="Reset Password"
            className="flex-1 sm:max-w-xs bg-slate-950 border border-slate-800 focus:border-red-500/60 focus:outline-none rounded-xl px-4 py-3 text-sm text-white"
          />
        </div>
        {error ? <p className="text-xs text-red-300">⚠ {error}</p> : null}
      </form>
    </div>
  );
}
