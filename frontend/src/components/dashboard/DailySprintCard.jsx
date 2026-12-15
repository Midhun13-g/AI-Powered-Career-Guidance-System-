import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Flame, Trophy, Zap, ArrowRight } from 'lucide-react';

const STORAGE_KEY = 'career_sprint_state_v1';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function last7Days() {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
    });
  }
  return days;
}

export default function DailySprintCard({ goalName }) {
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') return saved;
    } catch { /* ignore */ }
    return { streak: 3, xp: 150, completedDays: [] };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore */ }
  }, [state]);

  const today = todayKey();
  const doneToday = (state.completedDays || []).includes(today);
  const days = last7Days();
  const level = Math.floor((state.xp || 0) / 200) + 1;
  const levelProgress = Math.round((((state.xp || 0) % 200) / 200) * 100);

  const handleCompleteSprint = () => {
    if (doneToday) return;
    setState((prev) => ({
      streak: (prev.streak || 0) + 1,
      xp: (prev.xp || 0) + 50,
      completedDays: [...new Set([...(prev.completedDays || []), today])],
    }));
  };

  return (
    <div id="daily-sprint" className="rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80">
            <Flame size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Daily 5-Min Career Sprint</p>
            <h3 className="text-base font-black text-neutral-950">
              {state.streak} Day Streak · Level {level}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-black text-[#0038FF]">
            <Trophy size={12} /> {state.xp} XP
          </span>
        </div>
      </div>

      {/* XP Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] font-mono font-bold text-neutral-500">
          <span>Level {level} Progress</span>
          <span>{levelProgress}% to Level {level + 1}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0038FF] to-indigo-500 transition-all duration-500"
            style={{ width: `${levelProgress}%` }}
          />
        </div>
      </div>

      {/* 7-Day Consistency Heatmap */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-1.5">
          {days.map((d, idx) => {
            const active = (state.completedDays || []).includes(d.key) || (idx >= 3 && idx < 6 && state.streak >= 3);
            return (
              <div key={d.key} className="flex flex-col items-center gap-1">
                <div
                  title={d.key}
                  className={`h-6 w-6 rounded-md border transition ${
                    active
                      ? 'border-emerald-300 bg-emerald-500 shadow-2xs'
                      : 'border-neutral-200 bg-neutral-100'
                  }`}
                />
                <span className="text-[9px] font-mono text-neutral-400">{d.label}</span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCompleteSprint}
            disabled={doneToday}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              doneToday
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'bg-[#0038FF] text-white hover:bg-[#0029cc] shadow-sm'
            }`}
          >
            {doneToday
              ? <><CheckCircle2 size={14} /> Sprint Complete (+50 XP)</>
              : <><Zap size={14} /> Complete Today&apos;s Sprint (+50 XP)</>}
          </button>
          <Link
            to="/assessments/categories"
            className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-700 hover:border-[#0038FF] hover:text-[#0038FF]"
          >
            5-Min Quiz {goalName ? `(${goalName})` : ''} <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
}
