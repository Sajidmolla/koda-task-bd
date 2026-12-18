import React, { useState } from 'react';

const inp =
  'w-full bg-slate-950 border border-slate-800 focus:border-indigo-500/60 focus:outline-none rounded-lg px-3 py-2 text-xs text-white';

const EMPTY = {
  title: '',
  category: '',
  desc: '',
  reward: '',
  timerSec: '8',
  link: '',
  linkLabel: 'Visit Link'
};

const Row = ({ label, children, className = '' }) => (
  <label className={`block space-y-1 ${className}`}>
    <span className="text-[11px] font-semibold text-slate-400">{label}</span>
    {children}
  </label>
);

function TaskForm({ value, onChange }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <Row label="Task er nam *" className="sm:col-span-2">
        <input className={inp} value={value.title} onChange={(e) => set('title', e.target.value)} />
      </Row>
      <Row label="Category">
        <input
          className={inp}
          placeholder="Jemon: Portal Visit"
          value={value.category}
          onChange={(e) => set('category', e.target.value)}
        />
      </Row>
      <Row label="Reward (৳) *">
        <input
          type="number"
          min="0"
          step="0.5"
          className={`${inp} font-mono text-emerald-400`}
          value={value.reward}
          onChange={(e) => set('reward', e.target.value)}
        />
      </Row>
      <Row label="Timer (second) *">
        <input
          type="number"
          min="1"
          className={`${inp} font-mono`}
          value={value.timerSec}
          onChange={(e) => set('timerSec', e.target.value)}
        />
      </Row>
      <Row label="Button er nam">
        <input
          className={inp}
          value={value.linkLabel}
          onChange={(e) => set('linkLabel', e.target.value)}
        />
      </Row>
      <Row label="Task Link (URL)" className="sm:col-span-2">
        <input
          className={`${inp} font-mono`}
          placeholder="https://..."
          value={value.link}
          onChange={(e) => set('link', e.target.value)}
        />
      </Row>
      <Row label="Description" className="sm:col-span-2">
        <textarea
          rows={2}
          className={inp}
          value={value.desc}
          onChange={(e) => set('desc', e.target.value)}
        />
      </Row>
    </div>
  );
}

const validate = (t) => {
  if (!t.title.trim()) return 'Task er nam din.';
  if (!(Number(t.reward) >= 0) || t.reward === '') return 'Reward sonkha din.';
  if (!(Number(t.timerSec) >= 1)) return 'Timer kom pokkhe 1 second.';
  if (t.link && !/^https?:\/\//i.test(t.link.trim()))
    return 'Link http:// ba https:// diye shuru hote hobe.';
  return '';
};

const normalize = (t) => ({
  ...t,
  title: t.title.trim(),
  category: (t.category || '').trim(),
  desc: (t.desc || '').trim(),
  reward: Number(t.reward),
  timerSec: Math.round(Number(t.timerSec)),
  link: (t.link || '').trim(),
  linkLabel: (t.linkLabel || '').trim() || 'Visit Link'
});

export default function TaskManager({ tasks, onSave, onDelete, notify }) {
  const [draft, setDraft] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const sorted = [...tasks].sort(
    (a, b) => (a.createdAtMs || Number(a.id) || 0) - (b.createdAtMs || Number(b.id) || 0)
  );

  const add = (e) => {
    e.preventDefault();
    const err = validate(draft);
    if (err) return notify(err, 'error');
    const now = Date.now();
    onSave(normalize({ ...draft, id: 't' + now, createdAtMs: now }));
    setDraft(EMPTY);
    notify('Notun task add hoyeche!', 'success');
  };

  const saveEdit = () => {
    const err = validate(edit);
    if (err) return notify(err, 'error');
    onSave(normalize(edit));
    setEditId(null);
    setEdit(null);
    notify('Task update hoyeche!', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#0d1526] border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">✨ Notun Task Add Korun</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Task save korle shob user er Tasks page e sathe sathe dekha jabe.
          </p>
        </div>
        <form onSubmit={add} className="space-y-4">
          <TaskForm value={draft} onChange={setDraft} />
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl"
          >
            ➕ Task Add Korun
          </button>
        </form>
      </div>

      <div className="bg-[#0d1526] border border-slate-800 p-4 md:p-6 rounded-2xl shadow-xl space-y-4">
        <h3 className="text-lg font-semibold text-white">
          📋 Shob Task <span className="text-slate-500 text-sm">({sorted.length})</span>
        </h3>

        {sorted.length === 0 && (
          <p className="text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
            Ekhono kono task nai. Upore theke notun task add korun.
          </p>
        )}

        <div className="space-y-3">
          {sorted.map((t, i) => (
            <div key={t.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
              {editId === t.id ? (
                <div className="space-y-4">
                  <TaskForm
                    value={{ ...edit, reward: String(edit.reward), timerSec: String(edit.timerSec) }}
                    onChange={setEdit}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={saveEdit}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg"
                    >
                      💾 Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(null);
                        setEdit(null);
                      }}
                      className="px-5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500">#{i + 1}</span>
                      <p className="text-sm font-bold text-white break-words">{t.title}</p>
                      {t.category ? (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] text-slate-300">
                          {t.category}
                        </span>
                      ) : null}
                    </div>
                    {t.desc ? <p className="text-xs text-slate-400">{t.desc}</p> : null}
                    <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300">
                        ৳{Number(t.reward).toFixed(2)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/30 text-amber-300">
                        ⏱ {t.timerSec}s
                      </span>
                      {t.link ? (
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 max-w-full truncate">
                          🔗 {t.link}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(t.id);
                        setEdit({ ...t });
                        setConfirmId(null);
                      }}
                      className="px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold rounded-lg"
                    >
                      ✏️ Edit
                    </button>
                    {confirmId === t.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(t.id);
                            setConfirmId(null);
                            notify('Task delete hoyeche.', 'info');
                          }}
                          className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg"
                        >
                          Haan, delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="px-3 py-2 bg-slate-800 border border-slate-700 text-xs rounded-lg"
                        >
                          Na
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(t.id)}
                        className="px-4 py-2 bg-red-950/60 hover:bg-red-900/60 border border-red-500/40 text-red-300 text-xs font-semibold rounded-lg"
                      >
                        🗑 Delete
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
