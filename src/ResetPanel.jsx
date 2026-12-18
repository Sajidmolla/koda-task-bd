import React, { useState } from 'react';

export default function ResetPanel({ onReset, notify }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const n = await onReset();
      notify(`Reset complete! ${n} ta document muchhe geche.`, 'success');
      setText('');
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
          Ei kaj ta ferot nea jabe na. Shuru korar age nishchit hon.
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

      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-300">
          Nishchit korte niche <span className="font-mono text-red-300">RESET</span> likhun
        </label>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="RESET"
          className="w-full sm:w-64 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono"
        />
      </div>

      <button
        type="button"
        disabled={text !== 'RESET' || busy}
        onClick={run}
        className="px-6 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl"
      >
        {busy ? 'Muchha hocche...' : '🧹 Shob data muchhe fresh korun'}
      </button>
    </div>
  );
}
