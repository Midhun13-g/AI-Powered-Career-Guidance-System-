import { useEffect, useState } from 'react';
import { FiCheckCircle, FiRefreshCw, FiX, FiXCircle, FiZap } from 'react-icons/fi';

const FALLBACK_BANK = {
  frontend: [
    { q: 'Which hook is used in React to memoize an expensive computed value?', options: ['useMemo', 'useEffect', 'useRef', 'useReducer'], answer: 'useMemo' },
    { q: 'Which HTTP status code indicates a resource was permanently moved?', options: ['301', '302', '404', '201'], answer: '301' },
    { q: 'In CSS Flexbox, which property aligns items along the cross axis?', options: ['align-items', 'justify-content', 'flex-direction', 'flex-wrap'], answer: 'align-items' },
    { q: 'Which HTML5 element is most appropriate for standalone navigation links?', options: ['<nav>', '<section>', '<aside>', '<header>'], answer: '<nav>' },
    { q: 'What does DOM stand for in web development?', options: ['Document Object Model', 'Data Object Management', 'Dynamic Output Markup', 'Document Order Map'], answer: 'Document Object Model' },
  ],
  backend: [
    { q: 'Which HTTP method is idempotent and typically used to replace an entire resource?', options: ['PUT', 'POST', 'PATCH', 'CONNECT'], answer: 'PUT' },
    { q: 'In PostgreSQL, which index type is the default for CREATE INDEX?', options: ['B-tree', 'Hash', 'GIN', 'BRIN'], answer: 'B-tree' },
    { q: 'What does ACID stand for in relational database transactions?', options: ['Atomicity, Consistency, Isolation, Durability', 'Availability, Consistency, Integrity, Durability', 'Atomicity, Concurrency, Isolation, Delivery', 'Access, Control, Identity, Data'], answer: 'Atomicity, Consistency, Isolation, Durability' },
    { q: 'Which status code should a REST API return when authentication is required?', options: ['401', '403', '400', '404'], answer: '401' },
    { q: 'In Spring Boot, which annotation marks a class as a REST controller?', options: ['@RestController', '@Service', '@Repository', '@Component'], answer: '@RestController' },
  ],
  devops: [
    { q: 'Which Docker instruction defines the base image for a Dockerfile?', options: ['FROM', 'RUN', 'CMD', 'COPY'], answer: 'FROM' },
    { q: 'In Kubernetes, what is the smallest deployable unit of computing?', options: ['Pod', 'Node', 'Deployment', 'Service'], answer: 'Pod' },
    { q: 'Which command displays listening TCP/UDP sockets on modern Linux systems?', options: ['ss -tuln', 'df -h', 'free -m', 'top'], answer: 'ss -tuln' },
    { q: 'What is the default port for HTTPS traffic?', options: ['443', '80', '22', '8080'], answer: '443' },
    { q: 'Which tool is commonly used for declarative Infrastructure as Code?', options: ['Terraform', 'Jenkins', 'Prometheus', 'Grafana'], answer: 'Terraform' },
  ],
  data: [
    { q: 'Which Python library provides the DataFrame data structure?', options: ['pandas', 'requests', 'flask', 'pytest'], answer: 'pandas' },
    { q: 'Which SQL clause filters grouped rows after aggregation?', options: ['HAVING', 'WHERE', 'ORDER BY', 'DISTINCT'], answer: 'HAVING' },
    { q: 'Which metric measures the harmonic mean of precision and recall?', options: ['F1 Score', 'Accuracy', 'RMSE', 'R-Squared'], answer: 'F1 Score' },
    { q: 'In machine learning, what does overfitting mean?', options: ['High accuracy on training data, poor generalization on unseen data', 'Model fails to converge on training data', 'Dataset has too few features', 'Learning rate is too small'], answer: 'High accuracy on training data, poor generalization on unseen data' },
    { q: 'Which algorithm is commonly used for unsupervised clustering?', options: ['K-Means', 'Logistic Regression', 'Random Forest', 'XGBoost'], answer: 'K-Means' },
  ],
};

