import { useState } from 'react';
import { Check, Copy, Share2, Sparkles, Target } from 'lucide-react';

export default function CareerDevCard({ name, goalName, readiness = 0, skills = [] }) {
  const [copied, setCopied] = useState(false);

  let streak = 3;
  try {
    const saved = JSON.parse(localStorage.getItem('career_sprint_state_v1') || 'null');
    if (saved?.streak) streak = saved.streak;
  } catch { /* ignore */ }

  const topSkills = (skills || []).slice(0, 5);

  const handleCopyShare = () => {
    const text = [
      `🚀 ${name || 'Developer'} — Career Readiness Card`,
      goalName ? `🎯 Target Role: ${goalName}` : null,
      `📈 Profile Readiness: ${readiness}%`,
      `🔥 Daily Sprint Streak: ${streak} days`,
      topSkills.length ? `🛠 Top Skills: ${topSkills.join(', ')}` : null,
    ].filter(Boolean).join('\n');
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-[#0026B3] p-6 text-white shadow-lg space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300 flex items-center gap-1">
            <Sparkles size={11} /> Shareable Career Card
          </p>
          <h3 className="mt-1 text-lg font-black tracking-tight">{name || 'Candidate'}</h3>
          <p className="text-xs text-blue-200 flex items-center gap-1.5 mt-0.5">
            <Target size={12} /> {goalName || 'Career Goal Not Set'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-white tabular-nums">{readiness}%</p>
          <p className="text-[10px] uppercase tracking-wider text-blue-200">Readiness</p>
        </div>
      </div>

      {topSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {topSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-blue-100"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-white/10 pt-3">
        <span className="text-xs font-bold text-amber-300">🔥 {streak}-day sprint streak</span>
        <button
          type="button"
          onClick={handleCopyShare}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white text-slate-900 px-3 py-1.5 text-xs font-bold hover:bg-blue-50 transition"
        >
          {copied ? <><Check size={12} className="text-emerald-600" /> Copied for LinkedIn / X</> : <><Share2 size={12} /> Copy Card</>}
        </button>
      </div>
    </div>
  );
}
