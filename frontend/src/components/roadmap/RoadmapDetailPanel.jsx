import { Link } from 'react-router-dom';
import {
  FiArrowRight, FiCheckCircle, FiExternalLink, FiFileText, FiLock, FiX,
} from 'react-icons/fi';

const PRICING = {
  FREE: { label: 'Free', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PAID: { label: 'Paid', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  FREEMIUM: { label: 'Freemium', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  OFFICIAL_DOCUMENTATION: { label: 'Official docs', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  OPEN_SOURCE: { label: 'Open source', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  UNKNOWN: { label: 'Unverified', className: 'bg-neutral-100 text-neutral-600 border-neutral-200' },
};

const RESOURCE_GROUPS = [
  { key: 'OFFICIAL_DOCUMENTATION', label: 'Official documentation' },
  { key: 'FREE', label: 'Free learning resources' },
  { key: 'OPEN_SOURCE', label: 'Open source' },
  { key: 'FREEMIUM', label: 'Freemium platforms' },
  { key: 'PAID', label: 'Paid courses & books' },
  { key: 'UNKNOWN', label: 'Unverified pricing' },
];

const STATUS_LABELS = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  MASTERED: 'Mastered (from resume)',
  LOCKED: 'Locked',
};

function normalize(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function Badge({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${className}`}>
      {children}
    </span>
  );
}

function ResourceRow({ resource }) {
  const pricing = PRICING[resource.pricingType] || PRICING.UNKNOWN;
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start justify-between gap-2 rounded-lg border border-neutral-100 bg-white px-2.5 py-2 transition hover:border-blue-200 hover:bg-blue-50/40"
    >
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-neutral-800 group-hover:text-blue-700">
          {resource.title}
        </p>
        <p className="mt-0.5 truncate text-[10px] text-neutral-500">
          {resource.provider || 'Unknown provider'}
          {resource.resourceType ? ` · ${resource.resourceType}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Badge className={pricing.className}>{pricing.label}</Badge>
        <FiExternalLink size={11} className="text-neutral-400 group-hover:text-blue-600" />
      </div>
    </a>
  );
}

export default function RoadmapDetailPanel({
  detail, loading, level, onClose, onProgress, onValidate, onSelectNode, saving, validating, feedback,
}) {
  const node = detail?.node;

  return (
    <aside className="absolute right-0 top-0 z-20 flex h-full w-full max-w-[390px] flex-col border-l border-neutral-200 bg-white shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-neutral-100 p-4">
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-widest text-[#0038FF]">
            {node?.phaseName || 'Roadmap topic'}
          </p>
          <h2 className="mt-1 text-base font-black leading-snug text-neutral-900">
            {node?.title || 'Loading topic…'}
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {node && <Badge className="border-neutral-200 bg-neutral-50 text-neutral-600">{node.nodeType}</Badge>}
            {level && (
              <Badge className="border-indigo-200 bg-indigo-50 capitalize text-indigo-700">{level}</Badge>
            )}
            {node && (
              <Badge className="border-neutral-200 bg-neutral-50 text-neutral-600">
                {STATUS_LABELS[node.status] || node.status}
              </Badge>
            )}
            {node?.locked && <Badge className="border-neutral-200 bg-neutral-100 text-neutral-600"><FiLock size={9} /> Locked</Badge>}
            {node?.mastered && <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">From resume</Badge>}
            {detail?.masterySource === 'ASSESSMENT' && (
              <Badge className="border-blue-200 bg-blue-50 text-blue-700">Assessment validated</Badge>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
          aria-label="Close topic details"
        >
          <FiX size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {loading && <p className="text-xs text-neutral-500">Loading topic details…</p>}

        {feedback && (
          <div className={`rounded-lg border px-3 py-2 text-[11px] font-semibold ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}>
            {feedback.text}
          </div>
        )}

        {node && (
          <section>
            <div className="grid grid-cols-3 gap-1.5">
              {['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={saving || node.locked}
                  onClick={() => onProgress(status)}
                  className={`rounded-lg border px-1.5 py-1.5 text-[10px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    node.status === status
                      ? 'border-[#0038FF] bg-blue-50 text-[#0038FF]'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-blue-200'
                  }`}
                >
                  {STATUS_LABELS[status]}
                </button>
              ))}
            </div>
            {node.locked && (
              <p className="mt-1.5 text-[10px] text-neutral-500">
                Complete the prerequisite topics to unlock completion.
              </p>
            )}
            <button
              type="button"
              onClick={onValidate}
              disabled={validating}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              <FiCheckCircle size={11} />
              {validating ? 'Checking assessments…' : 'Validate mastery with an assessment'}
            </button>
          </section>
        )}

        {node && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">About this topic</h3>
            <p className="text-[11px] leading-relaxed text-neutral-600">
              {detail.description || detail.descriptionNote}
            </p>
            {detail.roadmapUrl && (
              <a
                href={detail.roadmapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#0038FF] hover:underline"
              >
                Open the original roadmap <FiExternalLink size={10} />
              </a>
            )}
          </section>
        )}

        {detail?.suggestedFocus?.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">Suggested focus</h3>
            <ul className="space-y-1">
              {detail.suggestedFocus.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-[11px] text-neutral-600">
                  <FiArrowRight size={10} className="mt-0.5 shrink-0 text-blue-500" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        )}

        {detail?.subtopics?.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
              Subtopics ({detail.subtopics.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {detail.subtopics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onSelectNode(topic.id)}
                  className="rounded-md border border-[#f0c33c]/70 bg-[#fffbeb] px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:border-amber-400"
                >
                  {topic.title}
                </button>
              ))}
            </div>
          </section>
        )}

        {detail?.prerequisites?.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">Prerequisites</h3>
            <div className="space-y-1">
              {detail.prerequisites.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNode(item.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-100 px-2.5 py-1.5 text-left hover:border-blue-200"
                >
                  <span className="truncate text-[11px] font-semibold text-neutral-700">{item.title}</span>
                  <Badge className={
                    item.status === 'COMPLETED' || item.status === 'MASTERED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-500'
                  }>
                    {STATUS_LABELS[item.status] || item.status}
                  </Badge>
                </button>
              ))}
            </div>
          </section>
        )}

        {detail && detail.resources.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
              Learning resources ({detail.resources.length})
            </h3>
            <div className="space-y-3">
              {RESOURCE_GROUPS.map((group) => {
                const items = detail.resources.filter((r) => r.pricingType === group.key);
                if (items.length === 0) return null;
                return (
                  <div key={group.key}>
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-neutral-400">{group.label}</p>
                    <div className="space-y-1">
                      {items.map((resource) => <ResourceRow key={`${group.key}-${resource.url}`} resource={resource} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {detail?.assessments?.length > 0 && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">Related assessments</h3>
            <div className="space-y-1">
              {detail.assessments.map((assessment) => (
                <Link
                  key={assessment.id}
                  to="/assessments/categories"
                  className="flex items-center justify-between gap-2 rounded-lg border border-neutral-100 px-2.5 py-1.5 hover:border-blue-200"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-neutral-700">{assessment.title}</p>
                    <p className="text-[9px] text-neutral-400">
                      {assessment.category} · {assessment.difficulty} · {assessment.totalQuestions} questions
                    </p>
                  </div>
                  <FiFileText size={12} className="shrink-0 text-blue-500" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {detail?.personalization && (
          <section>
            <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">Your profile</h3>
            <p className="text-[10px] leading-relaxed text-neutral-500">
              {detail.personalization.hasAnalysis
                ? `Target role: ${detail.personalization.targetRole || 'not selected'} · ${detail.personalization.missingSkills.length} skill gaps detected.`
                : 'Upload and analyse a resume to personalise this roadmap.'}
            </p>
            {node?.skills?.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {node.skills.slice(0, 8).map((skill) => {
                  const known = detail.personalization.knownSkills.some((k) => normalize(k) === normalize(skill));
                  return (
                    <Badge
                      key={skill}
                      className={known
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-500'}
                    >
                      {known ? '✓ ' : ''}{skill}
                    </Badge>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </aside>
  );
}
