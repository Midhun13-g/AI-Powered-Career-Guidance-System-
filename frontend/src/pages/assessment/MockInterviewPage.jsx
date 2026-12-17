import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAward, FiCheckCircle, FiClock, FiCompass, FiMic, FiMicOff,
  FiPlay, FiRefreshCw, FiSend, FiTarget, FiTrendingUp, FiZap,
} from 'react-icons/fi';
import AppLayout from '../../components/layout/AppLayout';
import api from '../../services/api';

const STORAGE_KEY = 'careerai_mock_interviews_v1';

const QUESTION_BANK = {
  backend: [
    {
      type: 'Technical',
      prompt: 'How would you design a rate-limited REST API endpoint that handles 5,000 requests per second without overwhelming PostgreSQL?',
      keywords: ['redis', 'token bucket', 'sliding window', 'cache', 'index', 'connection pool', 'queue', '429', 'horizontal'],
      idealPoints: 'Mention Redis-backed rate limiting (token bucket/sliding window), HTTP 429 responses, connection pooling, and caching hot reads.',
    },
    {
      type: 'Technical',
      prompt: 'Explain how you diagnose and fix an N+1 query problem in an ORM like Hibernate/JPA.',
      keywords: ['join fetch', 'entitygraph', 'batch', 'lazy', 'eager', 'sql', 'query', 'explain', 'index'],
      idealPoints: 'Explain lazy loading triggering per-row queries, and solving it via JOIN FETCH, @EntityGraph, batch fetching, or DTO projections.',
    },
    {
      type: 'Technical',
      prompt: 'How do you securely store passwords and manage JWT authentication with refresh tokens?',
      keywords: ['bcrypt', 'argon2', 'hash', 'salt', 'jwt', 'expiry', 'refresh', 'httponly', 'revoke', 'stateless'],
      idealPoints: 'Cover salted hashing (BCrypt/Argon2), short-lived access tokens, HttpOnly refresh cookies, and token rotation/revocation.',
    },
    {
      type: 'Behavioral',
      prompt: 'Tell me about a difficult production or project bug you debugged. How did you isolate the root cause and prevent it from happening again?',
      keywords: ['log', 'reproduce', 'root cause', 'test', 'monitor', 'metric', 'fix', 'prevent', 'postmortem'],
      idealPoints: 'Use STAR structure: Situation, Task, Action (logs, reproduction, isolation), and Result (fix + automated regression test).',
    },
    {
      type: 'System Design',
      prompt: 'When would you choose an asynchronous message queue (Kafka/RabbitMQ) over synchronous HTTP calls between services?',
      keywords: ['decouple', 'retry', 'dead letter', 'throughput', 'latency', 'eventual', 'backpressure', 'async'],
      idealPoints: 'Discuss decoupling, spike buffering/backpressure, retries with dead-letter queues, and eventual consistency trade-offs.',
    },
  ],
  frontend: [
    {
      type: 'Technical',
      prompt: 'How do you diagnose and fix unnecessary re-renders in a complex React dashboard?',
      keywords: ['memo', 'usememo', 'usecallback', 'state', 'profiler', 'key', 'virtual', 'context', 'split'],
      idealPoints: 'Mention React DevTools Profiler, colocalizing state, React.memo/useMemo/useCallback, and splitting context providers.',
    },
    {
      type: 'Technical',
      prompt: 'Explain how you make an interactive web form or modal accessible (a11y) for keyboard and screen-reader users.',
      keywords: ['aria', 'focus', 'tab', 'escape', 'semantic', 'label', 'contrast', 'role', 'keyboard'],
      idealPoints: 'Cover semantic HTML, focus trapping in modals, Escape key handling, ARIA labels/roles, and color contrast.',
    },
    {
      type: 'Technical',
      prompt: 'How would you optimize Core Web Vitals (LCP, INP, CLS) on a media-heavy React application?',
      keywords: ['lazy', 'code split', 'bundle', 'image', 'webp', 'skeleton', 'dimension', 'cache', 'preload'],
      idealPoints: 'Discuss route code-splitting, reserved image/skeleton dimensions (CLS=0), WebP/AVIF, and preloading critical assets.',
    },
    {
      type: 'Behavioral',
      prompt: 'Describe a time you had to push back on a UI/UX design or product requirement due to technical or usability constraints.',
      keywords: ['user', 'tradeoff', 'prototype', 'data', 'collaborate', 'compromise', 'deliver', 'result'],
      idealPoints: 'Show collaborative communication using user impact, trade-offs, and a concrete compromise that shipped on time.',
    },
    {
      type: 'System Design',
      prompt: 'How do you structure API caching, optimistic updates, and error recovery in a frontend app?',
      keywords: ['cache', 'stale', 'optimistic', 'rollback', 'retry', 'loading', 'error boundary', 'toast'],
      idealPoints: 'Cover stale-while-revalidate caching, optimistic UI with rollback on error, and graceful error boundaries.',
    },
  ],
  ai: [
    {
      type: 'Technical',
      prompt: 'How do you evaluate a RAG (Retrieval-Augmented Generation) pipeline and reduce hallucinations?',
      keywords: ['chunk', 'embedding', 'rerank', 'grounding', 'citation', 'precision', 'recall', 'eval', 'prompt'],
      idealPoints: 'Discuss chunking strategy, hybrid search + reranking, grounding prompts with citations, and automated evals.',
    },
    {
      type: 'Technical',
      prompt: 'Explain the trade-offs between precision, recall, and F1 score when building a resume-to-job matching classifier.',
      keywords: ['precision', 'recall', 'f1', 'false positive', 'false negative', 'threshold', 'imbalance'],
      idealPoints: 'Explain false positives vs false negatives, class imbalance, and tuning decision thresholds based on product goals.',
    },
    {
      type: 'Technical',
      prompt: 'How do you deploy a Python ML/NLP inference service to handle concurrent requests with low latency?',
      keywords: ['batch', 'async', 'worker', 'gunicorn', 'uvicorn', 'quantize', 'cache', 'timeout', 'gpu'],
      idealPoints: 'Mention model caching at startup, async I/O, worker processes, quantization/ONNX, and request batching.',
    },
    {
      type: 'Behavioral',
      prompt: 'Tell me about a time your model performed well offline but struggled in production. How did you handle it?',
      keywords: ['drift', 'data', 'distribution', 'monitor', 'feedback', 'retrain', 'baseline', 'metric'],
      idealPoints: 'Highlight data drift detection, logging real inputs, establishing a simple baseline, and iterative retraining.',
    },
    {
      type: 'System Design',
      prompt: 'How would you design a skill-extraction pipeline that stays accurate as new frameworks appear?',
      keywords: ['taxonomy', 'ner', 'synonym', 'normalize', 'feedback', 'version', 'fallback'],
      idealPoints: 'Cover canonical skill taxonomy, alias normalization, human-in-the-loop updates, and confidence thresholds.',
    },
  ],
  general: [
    {
      type: 'Technical',
      prompt: 'Walk through how a web request travels from a user clicking a button to the database and back.',
      keywords: ['dns', 'tls', 'http', 'api', 'auth', 'controller', 'service', 'sql', 'json'],
      idealPoints: 'Cover DNS/HTTPS, reverse proxy/CORS, auth/JWT validation, controller-service-repository layers, and SQL execution.',
    },
    {
      type: 'Technical',
      prompt: 'What makes a REST API clean, maintainable, and backwards-compatible?',
      keywords: ['version', 'status code', 'idempotent', 'pagination', 'validation', 'dto', 'error'],
      idealPoints: 'Mention proper HTTP status codes, pagination, DTO validation, consistent error envelopes, and versioning.',
    },
    {
      type: 'Behavioral',
      prompt: 'Tell me about a project you are most proud of. What was your exact contribution and what would you improve today?',
      keywords: ['built', 'architecture', 'challenge', 'metric', 'improve', 'test', 'scale', 'learned'],
      idealPoints: 'Be specific about personal ownership, technical challenges overcome, measurable outcome, and honest reflection.',
    },
    {
      type: 'Behavioral',
      prompt: 'How do you prioritize tasks when multiple deadlines or bugs hit at the same time?',
      keywords: ['impact', 'urgency', 'communicate', 'triage', 'scope', 'deadline', 'blocker'],
      idealPoints: 'Explain impact-vs-urgency triage, proactive stakeholder communication, and breaking work into shippable milestones.',
    },
    {
      type: 'Problem Solving',
      prompt: 'A critical feature suddenly slows down by 10x after a release. Walk through your first 15 minutes of debugging.',
      keywords: ['metric', 'log', 'rollback', 'query', 'explain', 'cpu', 'memory', 'diff', 'profile'],
      idealPoints: 'Check recent deploy diff, logs/error rates, DB slow-query/EXPLAIN plans, and consider fast rollback to restore SLA.',
    },
  ],
};

