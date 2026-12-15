import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiExternalLink,
  FiCheckCircle,
  FiCode,
  FiShield,
  FiArrowLeft,
  FiFilter,
  FiTarget,
  FiClock,
  FiZap,
  FiAlertTriangle,
  FiCpu,
  FiChevronDown,
} from 'react-icons/fi';
import AppLayout from '../../components/layout/AppLayout';
import useAssessment from '../../hooks/useAssessment';
import api from '../../services/api';

// Master problem bank mapped to curriculum competency vectors
const CURATED_PROBLEM_BANK = [
  {
    id: 'PRB-01',
    title: 'Two Sum & Complement Lookup',
    skillVector: 'Hash Tables & Arrays',
    careerTrack: 'Backend Developer',
    platform: 'LeetCode',
    difficulty: 'Foundational',
    timeEstimate: '15 mins',
    benchmarkGapThreshold: 80, // Flagged if candidate score in this vector < 80%
    link: 'https://leetcode.com/problems/two-sum/',
    description: 'Find two indices whose values sum to a specific target. Directly addresses hash table lookup and space-time tradeoffs.',
    tags: ['Hash Table', 'Array', 'O(n) Target'],
  },
  {
    id: 'PRB-02',
    title: 'Department Highest & Top 3 Salaries',
    skillVector: 'SQL Queries',
    careerTrack: 'Data Engineer',
    platform: 'LeetCode SQL',
    difficulty: 'Intermediate',
    timeEstimate: '25 mins',
    benchmarkGapThreshold: 75,
    link: 'https://leetcode.com/problems/department-top-three-salaries/',
    description: 'Filter grouped analytical results using window ranking functions (DENSE_RANK) without costly subquery table scans.',
    tags: ['Window Functions', 'JOIN Optimization', 'Schema Design'],
  },
  {
    id: 'PRB-03',
    title: 'LRU Cache Design & Concurrent Invalidation',
    skillVector: 'System Design',
    careerTrack: 'Backend Developer',
    platform: 'LeetCode',
    difficulty: 'Advanced',
    timeEstimate: '45 mins',
    benchmarkGapThreshold: 70,
    link: 'https://leetcode.com/problems/lru-cache/',
    description: 'Synthesize a Least Recently Used eviction strategy using a doubly linked list combined with hash indexing.',
    tags: ['Doubly Linked List', 'Design', 'O(1) Constraints'],
  },
  {
    id: 'PRB-04',
    title: 'Valid Parentheses & Syntax Trees',
    skillVector: 'Stacks & Queues',
    careerTrack: 'Full Stack Developer',
    platform: 'LeetCode',
    difficulty: 'Foundational',
    timeEstimate: '15 mins',
    benchmarkGapThreshold: 85,
    link: 'https://leetcode.com/problems/valid-parentheses/',
    description: 'Validate bracket symmetry using a strict LIFO stack. Essential for compiler AST and JSON parse verification.',
    tags: ['Stack', 'State Machine', 'String'],
  },
  {
    id: 'PRB-05',
    title: 'Binary Tree Level Order Traversal',
    skillVector: 'Data Structures & Algorithms',
    careerTrack: 'AI/ML Engineer',
    platform: 'LeetCode',
    difficulty: 'Intermediate',
    timeEstimate: '30 mins',
    benchmarkGapThreshold: 70,
    link: 'https://leetcode.com/problems/binary-tree-level-order-traversal/',
    description: 'Traverse hierarchical node structures level-by-level using queue-based Breadth-First Search (BFS).',
    tags: ['BFS', 'Queue', 'Graph Traversal'],
  },
  {
    id: 'PRB-06',
    title: 'Container With Most Water',
    skillVector: 'Two Pointers & Optimization',
    careerTrack: 'Backend Developer',
    platform: 'LeetCode',
    difficulty: 'Intermediate',
    timeEstimate: '25 mins',
    benchmarkGapThreshold: 75,
    link: 'https://leetcode.com/problems/container-with-most-water/',
    description: 'Find two vertical boundaries that maximize trapped volume using a two-pointer converging search.',
    tags: ['Two Pointer', 'Greedy', 'Array'],
  },
  {
    id: 'PRB-07',
    title: 'Debounce & Async Rate Limiter',
    skillVector: 'Frontend & JavaScript',
    careerTrack: 'Frontend Developer',
    platform: 'LeetCode JS',
    difficulty: 'Foundational',
    timeEstimate: '15 mins',
    benchmarkGapThreshold: 80,
    link: 'https://leetcode.com/problems/debounce/',
    description: 'Implement a production debounce utility to prevent redundant API calls during rapid UI input events.',
    tags: ['JavaScript', 'Closures', 'Timers'],
  },
  {
    id: 'PRB-08',
    title: 'DOM Event Delegation & Interactive Card Grid',
    skillVector: 'UI & Accessibility',
    careerTrack: 'Frontend Developer',
    platform: 'Frontend Mentor',
    difficulty: 'Intermediate',
    timeEstimate: '35 mins',
    benchmarkGapThreshold: 75,
    link: 'https://www.frontendmentor.io/challenges',
    description: 'Build a responsive, keyboard-accessible component grid with state filtering and semantic HTML.',
    tags: ['HTML/CSS', 'React', 'Accessibility'],
  },
  {
    id: 'PRB-09',
    title: 'Multi-Stage Dockerfile & Container Hardening',
    skillVector: 'Containers & CI/CD',
    careerTrack: 'DevOps Engineer',
    platform: 'Exercism / KodeKloud',
    difficulty: 'Intermediate',
    timeEstimate: '30 mins',
    benchmarkGapThreshold: 75,
    link: 'https://kodekloud.com/free-labs/',
    description: 'Optimize container image size and non-root execution using multi-stage Docker builds.',
    tags: ['Docker', 'Linux', 'CI/CD'],
  },
  {
    id: 'PRB-10',
    title: 'Pandas DataFrame Filtering & Aggregation',
    skillVector: 'Data Processing',
    careerTrack: 'AI/ML Engineer',
    platform: 'LeetCode Pandas',
    difficulty: 'Foundational',
    timeEstimate: '20 mins',
    benchmarkGapThreshold: 80,
    link: 'https://leetcode.com/studyplan/introduction-to-pandas/',
    description: 'Clean, group, and transform tabular datasets using vectorized Python/Pandas operations.',
    tags: ['Python', 'Pandas', 'Data Analysis'],
  },
  {
    id: 'PRB-11',
    title: 'Linux Shell & Privilege Escalation Basics',
    skillVector: 'Security & Networking',
    careerTrack: 'Cyber Security',
    platform: 'OverTheWire Bandit',
    difficulty: 'Foundational',
    timeEstimate: '25 mins',
    benchmarkGapThreshold: 80,
    link: 'https://overthewire.org/wargames/bandit/',
    description: 'Practice SSH, file permissions, and shell inspection challenges in a free interactive security wargame.',
    tags: ['Linux', 'Security', 'Bash'],
  },
];

