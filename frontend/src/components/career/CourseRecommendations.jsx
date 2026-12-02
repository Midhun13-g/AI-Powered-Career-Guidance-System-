import React from 'react';
import { BookOpen, ExternalLink, Award, Sparkles, AlertCircle, CheckCircle2, Target } from 'lucide-react';

export default function CourseRecommendations({ courseRecommendations, onToggleCompleted, savingCourseKey }) {
  const recommendations = Array.isArray(courseRecommendations) ? courseRecommendations : [];

  if (recommendations.length === 0) {
    return (
      <div className="card p-6 text-center text-slate-500">
        <BookOpen className="mx-auto mb-2 text-slate-300" size={32} />
        <p className="font-bold">No Course Recommendations Available</p>
      </div>
    );
  }

  const toggleButton = (rec, tone = 'indigo') => {
    if (!onToggleCompleted || !rec.courseKey) return null;
    const saving = savingCourseKey === rec.courseKey;
    if (rec.completed) {
      return (
        <button
          type="button"
          onClick={() => onToggleCompleted(rec.courseKey, false)}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 disabled:opacity-60 transition-colors"
        >
          <CheckCircle2 size={13} /> {saving ? 'Saving...' : 'Completed ✓'}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => onToggleCompleted(rec.courseKey, true)}
        disabled={saving}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold disabled:opacity-60 transition-colors ${
          tone === 'amber'
            ? 'border-amber-300 bg-white text-amber-800 hover:bg-amber-100'
            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700'
        }`}
      >
        <CheckCircle2 size={13} /> {saving ? 'Saving...' : 'Mark Completed'}
      </button>
    );
  };

  return (
    <div className="card p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <BookOpen className="text-indigo-600" size={22} /> Recommended Courses & Learning Targets
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Targeted courses and learning objectives matched to resolve your identified skill gaps.
          </p>
        </div>
        <span className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 border border-indigo-100">
          {recommendations.length} Recommendations
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {recommendations.map((rec, idx) => {
          const courseName = rec.course_name || rec.title || null;
          const targetSkill = rec.targetSkill || rec.target_skill || rec.skill || 'Key Competency';
          const isLearningTarget = !courseName
            || ['fallback', 'learning_target', 'learning-target'].includes(
              String(rec.recommendationType || rec.recommendation_type || '').toLowerCase(),
            );

          const provider = rec.provider || null;
          const difficulty = rec.difficulty || null;
          const duration = rec.duration || null;
          const rating = rec.rating ? Number(rec.rating).toFixed(1) : null;
          const domain = rec.domain || rec.domainName || null;
          const semanticSim = typeof rec.semanticSimilarity === 'number'
            ? rec.semanticSimilarity
            : (typeof rec.semantic_similarity === 'number' ? rec.semantic_similarity : null);
          const rawScore = rec.recommendation_score ?? rec.score ?? null;
          const score = rawScore !== null ? Math.round(Number(rawScore) * (Number(rawScore) <= 1 ? 100 : 1)) : null;
          const reason = rec.reason || null;
          const directUrl = rec.course_url || rec.courseUrl || rec.url || rec.link
            || rec.course_link || rec.courseLink || rec.href || null;
          const fallbackUrl = courseName
            ? `https://www.google.com/search?q=${encodeURIComponent(`${courseName} ${provider || ''} online course`.trim())}`
            : null;
          const url = directUrl || fallbackUrl;
          // The normalizer marks URLs it had to invent, so a search link is never
          // presented as if it were the course's own page.
          const isFallback = typeof rec.isFallbackUrl === 'boolean'
            ? rec.isFallbackUrl
            : (!rec.course_url && !rec.courseUrl && /^https?:\/\/(www\.)?google\./i.test(String(url || '')));

          if (isLearningTarget) {
            const targetSearch = `https://www.google.com/search?q=${encodeURIComponent(`${targetSkill} online course tutorial`.trim())}`;
            // Learning targets get the exact documentation/course page when one was
            // resolved; otherwise the link is labelled as a search.
            const targetUrl = (!isFallback && url) ? url : targetSearch;
            return (
              <div
                key={idx}
                className={`rounded-2xl border p-5 flex flex-col justify-between ${
                  rec.completed ? 'border-emerald-300 bg-emerald-50/40' : 'border-dashed border-amber-300 bg-amber-50/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      <Target size={12} /> Learning Target
                    </span>
                    {score !== null && (
                      <span className="text-xs font-bold text-amber-700">Priority Fit: {score}%</span>
                    )}
                  </div>
                  <h3 className="font-black text-slate-900 text-base">{targetSkill}</h3>
                  <p className="text-xs text-amber-900/80 mt-2 leading-relaxed">
                    {reason || `Focus on mastering ${targetSkill} to bridge high-priority career requirements.`}
                  </p>
                </div>
                <div className="pt-3 flex items-center justify-between gap-2 flex-wrap">
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline"
                  >
                    {(!isFallback && url) ? 'View Learning Resources' : 'Search Learning Resources'}{' '}
                    <ExternalLink size={12} />
                  </a>
                  {toggleButton(rec, 'amber')}
                </div>
              </div>
            );
          }

          return (
            <div
              key={idx}
              className={`rounded-2xl border p-5 shadow-sm hover:border-indigo-200 transition duration-200 flex flex-col justify-between space-y-4 ${
                rec.completed ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-100 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 border border-indigo-100">
                    <Sparkles size={12} /> Course Match
                  </span>
                  {score !== null && (
                    <span className="text-xs font-extrabold text-indigo-600">
                      {score}% Match
                    </span>
                  )}
                </div>

                <h3 className="font-black text-slate-900 text-base leading-snug">
                  {courseName}
                </h3>

                <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-500 font-medium">
                  {provider && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                      {provider}
                    </span>
                  )}
                  {difficulty && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                      {difficulty}
                    </span>
                  )}
                  {duration && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                      {duration}
                    </span>
                  )}
                  {rating && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 font-bold text-amber-700 border border-amber-200/60">
                      ★ {rating}
                    </span>
                  )}
                  {domain && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 border border-indigo-100">
                      {String(domain).replaceAll('_', ' ')}
                    </span>
                  )}
                  {semanticSim != null && (
                    <span className="rounded-md bg-purple-50 px-2 py-0.5 font-bold text-purple-700 border border-purple-100" title="Semantic similarity between your learning need and this course">
                      Sem. fit {Math.round(semanticSim * (semanticSim <= 1 ? 100 : 1))}%
                    </span>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-50">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Target Skill
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                    <CheckCircle2 size={12} className="text-blue-500" /> {targetSkill}
                  </span>
                </div>

                {reason && (
                  <p className="text-xs text-slate-500 mt-2.5 leading-relaxed bg-slate-50 p-2.5 rounded-xl">
                    {reason}
                  </p>
                )}

                {rec.whatYouCanGain && (
                  <p className="text-xs text-emerald-800 mt-2 leading-relaxed bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-xl">
                    <span className="font-bold">What you gain: </span>{rec.whatYouCanGain}
                  </p>
                )}

                {(rec.rating || rec.reviews || (rec.courseSkills?.length > 0)) && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                    {rec.rating != null && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 font-bold text-amber-700 border border-amber-200/60">
                        ★ {Number(rec.rating).toFixed(1)}{rec.reviews != null && ` (${Number(rec.reviews).toLocaleString()} reviews)`}
                      </span>
                    )}
                    {(rec.courseSkills || []).slice(0, 4).map((s, i) => (
                      <span key={i} className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{s}</span>
                    ))}
                  </div>
                )}

                {(rec.topFactors?.length > 0) && (
                  <p className="mt-2 text-[11px] font-mono text-slate-400">
                    Ranking factors: {rec.topFactors.join(' • ')}
                  </p>
                )}
              </div>

              {rec.alternatives?.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Alternative courses</p>
                  <div className="space-y-1.5">
                    {rec.alternatives.slice(0, 2).map((alt, aIdx) => (
                      <div key={aIdx} className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-700 truncate">{alt.title}{alt.provider && <span className="text-slate-400"> • {alt.provider}</span>}</span>
                        {alt.url && <a href={alt.url} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline">Open <ExternalLink size={11} /></a>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {url && (
                <div className="pt-2 flex items-center justify-between gap-2 flex-wrap">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {isFallback ? 'Search Course Online' : 'View Course Content'} <ExternalLink size={12} />
                  </a>
                  {toggleButton(rec)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
