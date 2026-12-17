import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Code2, Compass, Flame, GitCompare, Map, Mic, Search, Target, X, Zap,
} from 'lucide-react';

const ACTIONS = [
  { id: 'sprint', label: 'Start 5-min daily sprint', hint: 'Dashboard', to: '/student/dashboard#daily-sprint', icon: Zap },
  { id: 'roadmaps', label: 'Open Role-based Roadmaps', hint: 'Career Roadmaps', to: '/roadmaps', icon: Map },
  { id: 'courses', label: 'View Recommended Courses', hint: 'Goal-based learning', to: '/courses', icon: BookOpen },
  { id: 'simulate', label: 'Simulate Full Stack transition', hint: 'What-If Simulator', to: '/resume/ai-guidance', icon: GitCompare },
  { id: 'roast', label: 'Roast my resume bullet', hint: 'Candidate Profile', to: '/profile#resume-roast', icon: Flame },
  { id: 'coding', label: 'Goal-based Coding Practice', hint: 'Assessment Engine', to: '/assessments/coding', icon: Code2 },
  { id: 'mock', label: 'Start Mock Interview & Readiness Check', hint: 'Mock Interview', to: '/mock-interview', icon: Mic },
  { id: 'quiz', label: 'Take Free Live Practice Quiz', hint: 'Assessment Hub', to: '/assessments/categories', icon: Target },
  { id: 'guidance', label: 'Open Career Guidance Hub', hint: 'Resume & Roles', to: '/resume/ai-guidance', icon: Compass },
];

export default function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIONS;
    return ACTIONS.filter((a) => `${a.label} ${a.hint}`.toLowerCase().includes(q));
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 pt-24 p-4 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
          <Search size={16} className="text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command (e.g. sprint, roast, roadmap, courses)…"
            className="flex-1 text-sm text-slate-900 outline-none placeholder-slate-400"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">No matching commands.</p>
          ) : (
            filtered.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setQuery('');
                    navigate(action.to);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-blue-50 transition group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-[#0038FF] group-hover:text-white transition">
                      <Icon size={15} />
                    </div>
                    <span className="text-xs font-bold text-slate-900">{action.label}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{action.hint}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[10px] font-mono text-slate-400">
          <span>Quick Actions</span>
          <span>Press Esc to close · Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
