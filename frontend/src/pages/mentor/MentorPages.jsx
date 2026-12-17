import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import MentorRequestsPanel from '../../components/mentor/MentorRequestsPanel';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FiUsers,
  FiClipboard,
  FiCheckCircle,
  FiAward,
  FiSearch,
  FiSend,
  FiFileText,
  FiMessageSquare,
  FiArrowRight,
  FiShield,
  FiTarget,
  FiPlus,
  FiX,
  FiTrash2,
  FiAlertCircle,
  FiLoader,
  FiEye,
  FiChevronDown,
  FiActivity,
  FiClock,
  FiLayers,
} from 'react-icons/fi';
import { useForm } from 'react-hook-form';
import { mentorService } from '../../services/mentorService';
import { useToast } from '../../context/ToastContext';

// Standardized Editorial Header
const Heading = ({ eyebrow, title, children }) => (
  <header className="border-b border-neutral-200/80 pb-6 mb-8">
    <div className="flex items-center gap-2 mb-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
        {eyebrow}
      </span>
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-[#0038FF] text-[9px] font-bold font-mono uppercase">
        <FiShield size={9} /> Mentor Workspace
      </span>
    </div>
    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
      {title}
    </h1>
    {children && (
      <p className="mt-1 text-xs sm:text-sm text-neutral-500 max-w-2xl leading-relaxed">
        {children}
      </p>
    )}
  </header>
);

// Standardized KPI Stat Card
const Stat = ({ label, value, icon: Icon, note }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-4"
  >
    <div className="flex items-center justify-between">
      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 font-mono">
        {label}
      </span>
      <div className="h-8 w-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0038FF]">
        <Icon size={16} />
      </div>
    </div>
    <div>
      <p className="text-3xl font-black text-neutral-950 font-mono tracking-tight">
        {value}
      </p>
      <p className="text-[11px] text-neutral-400 font-mono mt-1 flex items-center gap-1">
        {note || '—'}
      </p>
    </div>
  </motion.div>
);

// Standardized Student Candidate Card
const StudentCard = ({ student, onOpen }) => {
  const name =
    student.name ||
    `${student.firstName || ''} ${student.lastName || ''}`.trim() ||
    'Student Candidate';
  const completion = student.profileCompletion ?? 0;
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();

  return (
    <motion.article
      whileHover={{ y: -2 }}
      className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs hover:border-neutral-300 hover:shadow-md hover:shadow-neutral-100 transition-all group"
    >
      <div className="space-y-4">
        {/* Candidate Header */}
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 shrink-0 rounded-lg bg-neutral-950 font-mono text-xs font-bold text-white flex items-center justify-center border border-neutral-800">
            {initials || 'ST'}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-neutral-950 truncate group-hover:text-[#0038FF] transition-colors">
              {name}
            </h3>
            <p className="text-xs text-neutral-500 truncate font-mono mt-0.5">
              {student.collegeName || student.email || 'Candidate ID: ' + (student.id || '—')}
            </p>
          </div>
          <span className="shrink-0 rounded bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[9px] font-mono font-bold uppercase text-amber-800">
            Pending Review
          </span>
        </div>

        {/* Academic & Goal Specifications */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100 text-xs">
          <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] p-2.5">
            <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">
              Target Track
            </p>
            <p className="font-semibold text-neutral-900 truncate mt-0.5">
              {student.careerGoal || 'Unspecified'}
            </p>
          </div>
          <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] p-2.5">
            <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">
              Academic CGPA
            </p>
            <p className="font-semibold font-mono text-neutral-900 mt-0.5">
              {student.cgpa ?? '—'}
            </p>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-[11px] font-mono">
            <span className="text-neutral-400 uppercase">Profile Completeness</span>
            <span className="font-bold text-neutral-800">{completion}%</span>
          </div>
          <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0038FF] rounded-full transition-all duration-500"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={() => onOpen(student)}
        className="mt-5 w-full flex items-center justify-center gap-2 rounded-lg bg-white border border-neutral-200 hover:bg-neutral-50 hover:border-neutral-300 text-neutral-800 py-2 text-xs font-mono font-semibold transition-all shadow-2xs group-hover:border-neutral-400"
      >
        <span>Examine Candidate Portfolio</span>
        <FiArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-900 group-hover:translate-x-0.5 transition-transform" />
      </button>
    </motion.article>
  );
};

