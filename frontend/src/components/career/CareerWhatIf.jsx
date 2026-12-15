import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCompare, ArrowRight, CheckCircle2, Milestone, Sparkles, Target,
  BookOpen, Code2, X, Lock, Unlock, Zap,
} from 'lucide-react';
import api from '../../services/api';

function effortFor(missingCount) {
  if (missingCount <= 0) return 'Ready';
  if (missingCount <= 3) return 'Low';
  if (missingCount <= 7) return 'Medium';
  return 'High';
}

function buildMiniProject(skill) {
  const s = String(skill || '').toLowerCase();
  if (s.includes('typescript')) return 'Convert a React state utility to strict TypeScript interfaces with discriminated unions.';
  if (s.includes('html')) return 'Build a semantic, keyboard-accessible portfolio landing page scoring 100 on Lighthouse.';
  if (s.includes('docker')) return 'Containerize a REST API + PostgreSQL stack with a multi-stage Dockerfile and compose file.';
  if (s.includes('sql') || s.includes('postgres')) return 'Design an indexed analytics schema and write 5 window-function queries.';
  if (s.includes('react')) return 'Build a filterable Kanban board with optimistic updates and local persistence.';
  if (s.includes('python')) return 'Create a CLI data-cleaning pipeline that parses CSVs and outputs summary metrics.';
  if (s.includes('aws') || s.includes('cloud')) return 'Deploy a static frontend + serverless API behind HTTPS with environment secrets.';
  return `Build a focused 2-day mini-project demonstrating ${skill} with tests and a clean README.`;
}

function RoleCard({ role, badge, simulatedScore, simulatedMissing }) {
  if (!role) return null;
  const baseScore = Math.round(Number(role.matchScore || 0));
  const displayScore = simulatedScore != null ? simulatedScore : baseScore;
  const delta = displayScore - baseScore;
  const missingCount = simulatedMissing != null ? simulatedMissing : (role.missingSkills || []).length;

  return (
    <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{badge}</p>
        {delta > 0 && (
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            +{delta}% boost
          </span>
        )}
      </div>
      <p className="mt-1 font-black text-slate-900">{role.jobTitle}</p>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0038FF] transition-all duration-300"
            style={{ width: `${Math.min(100, displayScore)}%` }}
          />
        </div>
        <span className="text-xs font-black text-[#0038FF] tabular-nums">{displayScore}%</span>
      </div>
      <p className="mt-1.5 text-xs font-mono text-slate-500">
        {(role.matchedSkills || []).length} matched • {missingCount} remaining
      </p>
    </div>
  );
}

