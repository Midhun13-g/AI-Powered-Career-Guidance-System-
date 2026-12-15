import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Compass, Map, Target, X } from 'lucide-react';
import api from '../../services/api';

function resolveRoadmapSlug(title = '') {
  const t = title.toLowerCase();
  if (t.includes('data analyst')) return 'data-analyst';
  if (t.includes('data engineer')) return 'data-engineer';
  if (t.includes('ai') || t.includes('machine learning')) return 'ai-engineer';
  if (t.includes('backend')) return 'backend';
  if (t.includes('frontend')) return 'frontend';
  if (t.includes('full stack') || t.includes('fullstack')) return 'full-stack';
  if (t.includes('cyber') || t.includes('security')) return 'cyber-security';
  if (t.includes('devops')) return 'devops';
  if (t.includes('android')) return 'android';
  if (t.includes('ios')) return 'ios';
  if (t.includes('qa')) return 'qa';
  if (t.includes('product manager')) return 'product-manager';
  return null;
}

const DOMAIN_IDEAS = {
  'data-analyst': {
    focus: 'Clean datasets, write analytical SQL queries, build interactive dashboards, and present business insights.',
    projects: ['Sales & Customer Churn Dashboard (SQL + Power BI / Tableau)', 'E-commerce Funnel Analysis in Python (Pandas)', 'A/B Test Statistical Summary Report'],
  },
  'ai-engineer': {
    focus: 'Design LLM/ML pipelines, fine-tune or integrate models into APIs, and evaluate accuracy & latency in production.',
    projects: ['RAG Document Q&A Service with FastAPI & Vector Search', 'Resume-to-Job Semantic Matcher', 'Automated Evaluation Harness for LLM Prompts'],
  },
  backend: {
    focus: 'Architect REST/GraphQL APIs, design relational schemas, handle authentication, caching, and reliable deployments.',
    projects: ['JWT Auth + Role-Based Task API (Spring Boot / Node)', 'URL Shortener with Redis Caching & Rate Limiting', 'Event-Driven Order Notification Service'],
  },
  'cyber-security': {
    focus: 'Assess vulnerabilities, monitor network traffic, harden cloud/Linux systems, and respond to security incidents.',
    projects: ['OWASP Top 10 Audit & Patch Report on a Web App', 'Log Anomaly & Intrusion Alert Script (Python)', 'Home Lab SIEM Monitoring Setup'],
  },
  frontend: {
    focus: 'Build accessible, responsive interfaces with modern component architectures, state management, and fast rendering.',
    projects: ['Interactive Data Visualization Dashboard (React + Tailwind)', 'Accessible Multi-Step Form & Validation Engine', 'Kanban Workflow Board with Optimistic Updates'],
  },
};

export default function CareerPreviewCard({ career }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalSaved, setGoalSaved] = useState(false);

  const slug = resolveRoadmapSlug(career.title);
  const ideas = DOMAIN_IDEAS[slug] || {
    focus: `Build core depth across ${(career.skills || []).join(', ') || 'key domain tools'} and ship portfolio-ready projects.`,
    projects: [
      `End-to-end starter project using ${career.skills?.[0] || 'core tools'}`,
      'Automated test suite & CI pipeline on GitHub',
      'Architecture & trade-offs write-up for interviews',
    ],
  };

  const handleSetGoal = async () => {
    setSavingGoal(true);
    try {
      const { data } = await api.put('/api/roadmaps/goal', {
        goalSlug: slug,
        goalName: career.title,
      });
      window.dispatchEvent(new CustomEvent('career-goal-updated', { detail: data }));
      setGoalSaved(true);
    } catch {
      // ignore
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full text-left rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0038FF]/30 hover:shadow-lg cursor-pointer group"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <BriefcaseBusiness size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-bold text-slate-950 group-hover:text-[#0038FF] transition-colors">{career.title}</h3>
              <p className="text-xs font-bold text-emerald-600">{career.match}% match</p>
            </div>
          </div>
          <ArrowRight className="text-slate-300 group-hover:text-[#0038FF] group-hover:translate-x-0.5 transition-all" size={18} aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-600">{career.description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {career.skills.map((skill) => (
            <span key={skill} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{skill}</span>
          ))}
        </div>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0038FF]">
                  <Compass size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950">{career.title}</h3>
                  <p className="text-xs font-bold text-emerald-600">{career.match}% profile match</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Domain Focus</p>
                <p className="mt-1 leading-relaxed">{ideas.focus}</p>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Portfolio Project Ideas</p>
                <ul className="mt-1.5 space-y-1.5">
                  {ideas.projects.map((proj) => (
                    <li key={proj} className="flex items-start gap-2 text-xs font-medium text-slate-700">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#0038FF]" />
                      <span>{proj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Core Skills</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {career.skills.map((skill) => (
                    <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleSetGoal}
                disabled={savingGoal || goalSaved}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  goalSaved
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#0038FF] hover:text-[#0038FF]'
                }`}
              >
                <Target size={14} />
                {goalSaved ? 'Goal Saved!' : savingGoal ? 'Saving…' : 'Set as My Goal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate(slug ? `/roadmaps/${slug}` : '/roadmaps');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0038FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0029cc]"
              >
                <Map size={14} />
                Open Visual Roadmap
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