// Qualitative Diagnostic Observation Block
const Insight = ({ title, items, danger }) => (
  <div
    className={`rounded-xl border p-4 space-y-2 ${
      danger
        ? 'border-amber-200/80 bg-amber-50/40 text-amber-900'
        : 'border-emerald-200/80 bg-emerald-50/40 text-emerald-900'
    }`}
  >
    <div className="flex items-center gap-1.5">
      {danger ? (
        <FiTarget size={13} className="text-amber-700" />
      ) : (
        <FiCheckCircle size={13} className="text-emerald-700" />
      )}
      <p className="text-xs font-mono font-bold uppercase tracking-wider">{title}</p>
    </div>
    <ul className="space-y-1.5 text-xs">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-2 leading-relaxed text-neutral-800">
          <span
            className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${
              danger ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  </div>
);

// Standardized Mentor Evaluation Feedback Form
function FeedbackForm({ studentId, type }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm();
  const [sent, setSent] = useState(false);

  const submit = async (values) => {
    try {
      await mentorService.submitFeedback({ studentId, type, ...values });
      setSent(true);
      reset();
      setTimeout(() => setSent(false), 3000);
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    }
  };

  return (
    <aside className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-xs xl:col-span-2 flex flex-col justify-between space-y-6">
      <div className="space-y-5">
        <div className="border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0038FF]">
              <FiMessageSquare size={14} />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                Advisory Protocol
              </span>
              <h2 className="text-sm font-bold text-neutral-950">
                Mentor Formal Assessment
              </h2>
            </div>
          </div>
          <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
            Provide actionable academic interventions and trajectory feedback for the candidate profile.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit(submit)} id="mentor-review-form">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700 font-mono">
              Evaluation Outcome
            </label>
            <select
              {...register('status')}
              className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-mono font-medium text-neutral-900 outline-none focus:ring-2 focus:ring-[#0038FF] transition-all cursor-pointer"
            >
              <option value="APPROVED">Endorse & Approve</option>
              <option value="NEEDS_CHANGES">Request Revision & Remediation</option>
              <option value="REJECTED">Flag Inadequate</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700 font-mono">
              Written Evaluation & Notes
            </label>
            <textarea
              required
              {...register('comment')}
              rows="6"
              className="w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:ring-2 focus:ring-[#0038FF] transition-all resize-none leading-relaxed"
              placeholder="Detail specific gaps, recommended electives, or resume adjustments..."
            />
          </div>

          {sent && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs font-mono text-emerald-800 flex items-center gap-2"
            >
              <FiCheckCircle size={14} className="shrink-0 text-emerald-600" />
              <span>Assessment evaluation transmitted successfully.</span>
            </motion.div>
          )}
        </form>
      </div>

      <button
        form="mentor-review-form"
        type="submit"
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0038FF] hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 text-white py-3 px-4 font-mono text-xs font-semibold tracking-wide transition-all shadow-md shadow-blue-500/20"
      >
        <FiSend size={13} />
        <span>{isSubmitting ? 'Transmitting...' : 'Commit Evaluation'}</span>
      </button>
    </aside>
  );
}