function selectBank(roleName = '') {
  const r = roleName.toLowerCase();
  if (r.includes('frontend') || r.includes('react') || r.includes('ui') || r.includes('ux')) return QUESTION_BANK.frontend;
  if (r.includes('ai') || r.includes('ml') || r.includes('data')) return QUESTION_BANK.ai;
  if (r.includes('backend') || r.includes('full') || r.includes('java') || r.includes('spring') || r.includes('devops')) return QUESTION_BANK.backend;
  return QUESTION_BANK.general;
}

function evaluateAnswer(question, answerText) {
  const text = (answerText || '').trim();
  const words = text ? text.split(/\s+/).length : 0;
  const lower = text.toLowerCase();

  const hits = question.keywords.filter((kw) => lower.includes(kw));
  const keywordScore = Math.min(100, Math.round((hits.length / Math.max(3, Math.ceil(question.keywords.length * 0.45))) * 100));

  const hasStructure = /(first|second|because|therefore|result|for example|in my|when i|situation|action)/i.test(text);
  const lengthScore = words >= 45 ? 95 : words >= 25 ? 78 : words >= 12 ? 55 : words > 0 ? 30 : 0;
  const clarityScore = Math.min(100, Math.round(lengthScore * (hasStructure ? 1.05 : 0.85)));

  const technicalScore = Math.min(100, Math.round(keywordScore * 0.7 + lengthScore * 0.3));
  const problemSolvingScore = Math.min(100, Math.round((keywordScore * 0.5 + clarityScore * 0.5)));
  const overall = Math.round(technicalScore * 0.4 + clarityScore * 0.3 + problemSolvingScore * 0.3);

  const missed = question.keywords.filter((kw) => !lower.includes(kw)).slice(0, 4);

  return {
    overall,
    technicalScore,
    clarityScore,
    problemSolvingScore,
    hits,
    missed,
    words,
  };
}