export default function CareerWhatIf({ jobMatches, courses }) {
  const navigate = useNavigate();
  const roles = Array.isArray(jobMatches) ? jobMatches : [];
  const [aIdx, setAIdx] = useState(0);
  const [bIdx, setBIdx] = useState(1);
  const [simulatedSkills, setSimulatedSkills] = useState(() => new Set());
  const [activeSkillNode, setActiveSkillNode] = useState(null);
  const [locking, setLocking] = useState(false);
  const [lockedBanner, setLockedBanner] = useState('');

  const compare = useMemo(() => {
    const A = roles[aIdx];
    const B = roles[bIdx];
    if (!A || !B || aIdx === bIdx) return null;
    const aMatchedLower = new Set((A.matchedSkills || []).map((x) => String(x).toLowerCase()));
    const shared = (A.matchedSkills || []).filter((s) =>
      (B.matchedSkills || []).map((x) => String(x).toLowerCase()).includes(String(s).toLowerCase()),
    );
    const bMissingCoveredByA = (B.missingSkills || []).filter((s) => aMatchedLower.has(String(s).toLowerCase()));
    const bMissing = B.missingSkills || [];

    const toggledCount = bMissing.filter((s) => simulatedSkills.has(String(s))).length;
    const totalB = (B.matchedSkills || []).length + bMissing.length;
    const baseFit = Math.round(Number(B.matchScore || 0));
    const maxGain = Math.max(0, 100 - baseFit);
    const fitBoost = bMissing.length > 0 ? Math.round((toggledCount / bMissing.length) * Math.min(maxGain, 35)) : 0;
    const simulatedFit = Math.min(100, baseFit + fitBoost);
    const remainingCount = Math.max(0, bMissing.length - toggledCount);
    const baseReadiness = B.readiness != null ? Math.round(Number(B.readiness)) : baseFit;
    const simulatedReadiness = Math.min(100, baseReadiness + (totalB > 0 ? Math.round((toggledCount / Math.max(1, bMissing.length)) * (100 - baseReadiness) * 0.7) : 0));

    return {
      A,
      B,
      shared,
      bMissingCoveredByA,
      bMissing,
      toggledCount,
      simulatedFit,
      simulatedReadiness,
      remainingCount,
    };
  }, [roles, aIdx, bIdx, simulatedSkills]);

  if (roles.length < 2) {
    return <div className="card p-6 text-center text-sm text-slate-400">Need at least 2 role matches to compare.</div>;
  }

  const toggleSkill = (skill) => {
    setSimulatedSkills((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });
  };

  const handleLockInGoal = async () => {
    if (!compare?.B) return;
    setLocking(true);
    setLockedBanner('');
    try {
      const chosen = Array.from(simulatedSkills);
      localStorage.setItem('career_locked_skills', JSON.stringify({
        role: compare.B.jobTitle,
        skills: chosen,
        updatedAt: new Date().toISOString(),
      }));
      const { data } = await api.put('/api/roadmaps/goal', { goalName: compare.B.jobTitle });
      window.dispatchEvent(new CustomEvent('career-goal-updated', { detail: data }));
      setLockedBanner(`Locked "${compare.B.jobTitle}" as your active goal${chosen.length ? ` with ${chosen.length} target skill${chosen.length === 1 ? '' : 's'}` : ''}!`);
    } catch {
      setLockedBanner(`Saved target skills locally for ${compare.B.jobTitle}.`);
    } finally {
      setLocking(false);
    }
  };

  const courseFor = (skill) =>
    (courses || []).find((c) => (c.targetSkill || '').toLowerCase() === String(skill).toLowerCase());

  return (
    <div className="space-y-6">
      {/* ── Interactive What-If Simulator ── */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <GitCompare className="text-[#0038FF]" size={22} /> Interactive What-If Skill Simulator
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Toggle missing skills below to see how learning each one boosts your role fit and readiness in real time.
            </p>
          </div>
          {compare && (
            <button
              type="button"
              onClick={handleLockInGoal}
              disabled={locking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0038FF] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0029cc] disabled:opacity-60"
            >
              <Target size={14} />
              {locking ? 'Saving Goal…' : `Lock In ${compare.B.jobTitle} to My Roadmap`}
            </button>
          )}
        </div>

        {lockedBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={14} /> {lockedBanner}</span>
            <button
              type="button"
              onClick={() => navigate('/roadmaps')}
              className="underline hover:text-emerald-950"
            >
              Open Roadmaps →
            </button>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((slot) => (
            <div key={slot} className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {slot === 0 ? 'Current / Baseline Role' : 'Target Role to Simulate'}
              </label>
              <select
                value={slot === 0 ? aIdx : bIdx}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (slot === 0) setAIdx(val);
                  else {
                    setBIdx(val);
                    setSimulatedSkills(new Set());
                    setActiveSkillNode(null);
                  }
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 bg-white focus:border-[#0038FF] outline-none"
              >
                {roles.map((r, i) => <option key={i} value={i}>{r.jobTitle} ({r.matchScore}%)</option>)}
              </select>
            </div>
          ))}
        </div>

        {compare && (
          <>
            <div className="flex flex-col sm:flex-row gap-3">
              <RoleCard role={compare.A} badge="Baseline Role" />
              <RoleCard
                role={compare.B}
                badge="Simulated Target Role"
                simulatedScore={compare.simulatedFit}
                simulatedMissing={compare.remainingCount}
              />
            </div>

            {/* Toggleable Missing Skill Pills */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#0038FF]" />
                  Simulate Learning Missing Skills for {compare.B.jobTitle}
                </p>
                <span className="text-[11px] font-mono font-bold text-[#0038FF]">
                  {compare.toggledCount} / {compare.bMissing.length} simulated • Effort: {effortFor(compare.remainingCount)}
                </span>
              </div>

              {compare.bMissing.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {compare.bMissing.map((skill) => {
                    const active = simulatedSkills.has(String(skill));
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(String(skill))}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#0038FF] bg-[#0038FF] text-white shadow-xs scale-[1.02]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-[#0038FF]'
                        }`}
                      >
                        {active ? <Unlock size={12} /> : <Lock size={12} className="text-slate-400" />}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs font-semibold text-emerald-700">
                  You already cover all core skills listed for {compare.B.jobTitle}!
                </p>
              )}
            </div>

            {/* Compact Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="py-2 pr-3">Metric</th>
                    <th className="py-2 pr-3">{compare.A.jobTitle}</th>
                    <th className="py-2">{compare.B.jobTitle} (Simulated)</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:py-2 [&_td]:pr-3 [&_tr]:border-b [&_tr]:border-slate-50">
                  <tr>
                    <td className="font-bold text-slate-500">Current fit</td>
                    <td className="font-black text-slate-900">{compare.A.matchScore}%</td>
                    <td className="font-black text-[#0038FF]">{compare.simulatedFit}%</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-slate-500">Readiness</td>
                    <td>{compare.A.readiness != null ? `${Math.round(Number(compare.A.readiness))}%` : '—'}</td>
                    <td className="font-bold text-slate-900">{compare.simulatedReadiness}%</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-slate-500">Skills remaining</td>
                    <td>{(compare.A.missingSkills || []).length}</td>
                    <td>{compare.remainingCount}</td>
                  </tr>
                  <tr>
                    <td className="font-bold text-slate-500">Transition effort</td>
                    <td>{effortFor((compare.A.missingSkills || []).length)}</td>
                    <td>{effortFor(compare.remainingCount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ── Clickable RPG-Style Transition Path ── */}
      {compare && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-black text-slate-900 flex items-center gap-2 text-base">
                <Milestone size={17} className="text-[#0038FF]" /> Interactive Transition Path
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any bridge skill node to inspect a weekend mini-project idea and jump to courses or coding practice.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              {compare.shared.length} shared skills carried over
            </span>
          </div>

          {/* RPG Node Progression Track */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="rounded-xl bg-slate-900 text-white px-4 py-3 shrink-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Start</p>
              <p className="text-xs font-black">{compare.A.jobTitle}</p>
            </div>

            <ArrowRight size={16} className="hidden lg:block shrink-0 text-slate-400" />

            <div className="flex flex-1 flex-wrap items-center gap-2">
              {compare.bMissing.length > 0 ? compare.bMissing.slice(0, 8).map((skill) => {
                const unlocked = simulatedSkills.has(String(skill));
                const isOpen = activeSkillNode === skill;
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => setActiveSkillNode(isOpen ? null : skill)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                      isOpen
                        ? 'border-[#0038FF] bg-blue-50 text-[#0038FF] ring-2 ring-[#0038FF]/20'
                        : unlocked
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-[#0038FF]/50'
                    }`}
                  >
                    <Zap size={12} className={unlocked ? 'text-emerald-600' : 'text-[#0038FF]'} />
                    <span>{skill}</span>
                  </button>
                );
              }) : (
                <span className="text-xs font-semibold text-emerald-700">Direct transition — no bridge skills required!</span>
              )}
            </div>

            <ArrowRight size={16} className="hidden lg:block shrink-0 text-slate-400" />

            <div className="rounded-xl bg-[#0038FF] text-white px-4 py-3 shrink-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-blue-200">Target</p>
              <p className="text-xs font-black">{compare.B.jobTitle}</p>
            </div>
          </div>

          {/* Interactive Skill Node Drawer */}
          {activeSkillNode && (
            <div className="rounded-2xl border border-[#0038FF]/25 bg-blue-50/50 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">Skill Quest</p>
                  <h4 className="text-sm font-black text-slate-900">{activeSkillNode}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSkillNode(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>Why recruiters value it:</strong> Core requirement for {compare.B.jobTitle} roles that directly raises your interview callback rate.
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>Weekend Mini-Project:</strong> {buildMiniProject(activeSkillNode)}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {courseFor(activeSkillNode)?.url ? (
                  <a
                    href={courseFor(activeSkillNode).url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0029cc]"
                  >
                    <BookOpen size={12} /> Open Recommended Course
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/courses')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0029cc]"
                  >
                    <BookOpen size={12} /> Browse Courses
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/assessments/coding')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#0038FF] hover:text-[#0038FF]"
                >
                  <Code2 size={12} /> Practice Coding
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