function decodeHtml(str) {
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickFallback(goalName = '') {
  const g = goalName.toLowerCase();
  if (g.includes('frontend') || g.includes('react') || g.includes('ui')) return FALLBACK_BANK.frontend;
  if (g.includes('devops') || g.includes('cloud') || g.includes('cyber')) return FALLBACK_BANK.devops;
  if (g.includes('data') || g.includes('ai') || g.includes('ml')) return FALLBACK_BANK.data;
  return FALLBACK_BANK.backend;
}

export default function FreePracticeQuizModal({ open, onClose, goalName }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sourceLabel, setSourceLabel] = useState('Open Trivia DB (Free CS API)');
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const loadQuiz = async () => {
    setLoading(true);
    setAnswers({});
    setSubmitted(false);
    try {
      const res = await fetch('https://opentdb.com/api.php?amount=10&category=18&type=multiple');
      const json = await res.json();
      if (json?.response_code === 0 && Array.isArray(json.results) && json.results.length > 0) {
        const parsed = json.results.map((item) => {
          const answer = decodeHtml(item.correct_answer);
          const options = shuffle([answer, ...item.incorrect_answers.map(decodeHtml)]);
          return { q: decodeHtml(item.question), options, answer };
        });
        setQuestions(parsed);
        setSourceLabel('Open Trivia DB (Live Free CS Question Bank)');
      } else {
        throw new Error('Empty OpenTDB response');
      }
    } catch {
      setQuestions(pickFallback(goalName));
      setSourceLabel(`Built-in Free Practice Bank (${goalName || 'Software Engineering'})`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadQuiz();
  }, [open]);

  if (!open) return null;

  const score = questions.reduce((acc, q, idx) => (answers[idx] === q.answer ? acc + 1 : acc), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">{sourceLabel}</p>
            <h2 className="text-base font-black text-neutral-900">
              Free Practice Assessment {goalName ? `· ${goalName}` : ''}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadQuiz}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-bold text-neutral-600 hover:bg-neutral-50"
            >
              <FiRefreshCw size={12} /> New Set
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              aria-label="Close"
            >
              <FiX size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading ? (
            <p className="py-12 text-center text-xs font-semibold text-neutral-500">
              Fetching free practice questions…
            </p>
          ) : (
            <>
              {submitted && (
                <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-black text-neutral-900">
                    <FiZap className="text-[#0038FF]" />
                    <span>Score: {score} / {questions.length} ({Math.round((score / (questions.length || 1)) * 100)}%)</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadQuiz}
                    className="rounded-lg bg-[#0038FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0029cc]"
                  >
                    Try Another Set
                  </button>
                </div>
              )}

              {questions.map((item, idx) => (
                <div key={idx} className="space-y-2.5 rounded-xl border border-neutral-200 p-4">
                  <p className="text-xs font-bold text-neutral-900">
                    {idx + 1}. {item.q}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => {
                      const picked = answers[idx] === opt;
                      const isCorrect = opt === item.answer;
                      let cls = 'border-neutral-200 bg-white text-neutral-700 hover:border-blue-200';
                      if (submitted) {
                        if (isCorrect) cls = 'border-emerald-300 bg-emerald-50 text-emerald-800 font-bold';
                        else if (picked && !isCorrect) cls = 'border-rose-300 bg-rose-50 text-rose-700';
                      } else if (picked) {
                        cls = 'border-[#0038FF] bg-blue-50 text-[#0038FF] font-bold';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [idx]: opt }))}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {submitted && isCorrect && <FiCheckCircle size={13} className="shrink-0 text-emerald-600" />}
                          {submitted && picked && !isCorrect && <FiXCircle size={13} className="shrink-0 text-rose-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {!loading && !submitted && questions.length > 0 && (
          <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-3.5">
            <span className="text-xs font-semibold text-neutral-500">
              Answered {Object.keys(answers).length} of {questions.length}
            </span>
            <button
              type="button"
              onClick={() => setSubmitted(true)}
              className="rounded-xl bg-[#0038FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0029cc]"
            >
              Submit &amp; Grade
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