function readinessLabel(score) {
  if (score >= 78) return { label: 'Interview Ready', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' };
  if (score >= 55) return { label: 'Getting Close', color: 'text-[#0038FF]', bg: 'bg-blue-50 border-blue-200' };
  return { label: 'Needs More Practice', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' };
}

export default function MockInterviewPage() {
  const [roleName, setRoleName] = useState('Backend Developer');
  const [mode, setMode] = useState('Full Simulation');
  const [stage, setStage] = useState('setup'); // setup | active | report
  const [currentIdx, setCurrentIdx] = useState(0);
  const [draft, setDraft] = useState('');
  const [responses, setResponses] = useState([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [listening, setListening] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const recognitionRef = useRef(null);

  useEffect(() => {
    api.get('/api/roadmaps/goal')
      .then(({ data }) => {
        if (data?.goalName) setRoleName(data.goalName);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (stage !== 'active') return undefined;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [stage]);

  const questions = useMemo(() => {
    const bank = selectBank(roleName);
    if (mode === 'Technical Deep-Dive') return bank.filter((q) => q.type !== 'Behavioral');
    if (mode === 'Behavioral & STAR') return [...bank.filter((q) => q.type === 'Behavioral'), ...QUESTION_BANK.general.filter((q) => q.type === 'Behavioral')].slice(0, 3);
    return bank;
  }, [roleName, mode]);

  const startInterview = () => {
    setResponses([]);
    setCurrentIdx(0);
    setDraft('');
    setElapsedSec(0);
    setStage('active');
  };

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ');
      setDraft((prev) => `${prev ? prev + ' ' : ''}${transcript}`.trim());
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const submitAnswer = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
    const q = questions[currentIdx];
    const evalResult = evaluateAnswer(q, draft);
    const nextResponses = [...responses, { question: q, answer: draft, eval: evalResult }];
    setResponses(nextResponses);
    setDraft('');

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      const avgOverall = Math.round(nextResponses.reduce((a, r) => a + r.eval.overall, 0) / nextResponses.length);
      const entry = {
        id: Date.now(),
        roleName,
        mode,
        readiness: avgOverall,
        date: new Date().toISOString(),
        questionsCount: nextResponses.length,
      };
      const updatedHistory = [entry, ...history].slice(0, 10);
      setHistory(updatedHistory);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
      } catch { /* ignore */ }
      setStage('report');
    }
  };

  const summary = useMemo(() => {
    if (responses.length === 0) return null;
    const avg = (fn) => Math.round(responses.reduce((a, r) => a + fn(r.eval), 0) / responses.length);
    const readiness = avg((e) => e.overall);
    const technical = avg((e) => e.technicalScore);
    const clarity = avg((e) => e.clarityScore);
    const problemSolving = avg((e) => e.problemSolvingScore);
    const status = readinessLabel(readiness);
    return { readiness, technical, clarity, problemSolving, status };
  }, [responses]);

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');
  const speechSupported = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  return (
    <AppLayout>
      <div className="space-y-6 max-w-[1200px] mx-auto pb-14 antialiased">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0038FF]">
              Interview Readiness Simulator
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">
              AI Mock Interview &amp; Readiness Check
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-neutral-500">
              Practice role-specific technical and behavioral rounds to measure how ready you are for the actual interview.
            </p>
          </div>
          {history.length > 0 && (
            <div className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Latest Readiness</p>
              <p className="text-lg font-black text-[#0038FF]">{history[0].readiness}%</p>
            </div>
          )}
        </div>

        {/* STAGE 1: SETUP */}
        {stage === 'setup' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-base font-black text-neutral-950 flex items-center gap-2">
                <FiTarget className="text-[#0038FF]" /> Configure Your Mock Round
              </h2>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Target Role (synced with your Active Goal)
                </label>
                <select
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-neutral-900 outline-none focus:border-[#0038FF]"
                >
                  {[
                    roleName,
                    'Backend Developer',
                    'Frontend Developer',
                    'Full Stack Developer',
                    'AI Engineer',
                    'Data Analyst',
                    'DevOps Engineer',
                    'Software Engineer',
                  ]
                    .filter((v, i, arr) => v && arr.indexOf(v) === i)
                    .map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Interview Format
                </label>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {['Full Simulation', 'Technical Deep-Dive', 'Behavioral & STAR'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`rounded-xl border p-3 text-left text-xs font-bold transition ${
                        mode === m
                          ? 'border-[#0038FF] bg-blue-50 text-[#0038FF]'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:border-blue-200'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                <span className="text-xs text-neutral-500">
                  {questions.length} questions · Instant readiness breakdown
                </span>
                <button
                  type="button"
                  onClick={startInterview}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0038FF] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                >
                  <FiPlay size={14} /> Start Mock Interview
                </button>
              </div>
            </div>

            {/* Past Mock Interviews */}
            <div className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-black text-neutral-950 flex items-center gap-2">
                <FiTrendingUp className="text-[#0038FF]" /> Past Readiness Scores
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Complete your first mock interview to unlock your Interview Readiness score and track improvement over time.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {history.slice(0, 5).map((item) => {
                    const badge = readinessLabel(item.readiness);
                    return (
                      <div key={item.id} className="flex items-center justify-between rounded-xl border border-neutral-100 bg-neutral-50/70 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-neutral-900">{item.roleName}</p>
                          <p className="text-[10px] text-neutral-500">{item.mode} · {new Date(item.date).toLocaleDateString()}</p>
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${badge.bg} ${badge.color}`}>
                          {item.readiness}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: ACTIVE INTERVIEW ROOM */}
        {stage === 'active' && questions[currentIdx] && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-[11px] font-bold text-[#0038FF]">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-bold text-neutral-600">
                  {questions[currentIdx].type}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-neutral-500">
                <FiClock size={13} /> {mins}:{secs}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Interviewer Prompt ({roleName})
              </p>
              <h2 className="text-lg sm:text-xl font-black text-neutral-950 leading-snug">
                {questions[currentIdx].prompt}
              </h2>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-600">Your Answer</label>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      listening
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-[#0038FF] hover:text-[#0038FF]'
                    }`}
                  >
                    {listening ? <><FiMicOff size={12} /> Stop Dictation</> : <><FiMic size={12} /> Answer by Voice</>}
                  </button>
                )}
              </div>
              <textarea
                rows={6}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Structure your answer clearly (mention architecture, trade-offs, tools, and measurable outcomes)..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 text-sm text-neutral-900 outline-none focus:border-[#0038FF] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="text-xs font-bold text-neutral-500 hover:text-neutral-800"
              >
                End Session
              </button>
              <button
                type="button"
                disabled={!draft.trim()}
                onClick={submitAnswer}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0038FF] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <FiSend size={13} />
                {currentIdx + 1 < questions.length ? 'Submit & Next Question' : 'Finish & View Readiness Score'}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: READINESS REPORT */}
        {stage === 'report' && summary && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="md:col-span-2 rounded-2xl border border-[#0038FF]/25 bg-gradient-to-br from-blue-50/80 to-white p-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">
                    Actual Interview Readiness
                  </p>
                  <h2 className="mt-1 text-4xl font-black text-neutral-950">{summary.readiness}%</h2>
                  <span className={`mt-2 inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${summary.status.bg} ${summary.status.color}`}>
                    {summary.status.label} for {roleName}
                  </span>
                </div>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0038FF] text-white shadow-md">
                  <FiAward size={28} />
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-col justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Technical Depth</p>
                <p className="text-3xl font-black text-neutral-950">{summary.technical}%</p>
                <p className="text-[11px] text-neutral-500">Concept &amp; keyword accuracy</p>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-col justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Clarity &amp; Structure</p>
                <p className="text-3xl font-black text-neutral-950">{summary.clarity}%</p>
                <p className="text-[11px] text-neutral-500">STAR flow &amp; explanation</p>
              </div>
            </div>

            {/* Question-by-Question Review */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                <h3 className="text-base font-black text-neutral-950 flex items-center gap-2">
                  <FiCompass className="text-[#0038FF]" /> Question-by-Question Feedback
                </h3>
                <button
                  type="button"
                  onClick={() => setStage('setup')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-700 hover:border-[#0038FF] hover:text-[#0038FF]"
                >
                  <FiRefreshCw size={12} /> Practice Another Round
                </button>
              </div>

              <div className="space-y-4">
                {responses.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-black text-neutral-900">
                        {idx + 1}. {item.question.prompt}
                      </p>
                      <span className="shrink-0 rounded-full bg-blue-50 border border-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0038FF]">
                        {item.eval.overall}%
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 bg-white rounded-lg border border-neutral-100 p-3">
                      <strong className="text-neutral-800">Expected talking points:</strong> {item.question.idealPoints}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      {item.eval.hits.map((h) => (
                        <span key={h} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-700">
                          <FiCheckCircle size={10} /> {h}
                        </span>
                      ))}
                      {item.eval.missed.map((m) => (
                        <span key={m} className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-amber-800">
                          + Mention {m}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-4">
                <Link
                  to="/assessments/coding"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0038FF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <FiZap size={13} /> Practice Coding for Weak Areas
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:border-[#0038FF] hover:text-[#0038FF]"
                >
                  Review Recommended Courses
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
