import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiBookOpen, FiCompass, FiExternalLink, FiFilter, FiMap, FiSearch, FiTarget,
} from 'react-icons/fi';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../services/api';

const PRICING_BADGE = {
  OFFICIAL_DOCUMENTATION: { label: 'Official Docs', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  OPEN_SOURCE: { label: 'Open Source', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FREE: { label: 'Free', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FREEMIUM: { label: 'Freemium', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  PAID: { label: 'Paid', cls: 'bg-neutral-100 text-neutral-600 border-neutral-200' },
  UNKNOWN: { label: 'Resource', cls: 'bg-neutral-100 text-neutral-500 border-neutral-200' },
};

const FREE_PLATFORMS_BY_FIELD = [
  {
    match: ['frontend', 'react', 'vue', 'angular', 'nextjs', 'html', 'css', 'javascript', 'typescript', 'ux', 'product-design'],
    sources: [
      { name: 'freeCodeCamp Responsive & JS', url: 'https://www.freecodecamp.org/learn/', tag: '100% Free Certifications' },
      { name: 'MDN Web Docs Curriculum', url: 'https://developer.mozilla.org/en-US/curriculum/', tag: 'Official Web Standard' },
      { name: 'Frontend Mentor', url: 'https://www.frontendmentor.io/challenges', tag: 'Free UI Projects' },
    ],
  },
  {
    match: ['backend', 'full-stack', 'java', 'spring', 'node', 'python', 'django', 'golang', 'rust', 'api', 'postgresql', 'sql'],
    sources: [
      { name: 'freeCodeCamp Backend & APIs', url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/', tag: 'Free Hands-on Course' },
      { name: 'Full Stack Open (Univ. of Helsinki)', url: 'https://fullstackopen.com/en/', tag: 'Free University Course' },
      { name: 'PostgreSQL Tutorial', url: 'https://www.postgresqltutorial.com/', tag: 'Free SQL Track' },
    ],
  },
  {
    match: ['ai', 'data', 'mlops', 'machine-learning', 'bi-analyst', 'power-bi'],
    sources: [
      { name: 'Kaggle Learn Micro-Courses', url: 'https://www.kaggle.com/learn', tag: 'Free Interactive Notebooks' },
      { name: 'fast.ai Practical Deep Learning', url: 'https://course.fast.ai/', tag: 'Free Full Course' },
      { name: 'Hugging Face LLM & NLP Course', url: 'https://huggingface.co/learn', tag: 'Free AI Track' },
    ],
  },
  {
    match: ['devops', 'devsecops', 'cloud', 'aws', 'docker', 'kubernetes', 'terraform', 'linux', 'cyber', 'network'],
    sources: [
      { name: 'KodeKloud Free Labs', url: 'https://kodekloud.com/free-labs/', tag: 'Free DevOps Labs' },
      { name: 'AWS Skill Builder (Free Tier)', url: 'https://skillbuilder.aws/', tag: 'Official Cloud Training' },
      { name: 'TryHackMe / Hack The Box Academy', url: 'https://tryhackme.com/', tag: 'Free Security Rooms' },
    ],
  },
];

function getFreePlatforms(slug = '', name = '') {
  const haystack = `${slug} ${name}`.toLowerCase();
  for (const group of FREE_PLATFORMS_BY_FIELD) {
    if (group.match.some((kw) => haystack.includes(kw))) {
      return group.sources;
    }
  }
  return [
    { name: 'freeCodeCamp Curriculum', url: 'https://www.freecodecamp.org/learn/', tag: '100% Free' },
    { name: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/', tag: 'Free University Lectures' },
    { name: 'Exercism Practice Tracks', url: 'https://exercism.org/', tag: 'Free Mentored Tracks' },
  ];
}

export default function RecommendedCoursesPage() {
  const [data, setData] = useState({ goal: null, courses: [] });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [pricingFilter, setPricingFilter] = useState('FREE_ONLY');
  const [phaseFilter, setPhaseFilter] = useState('ALL');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/api/roadmaps/goal/courses')
      .then((res) => { if (active) setData(res.data || { goal: null, courses: [] }); })
      .catch(() => { if (active) setData({ goal: null, courses: [] }); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const goal = data.goal;
  const courses = (data.courses || []).filter((item) => {
    const url = (item.url || '').toLowerCase();
    const provider = (item.provider || '').toLowerCase();
    const title = (item.title || '').toLowerCase();
    return !url.includes('roadmap.sh') && !provider.includes('roadmap.sh') && !title.startsWith('visit dedicated ');
  });

  const phases = useMemo(
    () => ['ALL', ...Array.from(new Set(courses.map((c) => c.phaseName).filter(Boolean)))],
    [courses],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((item) => {
      if (pricingFilter === 'FREE_ONLY') {
        const p = (item.pricingType || '').toUpperCase();
        if (!['FREE', 'OPEN_SOURCE', 'OFFICIAL_DOCUMENTATION', 'FREEMIUM'].includes(p)) return false;
      } else if (pricingFilter !== 'ALL' && (item.pricingType || '').toUpperCase() !== pricingFilter) {
        return false;
      }
      if (phaseFilter !== 'ALL' && item.phaseName !== phaseFilter) return false;
      if (q && !`${item.title} ${item.topicTitle} ${item.provider} ${item.phaseName}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [courses, query, pricingFilter, phaseFilter]);

  const freePlatforms = useMemo(
    () => getFreePlatforms(goal?.goalSlug, goal?.goalName),
    [goal?.goalSlug, goal?.goalName],
  );

  if (loading) {
    return (
      <AppLayout>
        <div className="flex h-[50vh] items-center justify-center text-xs font-semibold text-neutral-500">
          Loading goal-based course recommendations…
        </div>
      </AppLayout>
    );
  }

  if (!goal?.goalName) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0038FF]">
            <FiTarget size={22} />
          </div>
          <h1 className="text-xl font-black text-neutral-900">Set Your Career Goal First</h1>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Pick a Role-based or Skill-based roadmap in Career Roadmaps and click <strong>Set as Goal</strong>.
            We will automatically curate free courses, documentation, coding practice, and assessments for your target field.
          </p>
          <Link
            to="/roadmaps"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0038FF] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0029cc]"
          >
            <FiMap size={14} /> Choose Career Goal
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 max-w-[1400px] mx-auto antialiased">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0038FF]/20 bg-gradient-to-r from-blue-50/80 to-white p-5">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0038FF]">
            Goal-Based Recommended Courses
          </p>
          <h1 className="text-2xl font-black tracking-tight text-neutral-900">
            {goal.goalName} Learning Track
          </h1>
          <p className="text-xs text-neutral-500">
            Curated free courses, official docs, and roadmap resources aligned to your fixed career goal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {goal.hasGraph && goal.goalSlug && (
            <Link
              to={`/roadmaps/${goal.goalSlug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0038FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0029cc]"
            >
              <FiMap size={13} /> Open Roadmap Graph
            </Link>
          )}
          <Link
            to="/roadmaps"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-700 hover:border-blue-200 hover:text-[#0038FF]"
          >
            <FiTarget size={13} /> Change Goal
          </Link>
        </div>
      </div>

      {/* Free External Course Platforms tailored to goal */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-black uppercase tracking-wider text-neutral-700">
          Recommended Free Platforms for {goal.goalName}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {freePlatforms.map((plat) => (
            <a
              key={plat.name}
              href={plat.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                  {plat.tag}
                </span>
                <p className="mt-1 truncate text-xs font-black text-neutral-900">{plat.name}</p>
              </div>
              <FiExternalLink size={14} className="shrink-0 text-emerald-700" />
            </a>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3">
        <div className="relative">
          <FiSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses or topics…"
            className="w-60 rounded-lg border border-neutral-200 py-1.5 pl-7 pr-2 text-xs outline-none focus:border-[#0038FF]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FiFilter size={12} className="text-neutral-400" />
          {[
            { id: 'FREE_ONLY', label: 'Free & Official' },
            { id: 'ALL', label: 'All Resources' },
            { id: 'OFFICIAL_DOCUMENTATION', label: 'Official Docs' },
            { id: 'PAID', label: 'Paid' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPricingFilter(opt.id)}
              className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                pricingFilter === opt.id
                  ? 'border-[#0038FF] bg-blue-50 text-[#0038FF]'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-blue-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
          {phases.length > 1 && (
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[10px] font-bold text-neutral-700 outline-none focus:border-[#0038FF]"
            >
              {phases.map((ph) => (
                <option key={ph} value={ph}>{ph === 'ALL' ? 'All Phases' : ph}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Course Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 bg-white p-8 text-center space-y-2">
          <FiCompass size={20} className="mx-auto text-neutral-400" />
          <p className="text-xs font-semibold text-neutral-500">
            No roadmap course resources matched this filter ({courses.length} total resources for {goal.goalName}).
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.slice(0, 60).map((item, idx) => {
            const badge = PRICING_BADGE[(item.pricingType || 'UNKNOWN').toUpperCase()] || PRICING_BADGE.UNKNOWN;
            return (
              <a
                key={`${item.nodeId}-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-[#0038FF]/40 hover:shadow-md"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-neutral-600">
                      {item.topicTitle}
                    </span>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="text-xs font-black leading-snug text-neutral-900 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-[10px] font-semibold text-neutral-400">
                    {item.provider || 'External Resource'} · {item.phaseName}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2.5 text-[10px] font-bold text-[#0038FF]">
                  <span className="inline-flex items-center gap-1">
                    <FiBookOpen size={11} /> {item.resourceType || 'Course / Guide'}
                  </span>
                  <FiExternalLink size={11} />
                </div>
              </a>
            );
          })}
        </div>
      )}
      </div>
    </AppLayout>
  );
}
