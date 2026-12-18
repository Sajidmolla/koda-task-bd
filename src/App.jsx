onChange={(e) =>
                          setGateways({ ...gateways, rocket: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-amber-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Binance Pay ID (USDT)
                      </label>
                      <input
                        type="text"
                        value={gateways.binance}
                        onChange={(e) =>
                          setGateways({ ...gateways, binance: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Minimum Withdraw (৳)
                      </label>
                      <input
                        type="number"
                        value={gateways.minWithdraw}
                        onChange={(e) =>
                          setGateways({
                            ...gateways,
                            minWithdraw: Number(e.target.value)
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-emerald-400 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                        Special Referral Code (10% Off)
                      </label>
                      <input
                        type="text"
                        value={gateways.specialReferral}
                        onChange={(e) =>
                          setGateways({
                            ...gateways,
                            specialReferral: e.target.value
                          })
                        }
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-cyan-400 font-mono"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <h4 className="text-sm font-semibold text-slate-200">
                      Provider Logos (Upload PNG/JPG)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { key: 'bkashIcon', label: 'bKash Logo' },
                        { key: 'nagadIcon', label: 'Nagad Logo' },
                        { key: 'rocketIcon', label: 'Rocket Logo' }
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-300">
                              {item.label}
                            </span>
                            {gateways[item.key] && (
                              <button
                                type="button"
                                onClick={() =>
                                  setGateways((prev) => ({
                                    ...prev,
                                    [item.key]: ''
                                  }))
                                }
                                className="text-[10px] text-red-400 hover:text-red-300 font-semibold"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          {gateways[item.key] && (
                            <div className="h-16 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-center p-2">
                              <img
                                src={gateways[item.key]}
                                alt={item.label}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          )}
                          <label className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold cursor-pointer transition">
                            <span>📤 Upload Logo File</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const data = await compressImageFile(file, 192);
                                setGateways((prev) => ({
                                  ...prev,
                                  [item.key]: data
                                }));
                                notify(`${item.label} uploaded!`, 'success');
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      syncDoc('settings', 'gateways', gateways);
                      saveBranding({ ...branding, gateways });
                    }}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-sm font-bold rounded-xl text-white shadow-lg"
                  >
                    Save All Settings &amp; Gateways
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#0d1526] border border-slate-800 p-6 rounded-2xl text-xs text-slate-400">
              Active tab: {activeTab}
            </div>
          )}
        </main>
      </div>

      <footer className="bg-[#0d1526] border-t border-slate-800 py-4 px-4 md:px-6 mt-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 justify-center">
            {siteLogo && (
              <img
                src={siteLogo}
                alt="Website Logo"
                className="w-6 h-6 rounded object-contain bg-slate-900 border border-slate-700/70 p-0.5"
              />
            )}
            <span className="font-bold text-blue-400">{branding.brandName}</span>
            <span>•</span>
            <span>{branding.footer?.text || 'Membership-Based Task Platform'}</span>
            <span>•</span>
            <span className="text-emerald-400">
              🛡️ {branding.footer?.badge || 'Personal Deposit Verification'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={branding.footer?.telegramUrl || 'https://t.me/Yours_support_admin'}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-semibold text-xs"
            >
              ✈️ Telegram Support
            </a>
            <span className="text-slate-500">
              {branding.footer?.copyright || '© 2026 KODA Task'}
            </span>
          </div>
        </div>
      </footer>

      {previewScreenshot && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-[95] p-4"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="bg-[#0d1526] border border-slate-700 rounded-2xl max-w-lg w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-white truncate">
                {previewScreenshot.title}
              </p>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs shrink-0"
              >
                ✕
              </button>
            </div>
            <img
              src={previewScreenshot.url}
              alt="Payment Screenshot Proof"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-800 bg-slate-950"
            />
          </div>
        </div>
      )}
    </div>
  );
}
