import React, { useState } from 'react';
import SplashScreen from './SplashScreen.jsx';
import { DEFAULT_BRANDING, mergeBranding, compressImageFile } from './branding.js';

const inp =
  'w-full bg-[#090f1d] border border-slate-800 focus:border-amber-400/70 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs text-white';

const Field = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-[11px] font-semibold text-slate-300">{label}</span>
    {children}
  </label>
);

const MediaBox = ({ title, value, fallback, onReplace, onRemove }) => (
  <div className="bg-[#090f1d] border border-slate-800/90 rounded-2xl p-4 space-y-3.5">
    <p className="text-xs font-bold text-slate-200">{title}</p>
    <div className="h-36 rounded-xl bg-[#060b16] border border-slate-800/80 flex items-center justify-center p-4">
      <img
        src={value || fallback}
        alt={title}
        className="max-h-full max-w-full object-contain rounded-lg"
      />
    </div>
    <div className="flex items-center gap-2.5">
      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition">
        <span>↑ Replace</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
          onChange={onReplace}
          className="hidden"
        />
      </label>
      <button
        type="button"
        onClick={onRemove}
        disabled={!value}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 disabled:opacity-40 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
      >
        <span>🗑 Remove</span>
      </button>
    </div>
  </div>
);

export default function BrandingEditor({ branding, onSave, notify }) {
  const [d, setD] = useState(() => mergeBranding(branding));
  const [subTab, setSubTab] = useState('branding');
  const [saving, setSaving] = useState(false);

  const setTop = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const setGroup = (grp, k, v) =>
    setD((p) => ({ ...p, [grp]: { ...p[grp], [k]: v } }));
  const setFeature = (i, k, v) =>
    setD((p) => ({
      ...p,
      portal: {
        ...p.portal,
        features: p.portal.features.map((f, idx) => (idx === i ? { ...f, [k]: v } : f))
      }
    }));

  const handleImage = async (e, applyFn, maxPx = 512) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await compressImageFile(file, maxPx);
      if (data.length > 600000) {
        notify('Image size boro. Chhoto file din.', 'error');
        return;
      }
      applyFn(data);
      notify('Image ready. Save button chapun.', 'info');
    } catch {
      notify('Image load hoyni.', 'error');
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ ...d, updatedAtMs: Date.now() });
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (window.confirm('Branding default e reset korben?')) {
      setD({ ...DEFAULT_BRANDING, updatedAtMs: Date.now() });
    }
  };

  const adsCount = d.ads?.enabled ? 1 : 0;

  return (
    <div className="bg-[#070d18] border border-slate-800/90 rounded-2xl p-4 md:p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-lg md:text-xl font-extrabold text-white">
            Branding, Footer, Payment Logos &amp; Dashboard Ads
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            All settings persist in Firestore (`settings/branding`) with compressed image storage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
          >
            Reset
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 text-xs font-extrabold shadow-lg transition"
          >
            <span>💾</span>
            <span>{saving ? 'Saving...' : 'Save Branding Settings'}</span>
          </button>
        </div>
      </div>

      {/* Reference Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-4">
        {[
          { id: 'branding', icon: '✨', label: 'Branding Settings' },
          { id: 'footer', icon: '🌐', label: 'Footer & Social Links' },
          { id: 'payments', icon: '💳', label: 'Payment Gateways & Logos' },
          { id: 'ads', icon: '📣', label: `Dashboard Ads (${adsCount})` },
          { id: 'loading', icon: '⏳', label: 'Loading Screen' }
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'bg-[#0c1424] text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Branding Settings */}
      {subTab === 'branding' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <Field label="Website Name">
                <input
                  className={inp}
                  value={d.brandName}
                  onChange={(e) => setTop('brandName', e.target.value)}
                />
              </Field>
            </div>
            <div className="md:col-span-4">
              <Field label="Tagline">
                <input
                  className={inp}
                  value={d.tagline}
                  onChange={(e) => setTop('tagline', e.target.value)}
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Primary Color">
                <input
                  type="color"
                  value={d.primaryColor}
                  onChange={(e) => {
                    setTop('primaryColor', e.target.value);
                    setGroup('portal', 'accent', e.target.value);
                  }}
                  className="w-full h-10 rounded-xl bg-[#090f1d] border border-slate-700 p-1 cursor-pointer"
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Secondary Color">
                <input
                  type="color"
                  value={d.secondaryColor}
                  onChange={(e) => {
                    setTop('secondaryColor', e.target.value);
                    setGroup('portal', 'accent2', e.target.value);
                  }}
                  className="w-full h-10 rounded-xl bg-[#090f1d] border border-slate-700 p-1 cursor-pointer"
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MediaBox
              title="Website Logo (HD 512px)"
              value={d.logo}
              fallback="/logo.svg"
              onReplace={(e) => handleImage(e, (v) => setTop('logo', v), 512)}
              onRemove={() => setTop('logo', '')}
            />
            <MediaBox
              title="Website Favicon"
              value={d.favicon}
              fallback={d.logo || '/logo.svg'}
              onReplace={(e) => handleImage(e, (v) => setTop('favicon', v), 128)}
              onRemove={() => setTop('favicon', '')}
            />
          </div>
        </div>
      )}

      {/* 2. Footer & Social Links */}
      {subTab === 'footer' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Footer Description">
            <input
              className={inp}
              value={d.footer.text}
              onChange={(e) => setGroup('footer', 'text', e.target.value)}
            />
          </Field>
          <Field label="Security Badge Text">
            <input
              className={inp}
              value={d.footer.badge}
              onChange={(e) => setGroup('footer', 'badge', e.target.value)}
            />
          </Field>
          <Field label="Telegram Support URL">
            <input
              className={`${inp} font-mono`}
              value={d.footer.telegramUrl}
              onChange={(e) => setGroup('footer', 'telegramUrl', e.target.value)}
            />
          </Field>
          <Field label="Copyright Text">
            <input
              className={inp}
              value={d.footer.copyright}
              onChange={(e) => setGroup('footer', 'copyright', e.target.value)}
            />
          </Field>
          <Field label="Facebook URL (Optional)">
            <input
              className={`${inp} font-mono`}
              value={d.footer.facebookUrl}
              onChange={(e) => setGroup('footer', 'facebookUrl', e.target.value)}
            />
          </Field>
          <Field label="YouTube URL (Optional)">
            <input
              className={`${inp} font-mono`}
              value={d.footer.youtubeUrl}
              onChange={(e) => setGroup('footer', 'youtubeUrl', e.target.value)}
            />
          </Field>
        </div>
      )}

      {/* 3. Payment Gateways & Logos */}
      {subTab === 'payments' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="bKash Personal Number">
              <input
                className={`${inp} font-mono text-amber-300`}
                value={d.gateways.bkash}
                onChange={(e) => setGroup('gateways', 'bkash', e.target.value)}
              />
            </Field>
            <Field label="Nagad Personal Number">
              <input
                className={`${inp} font-mono text-amber-300`}
                value={d.gateways.nagad}
                onChange={(e) => setGroup('gateways', 'nagad', e.target.value)}
              />
            </Field>
            <Field label="Rocket Personal Number">
              <input
                className={`${inp} font-mono text-amber-300`}
                value={d.gateways.rocket}
                onChange={(e) => setGroup('gateways', 'rocket', e.target.value)}
              />
            </Field>
            <Field label="Binance Pay ID">
              <input
                className={`${inp} font-mono`}
                value={d.gateways.binance}
                onChange={(e) => setGroup('gateways', 'binance', e.target.value)}
              />
            </Field>
            <Field label="Minimum Withdraw (৳)">
              <input
                type="number"
                className={`${inp} font-mono text-emerald-400`}
                value={d.gateways.minWithdraw}
                onChange={(e) => setGroup('gateways', 'minWithdraw', Number(e.target.value))}
              />
            </Field>
            <Field label="Special Referral Code (10% Off)">
              <input
                className={`${inp} font-mono text-cyan-300`}
                value={d.gateways.specialReferral}
                onChange={(e) => setGroup('gateways', 'specialReferral', e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { key: 'bkashIcon', label: 'bKash Logo' },
              { key: 'nagadIcon', label: 'Nagad Logo' },
              { key: 'rocketIcon', label: 'Rocket Logo' }
            ].map((item) => (
              <MediaBox
                key={item.key}
                title={item.label}
                value={d.gateways[item.key]}
                fallback="/logo.svg"
                onReplace={(e) =>
                  handleImage(e, (v) => setGroup('gateways', item.key, v), 192)
                }
                onRemove={() => setGroup('gateways', item.key, '')}
              />
            ))}
          </div>
        </div>
      )}

      {/* 4. Dashboard Ads */}
      {subTab === 'ads' && (
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(d.ads.enabled)}
              onChange={(e) => setGroup('ads', 'enabled', e.target.checked)}
            />
            Show Dashboard Announcement Banner
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Badge">
              <input
                className={inp}
                value={d.ads.badge}
                onChange={(e) => setGroup('ads', 'badge', e.target.value)}
              />
            </Field>
            <Field label="Title">
              <input
                className={inp}
                value={d.ads.title}
                onChange={(e) => setGroup('ads', 'title', e.target.value)}
              />
            </Field>
            <Field label="Subtitle">
              <input
                className={inp}
                value={d.ads.subtitle}
                onChange={(e) => setGroup('ads', 'subtitle', e.target.value)}
              />
            </Field>
            <Field label="CTA Button Text">
              <input
                className={inp}
                value={d.ads.ctaText}
                onChange={(e) => setGroup('ads', 'ctaText', e.target.value)}
              />
            </Field>
          </div>
        </div>
      )}

      {/* 5. Loading Screen */}
      {subTab === 'loading' && (
        <div className="space-y-4">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(d.loading.enabled)}
              onChange={(e) => setGroup('loading', 'enabled', e.target.checked)}
            />
            Enable Splash / Loading Screen
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Title">
              <input
                className={inp}
                value={d.loading.title}
                onChange={(e) => setGroup('loading', 'title', e.target.value)}
              />
            </Field>
            <Field label="Subtitle">
              <input
                className={inp}
                value={d.loading.subtitle}
                onChange={(e) => setGroup('loading', 'subtitle', e.target.value)}
              />
            </Field>
            <Field label="Animation Style">
              <select
                className={inp}
                value={d.loading.style}
                onChange={(e) => setGroup('loading', 'style', e.target.value)}
              >
                <option value="ring">Ring</option>
                <option value="dots">Dots</option>
                <option value="bar">Progress Bar</option>
              </select>
            </Field>
          </div>
          <SplashScreen branding={d} preview />
        </div>
      )}
    </div>
  );
}
