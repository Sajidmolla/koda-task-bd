import React, { useState } from 'react';
import SplashScreen from './SplashScreen.jsx';
import { DEFAULT_BRANDING, mergeBranding, compressImageFile } from './branding.js';

const inp =
  'w-full bg-slate-950 border border-slate-800 focus:border-indigo-500/60 focus:outline-none rounded-lg px-3 py-2 text-xs text-white';

const Row = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-[11px] font-semibold text-slate-400">{label}</span>
    {children}
  </label>
);

const Color = ({ label, value, onChange }) => (
  <Row label={label}>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-10 h-9 bg-transparent border border-slate-700 rounded cursor-pointer"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inp} font-mono`}
      />
    </div>
  </Row>
);

const Section = ({ title, children }) => (
  <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
    <h4 className="text-sm font-bold text-slate-100">{title}</h4>
    {children}
  </div>
);

export default function BrandingEditor({ branding, onSave, notify }) {
  const [d, setD] = useState(() => mergeBranding(branding));
  const [saving, setSaving] = useState(false);

  const setTop = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setL = (k, v) => setD((p) => ({ ...p, loading: { ...p.loading, [k]: v } }));
  const setP = (k, v) => setD((p) => ({ ...p, portal: { ...p.portal, [k]: v } }));
  const setFeature = (i, k, v) =>
    setD((p) => ({
      ...p,
      portal: {
        ...p.portal,
        features: p.portal.features.map((f, idx) => (idx === i ? { ...f, [k]: v } : f))
      }
    }));

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await compressImageFile(file, 320);
      if (data.length > 600000) {
        notify('Logo onek boro. Chhoto ekta image din.', 'error');
        return;
      }
      setTop('logo', data);
      notify('Logo select hoyeche. Niche "Save" chapun.', 'info');
    } catch (err) {
      notify('Logo load hoyni.', 'error');
    }
  };

  const handleFavicon = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await compressImageFile(file, 64);
      setTop('favicon', data);
      notify('Favicon select hoyeche. Niche "Save" chapun.', 'info');
    } catch (err) {
      notify('Favicon load hoyni.', 'error');
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave(d);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (window.confirm('Shob branding default e fire jabe. Nishchit?')) {
      setD({ ...DEFAULT_BRANDING, logo: d.logo });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">🎨 Branding, Loading Screen ও Login Portal</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ekhane jei poriborton korben ta Save korle shob user er site e live hoye jabe.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold"
          >
            Default
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold"
          >
            {saving ? 'Saving...' : '💾 Save'}
          </button>
        </div>
      </div>

      <Section title="🖼 Website Logo ও Brand">
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-24 h-24 bg-slate-900 border border-slate-700 rounded-2xl flex items-center justify-center p-2 shrink-0">
            <img
              src={d.logo || '/logo.svg'}
              alt="logo"
              className="max-w-full max-h-full object-contain"
            />
          </div>
          <div className="flex-1 w-full space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold cursor-pointer">
                📤 Logo Upload (PNG/JPG/SVG)
                <input type="file" accept="image/*" onChange={handleLogo} className="hidden" />
              </label>
              {d.logo ? (
                <button
                  type="button"
                  onClick={() => setTop('logo', '')}
                  className="px-3 py-2 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-semibold"
                >
                  Logo Remove
                </button>
              ) : null}
            </div>
            <p className="text-[11px] text-slate-500">
              Logo auto chhoto kora hoy ar database e save thake, tai refresh dileo jabe na.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="w-10 h-10 bg-slate-900 border border-slate-700 rounded-lg flex items-center justify-center p-1.5">
                <img
                  src={d.favicon || d.logo || '/logo.svg'}
                  alt="favicon"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold cursor-pointer">
                🔖 Favicon Upload
                <input type="file" accept="image/*" onChange={handleFavicon} className="hidden" />
              </label>
              {d.favicon ? (
                <button
                  type="button"
                  onClick={() => setTop('favicon', '')}
                  className="px-3 py-2 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-semibold"
                >
                  Remove
                </button>
              ) : null}
              <span className="text-[11px] text-slate-500">
                Browser tab er chhoto icon. Khali thakle logo use hobe.
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Row label="Website / Brand er nam">
                <input className={inp} value={d.brandName} onChange={(e) => setTop('brandName', e.target.value)} />
              </Row>
              <Row label="Tagline">
                <input className={inp} value={d.tagline} onChange={(e) => setTop('tagline', e.target.value)} />
              </Row>
            </div>
          </div>
        </div>
      </Section>

      <Section title="⏳ Loading Screen">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={d.loading.enabled}
            onChange={(e) => setL('enabled', e.target.checked)}
          />
          Loading screen chalu rakhun
        </label>
        <div className="grid sm:grid-cols-2 gap-3">
          <Row label="Title">
            <input className={inp} value={d.loading.title} onChange={(e) => setL('title', e.target.value)} />
          </Row>
          <Row label="Subtitle (khali rakhle dekhabe na)">
            <input className={inp} value={d.loading.subtitle} onChange={(e) => setL('subtitle', e.target.value)} />
          </Row>
          <Row label="Animation style">
            <select className={inp} value={d.loading.style} onChange={(e) => setL('style', e.target.value)}>
              <option value="ring">Ring (ghurbe)</option>
              <option value="dots">Dots (lafabe)</option>
              <option value="bar">Progress Bar</option>
            </select>
          </Row>
          <Row label="Minimum koto second dekhabe">
            <input
              type="number"
              min="0"
              max="10"
              step="0.5"
              className={inp}
              value={d.loading.minSeconds}
              onChange={(e) => setL('minSeconds', Number(e.target.value))}
            />
          </Row>
          <Color label="Background" value={d.loading.bg} onChange={(v) => setL('bg', v)} />
          <Color label="Text color" value={d.loading.textColor} onChange={(v) => setL('textColor', v)} />
          <Color label="Accent 1" value={d.loading.accent} onChange={(v) => setL('accent', v)} />
          <Color label="Accent 2" value={d.loading.accent2} onChange={(v) => setL('accent2', v)} />
        </div>
        <div>
          <p className="text-[11px] text-slate-500 mb-1.5">Live preview:</p>
          <SplashScreen branding={d} preview />
        </div>
      </Section>

      <Section title="🔐 Login / Register Portal">
        <div className="grid sm:grid-cols-3 gap-3">
          <Color label="Page background" value={d.portal.bg} onChange={(v) => setP('bg', v)} />
          <Color label="Button color 1" value={d.portal.accent} onChange={(v) => setP('accent', v)} />
          <Color label="Button color 2" value={d.portal.accent2} onChange={(v) => setP('accent2', v)} />
        </div>
        <Row label="Brand description (baam panel)">
          <textarea
            rows={2}
            className={inp}
            value={d.portal.brandDesc}
            onChange={(e) => setP('brandDesc', e.target.value)}
          />
        </Row>
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-slate-400">Feature list (baam panel e 3 ta)</p>
          {d.portal.features.map((f, i) => (
            <div key={i} className="grid grid-cols-[3rem_1fr] sm:grid-cols-[3rem_1fr_1.4fr] gap-2">
              <input
                className={`${inp} text-center`}
                value={f.icon}
                onChange={(e) => setFeature(i, 'icon', e.target.value)}
              />
              <input
                className={inp}
                value={f.title}
                onChange={(e) => setFeature(i, 'title', e.target.value)}
              />
              <input
                className={`${inp} col-span-2 sm:col-span-1`}
                value={f.sub}
                onChange={(e) => setFeature(i, 'sub', e.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            ['tabLogin', 'Login tab er nam'],
            ['tabSignup', 'Register tab er nam'],
            ['loginTitle', 'Login title'],
            ['loginSubtitle', 'Login subtitle'],
            ['signupTitle', 'Register title'],
            ['signupSubtitle', 'Register subtitle'],
            ['loginButton', 'Login button text'],
            ['signupButton', 'Register button text'],
            ['terms', 'Register er niche note'],
            ['footer', 'Footer text']
          ].map(([k, label]) => (
            <Row key={k} label={label}>
              <input className={inp} value={d.portal[k]} onChange={(e) => setP(k, e.target.value)} />
            </Row>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={d.portal.showReferral}
            onChange={(e) => setP('showReferral', e.target.checked)}
          />
          Register form e Refer Code field dekhan
        </label>
      </Section>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={save}
          className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold"
        >
          {saving ? 'Saving...' : '💾 Save Branding'}
        </button>
      </div>
    </div>
  );
}
