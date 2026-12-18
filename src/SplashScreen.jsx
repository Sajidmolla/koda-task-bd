import React from 'react';

export default function SplashScreen({ branding, preview = false }) {
  const l = branding.loading;
  const logo = branding.logo || '/logo.svg';
  return (
    <div
      className={`${
        preview ? 'relative h-72 rounded-2xl border border-slate-800' : 'fixed inset-0 z-[200] min-h-screen'
      } flex flex-col items-center justify-center overflow-hidden px-6 text-center`}
      style={{ background: l.bg, color: l.textColor }}
    >
      <style>{`
        @keyframes kodaBar { 0%{transform:translateX(-100%)} 100%{transform:translateX(260%)} }
        @keyframes kodaFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
      `}</style>
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{ background: l.accent }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{ background: l.accent2 }}
      />

      <div className="relative flex flex-col items-center gap-5">
        <div className="relative" style={{ animation: 'kodaFloat 2.4s ease-in-out infinite' }}>
          <img
            src={logo}
            alt={l.title}
            className="w-20 h-20 rounded-2xl object-contain p-2 border"
            style={{ background: 'rgba(15,23,42,0.7)', borderColor: `${l.accent}55` }}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-wide">{l.title}</h1>
          {l.subtitle ? (
            <p className="text-xs opacity-70">{l.subtitle}</p>
          ) : null}
        </div>

        {l.style === 'dots' && (
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2.5 h-2.5 rounded-full animate-bounce"
                style={{
                  background: i === 1 ? l.accent2 : l.accent,
                  animationDelay: `${i * 0.15}s`
                }}
              />
            ))}
          </div>
        )}
        {l.style === 'bar' && (
          <div
            className="w-48 h-1.5 rounded-full overflow-hidden"
            style={{ background: 'rgba(148,163,184,0.2)' }}
          >
            <div
              className="h-full w-1/3 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${l.accent}, ${l.accent2})`,
                animation: 'kodaBar 1.3s ease-in-out infinite'
              }}
            />
          </div>
        )}
        {(l.style === 'ring' || !['dots', 'bar'].includes(l.style)) && (
          <div
            className="w-9 h-9 rounded-full border-[3px] animate-spin"
            style={{
              borderColor: `${l.accent}33`,
              borderTopColor: l.accent,
              borderRightColor: l.accent2
            }}
          />
        )}
      </div>
    </div>
  );
}
