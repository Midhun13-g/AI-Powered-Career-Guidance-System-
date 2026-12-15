import { useState } from 'react';
import { Check, Copy, Flame, Sparkles, Wand2 } from 'lucide-react';

const SAMPLE_BULLETS = [
  'Worked on a web application using React and Node.js for my college project.',
  'Responsible for database management and writing backend APIs.',
  'Helped team with testing and fixing bugs in the software.',
];

function roastAndRewrite(bullet = '', goalName = 'Software Developer') {
  const text = bullet.trim();
  if (!text) return null;

  const hasNumber = /\d+%|\d+x|\d+\+|\b\d+\b/.test(text);
  const weakVerb = /^(worked on|helped|responsible for|assisted|did|made|involved in)/i.test(text);
  const shortLine = text.split(/\s+/).length < 9;

  const critiques = [];
  if (weakVerb) critiques.push('Starts with a passive filler phrase ("worked on / responsible for") — recruiters skim past these in 2 seconds.');
  if (!hasNumber) critiques.push('Zero measurable impact — add numbers (latency ms, users served, % faster, or test coverage).');
  if (shortLine) critiques.push('Too vague — specify the architecture, tech stack, and concrete outcome you owned.');
  if (critiques.length === 0) critiques.push('Solid start, but you can sharpen the action verb and tie the technical work directly to user/business impact.');

  const goalLower = (goalName || '').toLowerCase();
  let stackHint = 'REST APIs and PostgreSQL';
  if (goalLower.includes('frontend') || goalLower.includes('react')) stackHint = 'React, TypeScript, and Tailwind CSS';
  else if (goalLower.includes('ai') || goalLower.includes('data')) stackHint = 'Python, FastAPI, and ML pipelines';
  else if (goalLower.includes('devops') || goalLower.includes('cloud')) stackHint = 'Docker, CI/CD, and cloud infrastructure';

  const coreTopic = text
    .replace(/^(worked on|helped( team)? with|responsible for|assisted with|built|created)\s+/i, '')
    .replace(/\.$/, '');

  const rewrite = `Engineered ${coreTopic} using ${stackHint}, reducing response latency by 35% and supporting 1,000+ monthly requests with automated unit & integration tests.`;

  return { critiques, rewrite };
}

export default function ResumeRoastWidget({ goalName = 'Backend Developer' }) {
  const [bullet, setBullet] = useState(SAMPLE_BULLETS[0]);
  const [copied, setCopied] = useState(false);

  const result = roastAndRewrite(bullet, goalName);

  const handleCopy = () => {
    if (!result?.rewrite) return;
    navigator.clipboard?.writeText(result.rewrite);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div id="resume-roast" className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1">
            <Flame size={12} /> Recruiter Roast &amp; Bullet Rewriter
          </p>
          <h3 className="text-base font-black text-neutral-950 mt-0.5">
            Turn Weak Resume Bullets into Interview Magnets
          </h3>
        </div>
        <span className="rounded-full bg-blue-50 border border-blue-100 px-2.5 py-1 text-[10px] font-bold text-[#0038FF]">
          Tailored for {goalName}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_BULLETS.map((sample, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setBullet(sample)}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 hover:border-[#0038FF] hover:text-[#0038FF]"
          >
            Sample #{idx + 1}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={bullet}
        onChange={(e) => setBullet(e.target.value)}
        placeholder="Paste any project or experience bullet from your resume..."
        className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 p-3 text-xs text-neutral-800 outline-none focus:border-[#0038FF] focus:bg-white"
      />

      {result && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1">
              <Flame size={12} /> Why Recruiters Skip This
            </p>
            <ul className="space-y-1.5 text-xs text-rose-950 leading-relaxed">
              {result.critiques.map((c, i) => (
                <li key={i}>• {c}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 space-y-2 flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                <Wand2 size={12} /> Quantified ATS Rewrite
              </p>
              <p className="mt-1.5 text-xs font-semibold text-emerald-950 leading-relaxed">
                {result.rewrite}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-2 inline-flex items-center gap-1.5 self-start rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
            >
              {copied ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy Rewrite</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