const TRACKS = ['My Goal', 'All Recommended', 'Identified Gaps Only', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Engineer', 'AI/ML Engineer', 'DevOps Engineer', 'Cyber Security'];

function matchesCareerGoal(problem, goal) {
  if (!goal?.goalName && !goal?.goalSlug) return true;
  const g = `${goal.goalSlug || ''} ${goal.goalName || ''}`.toLowerCase();
  const track = `${problem.careerTrack} ${problem.skillVector} ${(problem.tags || []).join(' ')}`.toLowerCase();
  if (g.includes('frontend') || g.includes('react') || g.includes('vue') || g.includes('angular') || g.includes('ui') || g.includes('ux')) {
    return track.includes('frontend') || track.includes('full stack');
  }
  if (g.includes('backend') || g.includes('spring') || g.includes('node') || g.includes('django') || g.includes('api')) {
    return track.includes('backend') || track.includes('full stack') || track.includes('sql');
  }
  if (g.includes('full-stack') || g.includes('full stack')) {
    return track.includes('full stack') || track.includes('frontend') || track.includes('backend');
  }
  if (g.includes('devops') || g.includes('cloud') || g.includes('docker') || g.includes('kubernetes') || g.includes('aws')) {
    return track.includes('devops') || track.includes('backend');
  }
  if (g.includes('data') || g.includes('ai') || g.includes('ml') || g.includes('machine') || g.includes('bi-')) {
    return track.includes('ai/ml') || track.includes('data');
  }
  if (g.includes('cyber') || g.includes('security') || g.includes('network')) {
    return track.includes('security') || track.includes('devops');
  }
  return true;
}

const difficultyBadge = (val) => {
  const level = (val || '').toUpperCase();
  switch (level) {
    case 'FOUNDATIONAL':
    case 'EASY':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    case 'INTERMEDIATE':
    case 'MEDIUM':
      return 'bg-blue-50 text-[#0038FF] border-blue-200/80';
    case 'ADVANCED':
    case 'HARD':
      return 'bg-amber-50 text-amber-700 border-amber-200/80';
    default:
      return 'bg-neutral-100 text-neutral-600 border-neutral-200';
  }
};

export default function CodingAssessment() {
  const navigate = useNavigate();
  const assessment = useAssessment();
  const [goal, setGoal] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('All Recommended');
  const [completed, setCompleted] = useState({});

  useEffect(() => {
    let active = true;
    api.get('/api/roadmaps/goal')
      .then(({ data }) => {
        if (active && (data?.goalName || data?.goalSlug)) {
          setGoal(data);
          setSelectedFilter('My Goal');
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Candidate skill scores ONLY from a real completed assessment result.
  // No hardcoded fallback map: without evidence every problem is shown
  // unflagged as a practice resource, with an honest notice.
  const candidateScores = useMemo(() => {
    return assessment?.result?.technicalBySkill || null;
  }, [assessment]);

  const hasEvidence = candidateScores && Object.keys(candidateScores).length > 0;

  // Tag problems dynamically with their personalized remediation priority.
  // Without real per-vector scores nothing is flagged as a "gap".
  const enrichedProblems = useMemo(() => {
    return CURATED_PROBLEM_BANK.map((problem) => {
      const score = candidateScores?.[problem.skillVector] ?? null;
      const isGap = score != null && score < problem.benchmarkGapThreshold;
      const delta = score != null ? problem.benchmarkGapThreshold - score : 0;
      return {
        ...problem,
        candidateScore: score,
        isGap,
        gapDelta: delta > 0 ? delta : 0,
      };
    });
  }, [candidateScores]);

  const filteredProblems = useMemo(() => {
    if (selectedFilter === 'My Goal') {
      return enrichedProblems.filter((p) => matchesCareerGoal(p, goal));
    }
    if (selectedFilter === 'Identified Gaps Only') {
      return enrichedProblems.filter((p) => p.isGap);
    }
    if (selectedFilter === 'All Recommended') {
      return enrichedProblems;
    }
    return enrichedProblems.filter((p) => p.careerTrack === selectedFilter);
  }, [enrichedProblems, selectedFilter, goal]);

  const toggleCompleted = (id) => {
    setCompleted((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const highPriorityGapsCount = enrichedProblems.filter((p) => p.isGap).length;
  const visibleTotal = filteredProblems.length || 1;
  const visibleSolvedCount = filteredProblems.filter((p) => completed[p.id]).length;
  const masteryPercentage = Math.round((visibleSolvedCount / visibleTotal) * 100);

  return (
    <AppLayout>
      <div className="space-y-8 max-w-[1400px] mx-auto pb-16 antialiased selection:bg-[#0038FF] selection:text-white">
        
        {/* ── Top Header Ribbon ── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200/80 pb-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                Coding Practice
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-[#0038FF] text-[9px] font-bold font-mono uppercase">
              <FiZap size={14} className="text-[#0038FF]" />
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
              Personalized Coding Practice
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-2xl leading-relaxed">
              {hasEvidence
                ? 'Coding challenges selected to strengthen your lower-scoring assessment areas.'
                : goal?.goalName
                  ? `Curated free coding challenges tailored for your ${goal.goalName} goal.`
                  : 'Curated coding practice library with free external problem links.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('/assessments/categories')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700 py-2.5 px-4 font-mono text-xs font-semibold tracking-wide transition-all shadow-2xs"
            >
              <FiArrowLeft size={13} />
              <span>Assessment Hub</span>
            </button>
          </div>
        </div>

        {/* ── Goal Banner (Full-Width Top) ── */}
        {goal?.goalName ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0038FF]/20 bg-blue-50/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0038FF] text-white shrink-0">
                <FiTarget size={16} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">Goal-Aligned Coding Suggestions</p>
                <p className="text-sm font-bold text-neutral-900">
                  Prioritizing free coding challenges for <span className="text-[#0038FF]">{goal.goalName}</span>
                </p>
              </div>
            </div>
            <Link
              to="/roadmaps"
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0038FF] hover:bg-blue-50"
            >
              Change Goal
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-3.5">
            <p className="text-xs font-semibold text-neutral-600">
              Set a Career Goal in Career Roadmaps to automatically get field-specific coding practice suggestions.
            </p>
            <Link
              to="/roadmaps"
              className="rounded-lg bg-[#0038FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0029cc]"
            >
              Set Career Goal
            </Link>
          </div>
        )}

        {/* ── Diagnostic KPI Ribbon ── */}
        <div className="grid gap-4 sm:grid-cols-3">
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between text-neutral-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                Focus Areas
              </span>
              <div className="h-7 w-7 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600">
                <FiAlertTriangle size={14} />
              </div>
            </div>
            <div>
              <p className="text-3xl font-black text-neutral-950 font-mono tracking-tight">
                {highPriorityGapsCount} <span className="text-sm font-normal text-neutral-400 font-sans">Priority Areas</span>
              </p>
              <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                {hasEvidence
                  ? 'Based on your assessment scores'
                  : goal?.goalName && selectedFilter === 'My Goal'
                    ? `Filtered for ${goal.goalName}`
                    : 'Take an assessment to flag weak areas'}
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between text-neutral-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                Practice Completed
              </span>
              <div className="h-7 w-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <FiCheckCircle size={14} />
              </div>
            </div>
            <div>
              <p className="text-3xl font-black text-neutral-950 font-mono tracking-tight">
                {visibleSolvedCount} <span className="text-sm font-normal text-neutral-400 font-sans">/ {filteredProblems.length}</span>
              </p>
              <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                Practice checklist (this device)
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between text-neutral-400">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
                Checklist Progress
              </span>
              <div className="h-7 w-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0038FF]">
                <FiTarget size={14} />
              </div>
            </div>
            <div>
              <p className="text-3xl font-black text-[#0038FF] font-mono tracking-tight">
                {masteryPercentage}%
              </p>
              <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                Practice checklist progress
              </p>
            </div>
          </motion.div>

        </div>

        {/* ── Curated Filter Bar ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold text-neutral-400 uppercase mr-1 flex items-center gap-1">
              <FiFilter size={12} /> Target:
            </span>
            {TRACKS.map((track) => (
              <button
                key={track}
                onClick={() => setSelectedFilter(track)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-mono font-semibold transition-all ${
                  selectedFilter === track
                    ? 'bg-[#0038FF] text-white shadow-xs'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:border-neutral-300'
                }`}
              >
                {track === 'Identified Gaps Only' ? `⚡ ${track}` : track}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-mono text-neutral-400">
            Showing {filteredProblems.length} curated problems
          </span>
        </div>

        {/* ── Dynamic Problems Grid ── */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProblems.map((prob) => {
            const isDone = !!completed[prob.id];
            return (
              <motion.article
                key={prob.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl border bg-white p-6 shadow-xs flex flex-col justify-between space-y-5 transition-all group ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : prob.isGap
                    ? 'border-neutral-200 hover:border-[#0038FF]/60 hover:shadow-md hover:shadow-blue-500/5'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Header Tag: Platform & Difficulty & Gap Indicator */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-neutral-600">
                        {prob.platform}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider ${difficultyBadge(
                          prob.difficulty
                        )}`}
                      >
                        {prob.difficulty}
                      </span>
                    </div>

                    {prob.isGap && !isDone && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[9px] font-mono font-bold uppercase text-amber-800">
                        <FiAlertTriangle size={9} /> -{prob.gapDelta}% Gap
                      </span>
                    )}
                  </div>

                  {/* Title & Vector Info */}
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#0038FF]">
                      <span>Target Vector: {prob.skillVector}</span>
                    </div>
                    <h3 className="text-base font-bold text-neutral-950 mt-1 leading-snug group-hover:text-[#0038FF] transition-colors">
                      {prob.title}
                    </h3>
                  </div>

                  {/* Problem Description */}
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    {prob.description}
                  </p>

                  {/* Competency Tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {prob.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-mono text-neutral-600"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
                  <button
                    onClick={() => toggleCompleted(prob.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    <FiCheckCircle
                      size={12}
                      className={isDone ? 'text-emerald-600' : 'text-neutral-400'}
                    />
                    <span>{isDone ? 'Resolved' : 'Mark Done'}</span>
                  </button>

                  <a
                    href={prob.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] hover:bg-blue-700 text-white px-3.5 py-1.5 text-xs font-mono font-semibold shadow-xs transition-all group/link"
                  >
                    <span>Solve on {prob.platform.split(' ')[0]}</span>
                    <FiExternalLink
                      size={12}
                      className="transition-transform group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                    />
                  </a>
                </div>
              </motion.article>
            );
          })}
        </div>

      </div>
    </AppLayout>
  );
}