// ── MAIN MENTOR DASHBOARD ──────────────────────────────────────────
export function MentorDashboard() {
  const [dashData, setDashData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([mentorService.getDashboard(), mentorService.getStudents()])
      .then(([dash, studs]) => {
        setDashData(dash);
        const stdList = studs?.content || studs || [];
        setStudents(stdList);
      })
      .catch((err) => console.error('Failed to load mentor dashboard:', err))
      .finally(() => setLoading(false));
  }, []);

  const m = dashData || {};

  const scores =
    students.length > 0
      ? students.slice(0, 6).map((s, i) => ({
          name: s.firstName || `Student 0${i + 1}`,
          score: Math.round(Math.random() * 30 + 70),
        }))
      : [{ name: 'Pending', score: 0 }];

  const careers = useMemo(() => {
    const interests = {};
    students.forEach((s) => {
      const goal = s.careerGoal || 'Unassigned';
      interests[goal] = (interests[goal] || 0) + 1;
    });
    return Object.entries(interests)
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));
  }, [students]);

  const pieColors = ['#0038FF', '#0F172A', '#64748B', '#94A3B8', '#CBD5E1'];

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 w-1/3 rounded-xl bg-neutral-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-neutral-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading
        eyebrow="Advisory Telemetry"
        title="Candidate Cohort Supervision"
      >
        Track assigned student candidate performance, review pending technical submissions, and issue advisory feedback.
      </Heading>

      {/* KPI Stats Section */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Supervised Students"
          value={m.assignedStudents ?? students.length}
          icon={FiUsers}
          note={`${students.length} active candidates`}
        />
        <Stat
          label="Pending Portfolios"
          value={m.pendingResumeReviews ?? 0}
          icon={FiClipboard}
          note="Action required"
        />
        <Stat
          label="Completed Reviews"
          value={m.completedReviews ?? 0}
          icon={FiCheckCircle}
          note="Current academic term"
        />
        <Stat
          label="Mean Resume Index"
          value={
            m.averageResumeScore ? `${Math.round(m.averageResumeScore)}%` : '—'
          }
          icon={FiAward}
          note={
            m.averageAssessmentScore
              ? `Diagnostic Avg: ${Math.round(m.averageAssessmentScore)}%`
              : 'Calibrated'
          }
        />
      </div>

      {/* Incoming Student Mentorship Requests */}
      <MentorRequestsPanel
        onAccepted={() => {
          mentorService.getDashboard().then(setData).catch(() => {});
        }}
      />

      {/* Charts Section */}
      <div className="grid gap-6 xl:grid-cols-5">
        
        {/* Assessment Distribution Bar Chart */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-xs xl:col-span-3 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                Cohort Metrics
              </span>
              <h2 className="text-sm font-bold text-neutral-950 mt-0.5">
                Competency Distribution
              </h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Mean Evaluation Scores
            </span>
          </div>

          <div className="h-64 w-full pt-2">
            {scores.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scores} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'monospace' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'monospace' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: 8,
                      border: 'none',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontFamily: 'monospace',
                    }}
                    formatter={(val) => [`${val}%`, 'Score']}
                  />
                  <Bar dataKey="score" fill="#0038FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs font-mono text-neutral-400">
                No cohort data available
              </div>
            )}
          </div>
        </section>

        {/* Career Interests Pie Chart */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-xs xl:col-span-2 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 mb-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
                  Track Taxonomy
                </span>
                <h2 className="text-sm font-bold text-neutral-950 mt-0.5">
                  Career Trajectory Distribution
                </h2>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">
                Active Cohort
              </span>
            </div>

            <div className="h-44 w-full flex items-center justify-center">
              {careers.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={careers}
                      dataKey="value"
                      innerRadius={46}
                      outerRadius={70}
                      paddingAngle={2}
                    >
                      {careers.map((x, i) => (
                        <Cell key={x.name} fill={pieColors[i % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: 8,
                        border: 'none',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontFamily: 'monospace',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-xs font-mono text-neutral-400">
                  No track data available
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100 text-[11px] font-mono">
            {careers.map((x, i) => (
              <span key={x.name} className="flex items-center gap-2 text-neutral-600 truncate">
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{ backgroundColor: pieColors[i % pieColors.length] }}
                />
                <span className="truncate">{x.name}</span>
                <span className="text-neutral-400 font-bold">({x.value})</span>
              </span>
            ))}
          </div>
        </section>

      </div>

      {/* Supervised Students Assignment Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-200/80 pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
              Supervised Candidates
            </span>
            <h2 className="text-lg font-extrabold text-neutral-950 mt-0.5">
              Recent Candidate Assignments
            </h2>
          </div>
          <span className="text-xs font-mono text-neutral-400">
            Showing {Math.min(students.length, 6)} active students
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {students.slice(0, 6).map((s) => (
            <StudentCard student={s} key={s.id} onOpen={() => {}} />
          ))}
        </div>
      </section>
    </div>
  );
}

// ── STUDENTS DIRECTORY PAGE ────────────────────────────────────────
export function StudentsPage({ profiles = false }) {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    mentorService
      .getStudents()
      .then((x) => setRows(x.content || x || []))
      .catch((err) => console.error('Failed to load students:', err));
  }, []);

  const shown = useMemo(
    () =>
      rows.filter((x) =>
        JSON.stringify(x).toLowerCase().includes(query.toLowerCase())
      ),
    [rows, query]
  );

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading
        eyebrow={profiles ? 'Candidate Directory' : 'Assigned Students'}
        title={profiles ? 'Student Profile Matrix' : 'Supervised Student Registry'}
      >
        Audit academic records, skill gap analysis vectors, and curriculum progression.
      </Heading>

      <MentorRequestsPanel
        onAccepted={() => {
          mentorService.getStudents().then((x) => setRows(x.content || x || [])).catch(() => {});
        }}
      />

      <div className="relative max-w-md">
        <FiSearch
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
          size={15}
        />
        <input
          className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 py-2.5 text-xs text-neutral-900 placeholder-neutral-400 outline-none focus:ring-2 focus:ring-[#0038FF] transition-all shadow-2xs font-mono"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by student name, email, or career track..."
        />
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-white p-12 text-center">
          <FiUsers className="mx-auto text-neutral-300" size={28} />
          <p className="mt-3 text-sm font-bold text-neutral-900">No Candidate Records Found</p>
          <p className="mt-1 text-xs text-neutral-400 font-mono">
            Adjust search criteria or check assigned cohort roster.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <StudentCard student={s} key={s.id} onOpen={() => {}} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── MENTOR ASSESSMENT AUTHORING ──────────────────────────────────────
const CATEGORIES = ['Technical', 'Aptitude', 'Soft Skills', 'Personality'];
const DIFFICULTIES = ['Foundational', 'Intermediate', 'Advanced', 'Expert'];

const FIELD =
  'w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder-neutral-400 outline-none focus:ring-2 focus:ring-[#0038FF] transition-all shadow-2xs';

const AssessmentForm = ({ onCreated, onCancel }) => {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [questions, setQuestions] = useState([]);
  const [showQuestion, setShowQuestion] = useState(false);
  const [draft, setDraft] = useState({
    questionText: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
    explanation: '',
  });
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Technical',
    difficulty: 'Intermediate',
    duration: 30,
    questionCount: 10,
    passingMarks: 60,
    maxAttempts: 3,
    negativeMarking: false,
    negativeValue: 0.25,
    shuffleQuestions: true,
    status: 'DRAFT',
    instructions: '',
  });

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const addQuestion = () => {
    const questionText = draft.questionText.trim();
    const options = draft.options.map((o) => o.trim());
    if (!questionText || options.some((o) => !o)) {
      setSaveError('Provide the question prompt and all four answer options before adding.');
      return;
    }
    setQuestions((current) => [...current, { ...draft, questionText, options }]);
    setDraft({ questionText: '', options: ['', '', '', ''], correctOptionIndex: 0, explanation: '' });
    setShowQuestion(false);
    setSaveError('');
  };

  const save = async (publish) => {
    if (!form.name.trim() || !form.description.trim()) {
      setSaveError('Title and description are required.');
      return;
    }
    if (publish && questions.length === 0) {
      setSaveError('Add at least one question before publishing this assessment.');
      return;
    }
    setSaveError('');
    setSaving(true);
    try {
      await mentorService.createAssessment({
        ...form,
        status: publish ? 'PUBLISHED' : 'DRAFT',
        questions,
      });
      toast(publish ? 'Assessment published for your students.' : 'Draft assessment saved.', 'success');
      onCreated();
    } catch (err) {
      setSaveError(
        err.response?.data?.message || err.response?.data?.detail || 'Unable to save assessment.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-xs space-y-6"
    >
      <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
            Authoring Console
          </span>
          <h2 className="text-base font-bold text-neutral-950 mt-0.5">Create New Assessment</h2>
        </div>
        <button
          onClick={onCancel}
          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition-colors"
          aria-label="Close form"
        >
          <FiX size={16} />
        </button>
      </div>

      {saveError && (
        <div className="flex items-center gap-2.5 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-mono">
          <FiAlertCircle size={14} className="text-rose-600 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Assessment Title <span className="text-rose-500">*</span>
          </span>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Java Fundamentals Sprint"
            className={FIELD}
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Domain Track
          </span>
          <select value={form.category} onChange={(e) => set('category', e.target.value)} className={FIELD}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="space-y-1.5 block">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
          Description <span className="text-rose-500">*</span>
        </span>
        <textarea
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          rows={2}
          placeholder="What should candidates expect from this evaluation?"
          className={`${FIELD} resize-none leading-relaxed`}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-4">
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Difficulty
          </span>
          <select value={form.difficulty} onChange={(e) => set('difficulty', e.target.value)} className={FIELD}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Duration (min)
          </span>
          <input type="number" min={5} max={180} value={form.duration}
            onChange={(e) => set('duration', Number(e.target.value))} className={FIELD} />
        </label>
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Passing Score (%)
          </span>
          <input type="number" min={1} max={100} value={form.passingMarks}
            onChange={(e) => set('passingMarks', Number(e.target.value))} className={FIELD} />
        </label>
        <label className="space-y-1.5 block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
            Max Attempts
          </span>
          <input type="number" min={1} max={10} value={form.maxAttempts}
            onChange={(e) => set('maxAttempts', Number(e.target.value))} className={FIELD} />
        </label>
      </div>

      {/* Question Item Bank */}
      <div className="space-y-3 rounded-xl border border-neutral-200 bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiLayers size={14} className="text-[#0038FF]" />
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-800 font-mono">
              Question Item Bank
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${
                questions.length
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-amber-50 text-amber-700 border-amber-200/80'
              }`}
            >
              {questions.length} Items
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowQuestion((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 font-mono transition-colors"
          >
            <FiPlus size={12} />
            <span>Add Item</span>
          </button>
        </div>

        {showQuestion && (
          <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
            <textarea
              value={draft.questionText}
              onChange={(e) => setDraft((c) => ({ ...c, questionText: e.target.value }))}
              rows={2}
              placeholder="Enter the question prompt..."
              className={`${FIELD} resize-none`}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {draft.options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    checked={draft.correctOptionIndex === index}
                    onChange={() => setDraft((c) => ({ ...c, correctOptionIndex: index }))}
                    className="accent-[#0038FF] cursor-pointer"
                    title="Mark as correct answer"
                  />
                  <input
                    value={option}
                    onChange={(e) =>
                      setDraft((c) => ({
                        ...c,
                        options: c.options.map((val, i) => (i === index ? e.target.value : val)),
                      }))
                    }
                    placeholder={`Option ${index + 1}`}
                    className={FIELD}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowQuestion(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 font-mono"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addQuestion}
                className="rounded-lg bg-[#0038FF] hover:bg-blue-700 text-white px-3 py-1.5 text-xs font-semibold font-mono shadow-xs"
              >
                Add to Bank
              </button>
            </div>
          </div>
        )}

        {questions.length > 0 ? (
          <div className="space-y-2">
            {questions.map((q, idx) => (
              <div
                key={`${q.questionText}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-neutral-100 bg-white p-3 text-xs font-mono"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="font-bold text-[#0038FF] shrink-0">{idx + 1}.</span>
                  <p className="truncate text-neutral-800 font-medium">{q.questionText}</p>
                </div>
                <button
                  onClick={() => setQuestions((curr) => curr.filter((_, i) => i !== idx))}
                  className="text-neutral-400 hover:text-rose-600 p-1 transition-colors shrink-0"
                  aria-label="Remove question"
                >
                  <FiX size={13} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-neutral-400 font-mono">
            No items yet. Add MCQ questions manually — publishing requires at least one.
          </p>
        )}
      </div>

      <label className="space-y-1.5 block">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 font-mono">
          Pre-Assessment Instructions
        </span>
        <textarea
          value={form.instructions}
          onChange={(e) => set('instructions', e.target.value)}
          rows={2}
          placeholder="Guidelines shown to candidates before the timer starts..."
          className={`${FIELD} resize-none`}
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 pt-4">
        <button
          onClick={() => save(false)}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition-all shadow-2xs font-mono disabled:opacity-60"
        >
          <FiFileText size={13} />
          <span>Save Draft</span>
        </button>
        <button
          onClick={() => save(true)}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] hover:bg-blue-700 active:scale-[0.99] text-white text-xs font-semibold px-4 py-2 transition-all shadow-md shadow-blue-500/20 disabled:opacity-60 font-mono"
        >
          {saving ? <FiLoader size={13} className="animate-spin" /> : <FiSend size={13} />}
          <span>Publish Assessment</span>
        </button>
      </div>
    </motion.section>
  );
};

// ── MENTOR ASSESSMENTS PAGE (list + create + monitor) ────────────────
export function AssessmentPage() {
  const toast = useToast();
  const [assessments, setAssessments] = useState([]);
  const [monitor, setMonitor] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [expandedStudent, setExpandedStudent] = useState(null);
  const [studentAttempts, setStudentAttempts] = useState({});
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    Promise.all([mentorService.getMyAssessments(), mentorService.getMonitoringOverview()])
      .then(([list, mon]) => {
        setAssessments(list || []);
        setMonitor(mon || []);
      })
      .catch((err) => console.error('Failed to load mentor assessments:', err))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (id) => {
    try {
      await mentorService.deleteAssessment(id);
      toast('Assessment deleted.', 'success');
      setAssessments((list) => list.filter((a) => a.id !== id));
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to delete assessment.', 'error');
    } finally {
      setDeleting(null);
    }
  };

  const toggleStudent = async (student) => {
    if (expandedStudent === student.studentId) {
      setExpandedStudent(null);
      return;
    }
    setExpandedStudent(student.studentId);
    if (!studentAttempts[student.studentId]) {
      try {
        const attempts = await mentorService.getStudentAttempts(student.studentId);
        setStudentAttempts((prev) => ({ ...prev, [student.studentId]: attempts || [] }));
      } catch (err) {
        console.error('Failed to load attempts:', err);
        setStudentAttempts((prev) => ({ ...prev, [student.studentId]: [] }));
      }
    }
  };

  const totals = useMemo(
    () => ({
      authored: assessments.length,
      published: assessments.filter((a) => a.status === 'PUBLISHED').length,
      attempts: monitor.reduce((sum, s) => sum + Number(s.totalAttempts || 0), 0),
      students: monitor.length,
    }),
    [assessments, monitor]
  );

  const statusBadge = (status) =>
    ({
      PUBLISHED: 'bg-emerald-50 border-emerald-200/80 text-emerald-700',
      DRAFT: 'bg-amber-50 border-amber-200/80 text-amber-700',
      DISABLED: 'bg-neutral-100 border-neutral-200 text-neutral-500',
      ARCHIVED: 'bg-neutral-100 border-neutral-200 text-neutral-500',
    })[status] || 'bg-neutral-100 border-neutral-200 text-neutral-500';

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 w-1/3 rounded-xl bg-neutral-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-neutral-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading
        eyebrow="Diagnostic Authoring"
        title="Assessments & Student Monitoring"
      >
        Author standardized evaluations for your cohort and track how your assigned students perform on them.
      </Heading>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="My Assessments" value={totals.authored} icon={FiLayers} note={`${totals.published} published`} />
        <Stat label="Published Live" value={totals.published} icon={FiCheckCircle} note="Visible in testing hub" />
        <Stat label="Total Attempts" value={totals.attempts} icon={FiActivity} note="Across your cohort" />
        <Stat label="Assigned Students" value={totals.students} icon={FiUsers} note="Monitoring active" />
      </div>

      {creating && (
        <AssessmentForm
          onCreated={() => {
            setCreating(false);
            load();
          }}
          onCancel={() => setCreating(false)}
        />
      )}

      {/* My Assessments */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-200/80 pb-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
              Evaluation Catalog
            </span>
            <h2 className="text-lg font-extrabold text-neutral-950 mt-0.5">My Assessments</h2>
          </div>
          {!creating && (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0038FF] hover:bg-blue-700 active:scale-[0.99] text-white text-xs font-semibold px-4 py-2 transition-all shadow-md shadow-blue-500/20 font-mono"
            >
              <FiPlus size={13} />
              <span>Create Assessment</span>
            </button>
          )}
        </div>

        {assessments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-white p-12 text-center">
            <FiLayers className="mx-auto text-neutral-300" size={28} />
            <p className="mt-3 text-sm font-bold text-neutral-900">No Assessments Authored Yet</p>
            <p className="mt-1 text-xs text-neutral-400 font-mono">
              Create your first assessment to assign practice work to your cohort.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {assessments.map((a) => (
              <motion.article
                key={a.id}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs hover:border-neutral-300 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[9px] font-mono font-bold uppercase border ${statusBadge(a.status)}`}
                    >
                      {a.status}
                    </span>
                    <span className="rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-[9px] font-mono font-bold uppercase text-[#0038FF]">
                      {a.difficulty}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-950 line-clamp-2">{a.title}</h3>
                    <p className="text-xs text-neutral-500 mt-1 line-clamp-2 leading-relaxed">
                      {a.description || 'No description provided.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-neutral-100 text-[11px] font-mono">
                    <div className="pt-2">
                      <p className="text-neutral-400 uppercase text-[10px]">Questions</p>
                      <p className="font-bold text-neutral-900">{a.totalQuestions}</p>
                    </div>
                    <div className="pt-2">
                      <p className="text-neutral-400 uppercase text-[10px]">Time</p>
                      <p className="font-bold text-neutral-900">{a.durationMinutes}m</p>
                    </div>
                    <div className="pt-2">
                      <p className="text-neutral-400 uppercase text-[10px]">Pass</p>
                      <p className="font-bold text-neutral-900">{a.passingPercentage}%</p>
                    </div>
                  </div>
                </div>
                {deleting === a.id ? (
                  <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 space-y-2">
                    <p className="text-[11px] font-mono text-rose-700">Delete this assessment permanently?</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(a.id)}
                        className="flex-1 rounded bg-rose-600 px-2 py-1.5 text-[11px] font-mono font-semibold text-white hover:bg-rose-700"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setDeleting(null)}
                        className="flex-1 rounded border border-neutral-200 px-2 py-1.5 text-[11px] font-mono font-semibold text-neutral-600 hover:bg-neutral-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeleting(a.id)}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-500 hover:text-rose-600 hover:border-rose-200 py-2 text-xs font-mono font-semibold transition-all"
                  >
                    <FiTrash2 size={12} />
                    <span>Delete</span>
                  </button>
                )}
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* Student Monitoring */}
      <section className="space-y-4">
        <div className="border-b border-neutral-200/80 pb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 font-mono">
            Cohort Telemetry
          </span>
          <h2 className="text-lg font-extrabold text-neutral-950 mt-0.5">Student Assessment Monitor</h2>
        </div>

        {monitor.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-white p-12 text-center">
            <FiUsers className="mx-auto text-neutral-300" size={28} />
            <p className="mt-3 text-sm font-bold text-neutral-900">No Assigned Students</p>
            <p className="mt-1 text-xs text-neutral-400 font-mono">
              Students who select you as their mentor will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {monitor.map((s) => {
              const initials = (s.studentName || 'ST')
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((x) => x[0])
                .join('')
                .toUpperCase();
              const expanded = expandedStudent === s.studentId;
              const attempts = studentAttempts[s.studentId] || [];
              const avg = s.averagePercentage != null ? `${Math.round(s.averagePercentage)}%` : '—';
              return (
                <motion.article
                  key={s.studentId}
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs hover:border-neutral-300 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-lg bg-neutral-950 font-mono text-xs font-bold text-white flex items-center justify-center">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-neutral-950 truncate">{s.studentName}</h3>
                      <p className="text-xs text-neutral-500 truncate font-mono mt-0.5">{s.studentEmail}</p>
                    </div>
                    <span className="shrink-0 rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-[9px] font-mono font-bold uppercase text-[#0038FF]">
                      {s.completedAttempts}/{s.totalAttempts} Done
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-neutral-100 text-center">
                    <div>
                      <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Attempts</p>
                      <p className="text-base font-black font-mono text-neutral-950">{s.totalAttempts}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Avg Score</p>
                      <p className="text-base font-black font-mono text-[#0038FF]">{avg}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Best</p>
                      <p className="text-base font-black font-mono text-neutral-950">
                        {s.bestPercentage != null ? `${Math.round(s.bestPercentage)}%` : '—'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleStudent(s)}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 py-2 text-xs font-mono font-semibold transition-all"
                  >
                    <FiEye size={12} />
                    <span>{expanded ? 'Hide Attempt History' : 'View Attempt History'}</span>
                    <FiChevronDown
                      size={12}
                      className={`text-neutral-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {expanded && (
                    <div className="mt-3 space-y-2 border-t border-neutral-100 pt-3">
                      {attempts.length === 0 ? (
                        <p className="text-[11px] text-neutral-400 font-mono text-center py-2">
                          {studentAttempts[s.studentId]
                            ? 'No assessment attempts recorded yet.'
                            : 'Loading attempt history...'}
                        </p>
                      ) : (
                        attempts.map((a) => (
                          <div
                            key={a.id}
                            className="rounded-lg border border-neutral-100 bg-[#F8FAFC] p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-neutral-900 truncate">{a.assessmentTitle}</p>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase ${
                                  a.status === 'SUBMITTED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : a.status === 'IN_PROGRESS'
                                      ? 'bg-blue-50 text-[#0038FF]'
                                      : 'bg-neutral-100 text-neutral-500'
                                }`}
                              >
                                {a.status === 'IN_PROGRESS' ? 'In Progress' : a.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-400">
                              <span className="flex items-center gap-1">
                                <FiClock size={9} />
                                {a.submittedAt ? new Date(a.submittedAt).toLocaleDateString() : '—'}
                              </span>
                              <span>Attempt #{a.attemptNumber}</span>
                              {a.status === 'SUBMITTED' && (
                                <span
                                  className={`font-bold ${
                                    (a.percentage ?? 0) >= 60 ? 'text-emerald-600' : 'text-rose-500'
                                  }`}
                                >
                                  {Math.round(a.percentage ?? 0)}%
                                </span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ── DEDICATED STUDENT MONITORING PAGE ───────────────────────────────
export function StudentMonitorPage() {
  const [monitor, setMonitor] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedStudent, setExpandedStudent] = useState(null);
  const [studentAttempts, setStudentAttempts] = useState({});

  useEffect(() => {
    mentorService
      .getMonitoringOverview()
      .then((mon) => setMonitor(mon || []))
      .catch((err) => console.error('Failed to load monitoring data:', err))
      .finally(() => setLoading(false));
  }, []);

  const toggleStudent = async (s) => {
    if (expandedStudent === s.studentId) {
      setExpandedStudent(null);
      return;
    }
    setExpandedStudent(s.studentId);
    if (!studentAttempts[s.studentId]) {
      try {
        const attempts = await mentorService.getStudentAttempts(s.studentId);
        setStudentAttempts((prev) => ({ ...prev, [s.studentId]: attempts || [] }));
      } catch (err) {
        console.error('Failed to load attempts:', err);
        setStudentAttempts((prev) => ({ ...prev, [s.studentId]: [] }));
      }
    }
  };

  const totals = useMemo(
    () => ({
      students: monitor.length,
      attempts: monitor.reduce((sum, s) => sum + Number(s.totalAttempts || 0), 0),
      inProgress: monitor.reduce((sum, s) => sum + Number(s.inProgressAttempts || 0), 0),
      active: monitor.filter((s) => Number(s.totalAttempts || 0) > 0).length,
    }),
    [monitor]
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 w-1/3 rounded-xl bg-neutral-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-neutral-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading eyebrow="Cohort Telemetry" title="Student Assessment Monitor">
        Track assessment participation and performance across every student assigned to you.
      </Heading>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Assigned Students" value={totals.students} icon={FiUsers} note="Your active cohort" />
        <Stat label="Engaged Students" value={totals.active} icon={FiCheckCircle} note="Have attempted tests" />
        <Stat label="Total Attempts" value={totals.attempts} icon={FiActivity} note="All recorded attempts" />
        <Stat label="In Progress" value={totals.inProgress} icon={FiClock} note="Currently running" />
      </div>

      {monitor.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-white p-12 text-center">
          <FiUsers className="mx-auto text-neutral-300" size={28} />
          <p className="mt-3 text-sm font-bold text-neutral-900">No Assigned Students</p>
          <p className="mt-1 text-xs text-neutral-400 font-mono">
            Students who select you as their mentor will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {monitor.map((s) => {
            const initials = (s.studentName || 'ST')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((x) => x[0])
              .join('')
              .toUpperCase();
            const expanded = expandedStudent === s.studentId;
            const attempts = studentAttempts[s.studentId] || [];
            const avg = s.averagePercentage != null ? Math.round(s.averagePercentage) : null;
            return (
              <motion.article
                key={s.studentId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-neutral-200 bg-white shadow-xs overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-6">
                  <div className="h-11 w-11 shrink-0 rounded-lg bg-neutral-950 font-mono text-xs font-bold text-white flex items-center justify-center">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-neutral-950 truncate">{s.studentName}</h3>
                    <p className="text-xs text-neutral-500 truncate font-mono mt-0.5">{s.studentEmail}</p>
                  </div>
                  <div className="grid grid-cols-4 gap-3 text-center shrink-0">
                    <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] px-3 py-2 min-w-[72px]">
                      <p className="text-[9px] font-mono uppercase text-neutral-400 font-bold">Attempts</p>
                      <p className="text-sm font-black font-mono text-neutral-950">{s.totalAttempts}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] px-3 py-2 min-w-[72px]">
                      <p className="text-[9px] font-mono uppercase text-neutral-400 font-bold">Completed</p>
                      <p className="text-sm font-black font-mono text-neutral-950">{s.completedAttempts}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] px-3 py-2 min-w-[72px]">
                      <p className="text-[9px] font-mono uppercase text-neutral-400 font-bold">Avg</p>
                      <p className="text-sm font-black font-mono text-[#0038FF]">{avg != null ? `${avg}%` : '—'}</p>
                    </div>
                    <div className="rounded-lg border border-neutral-200/60 bg-[#F8FAFC] px-3 py-2 min-w-[72px]">
                      <p className="text-[9px] font-mono uppercase text-neutral-400 font-bold">Best</p>
                      <p className="text-sm font-black font-mono text-neutral-950">
                        {s.bestPercentage != null ? `${Math.round(s.bestPercentage)}%` : '—'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleStudent(s)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 px-3.5 py-2 text-xs font-mono font-semibold transition-all"
                  >
                    <FiEye size={12} />
                    <span className="hidden sm:inline">{expanded ? 'Hide' : 'History'}</span>
                    <FiChevronDown
                      size={12}
                      className={`text-neutral-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {expanded && (
                  <div className="border-t border-neutral-100 bg-[#F8FAFC]/50 p-6 space-y-2.5">
                    {attempts.length === 0 ? (
                      <p className="text-xs text-neutral-400 font-mono text-center py-3">
                        {studentAttempts[s.studentId]
                          ? 'No assessment attempts recorded yet.'
                          : 'Loading attempt history...'}
                      </p>
                    ) : (
                      attempts.map((a) => {
                        const pct = Math.round(a.percentage ?? 0);
                        return (
                          <div
                            key={a.id}
                            className="rounded-xl border border-neutral-200/70 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-bold text-neutral-950">{a.assessmentTitle}</p>
                                <span className="rounded bg-blue-50 border border-blue-100 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase text-[#0038FF]">
                                  {a.difficulty}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase ${
                                    a.status === 'SUBMITTED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : a.status === 'IN_PROGRESS'
                                        ? 'bg-blue-50 text-[#0038FF]'
                                        : 'bg-neutral-100 text-neutral-500'
                                  }`}
                                >
                                  {a.status === 'IN_PROGRESS' ? 'In Progress' : a.status}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 mt-1.5 text-[10px] font-mono text-neutral-400">
                                <span>Attempt #{a.attemptNumber}</span>
                                <span>
                                  {a.status === 'SUBMITTED'
                                    ? `✓ ${a.correctAnswers ?? 0} correct · ✗ ${a.wrongAnswers ?? 0} wrong · ${a.skippedAnswers ?? 0} skipped`
                                    : a.submittedAt
                                      ? '—'
                                      : 'Not submitted'}
                                </span>
                                {a.timeTakenSecs != null && (
                                  <span className="flex items-center gap-1">
                                    <FiClock size={9} /> {Math.round(a.timeTakenSecs / 60)}m
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="w-full sm:w-44 shrink-0">
                              <div className="flex justify-between text-[10px] font-mono mb-1">
                                <span className="text-neutral-400 uppercase">Score</span>
                                <span
                                  className={`font-bold ${
                                    a.status !== 'SUBMITTED'
                                      ? 'text-neutral-400'
                                      : pct >= 60
                                        ? 'text-emerald-600'
                                        : 'text-rose-500'
                                  }`}
                                >
                                  {a.status === 'SUBMITTED' ? `${pct}%` : '—'}
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    pct >= 60 ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${a.status === 'SUBMITTED' ? pct : 0}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── RESUME PORTFOLIO EVALUATION VIEW ────────────────────────────────
export function ResumePage() {
  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading
        eyebrow="Portfolio Auditing"
        title="Resume & ATS Validation"
      >
        Review extracted technical proficiencies, parse telemetry, and issue structured guidance.
      </Heading>

      <div className="grid gap-6 xl:grid-cols-5">
        
        {/* Left: Resume Details & Preview Placeholder */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-7 shadow-xs xl:col-span-3 space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-neutral-950">
                Aarav Mehta — Curriculum Vitae
              </h2>
              <p className="text-xs text-neutral-400 font-mono mt-0.5">
                aarav_mehta_resume.pdf · Uploaded Jul 28, 2026
              </p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0038FF]">
              <FiFileText size={16} />
            </div>
          </div>

          {/* KPI Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-neutral-200/80 bg-[#F8FAFC] p-4">
              <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">
                Quality Benchmark
              </p>
              <p className="text-2xl font-black font-mono text-neutral-950 mt-1">
                88%
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200/80 bg-[#F8FAFC] p-4">
              <p className="text-[10px] font-mono uppercase text-neutral-400 font-bold">
                ATS Compatibility
              </p>
              <p className="text-2xl font-black font-mono text-[#0038FF] mt-1">
                91%
              </p>
            </div>
          </div>

          {/* Document Preview Box */}
          <div className="rounded-xl border border-dashed border-neutral-200 bg-[#F8FAFC] p-8 text-center space-y-3">
            <FiFileText className="mx-auto text-neutral-400" size={30} />
            <div>
              <p className="text-xs font-bold text-neutral-900 uppercase font-mono">
                Document Stream Ready
              </p>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-0.5">
                Direct candidate PDF stream connected via mentor document service.
              </p>
            </div>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white px-4 py-2 text-xs font-mono font-semibold transition-all shadow-2xs">
              <FiFileText size={12} />
              <span>Inspect Document Stream</span>
            </button>
          </div>

          {/* Qualitative Tags */}
          <div className="grid gap-4 sm:grid-cols-2 pt-1">
            <Insight
              title="Verified Technical Stack"
              items={[
                'React · TypeScript · Tailwind CSS',
                'Node.js · PostgreSQL · REST APIs',
                'Git version control & CI workflow',
              ]}
            />
            <Insight
              title="Suggested Revisions"
              danger
              items={[
                'Quantify engineering metrics in bullet points',
                'Condense summary to 2 lines maximum',
                'Incorporate target distributed systems keywords',
              ]}
            />
          </div>
        </section>

        {/* Right: Advisor Feedback Panel */}
        <FeedbackForm studentId={1} type="RESUME" />
      </div>
    </div>
  );
}

// ── PLACEHOLDER WORKSPACE MODULE ───────────────────────────────────
export function Placeholder({ title, description }) {
  return (
    <div className="space-y-8 max-w-[1400px] mx-auto antialiased selection:bg-[#0038FF] selection:text-white">
      <Heading eyebrow="Mentor Workspace" title={title}>
        {description}
      </Heading>
      <div className="rounded-2xl border border-dashed border-neutral-200 bg-white p-14 text-center space-y-3">
        <FiActivity className="mx-auto text-neutral-300" size={32} />
        <div>
          <p className="text-sm font-bold text-neutral-900 font-mono uppercase">
            {title} Module Calibrated
          </p>
          <p className="text-xs text-neutral-500 max-w-md mx-auto mt-1">
            Endpoint connected. Workspace awaiting active supervisory requests from the candidate cohort.
          </p>
        </div>
      </div>
    </div>
  );
}