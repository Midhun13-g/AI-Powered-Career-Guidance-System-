import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Code2, Flame, GitCompare, Map, Share2, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import SpotlightCard from './SpotlightCard';

gsap.registerPlugin(ScrollTrigger);

const DEMO_SKILLS = [
  { name: 'TypeScript', boost: 8 },
  { name: 'Docker', boost: 7 },
  { name: 'PostgreSQL', boost: 6 },
];

export default function BentoGrid() {
  const sectionRef = useRef(null);
  const [selectedDemo, setSelectedDemo] = useState(['TypeScript']);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.from('.bento-item', {
      y: 28,
      opacity: 0,
      duration: 0.7,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: sectionRef.current,
        start: 'top 82%',
        once: true,
      },
    });
  }, { scope: sectionRef });

  const toggleDemo = (skill) => {
    setSelectedDemo((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const simulatedPct = 71 + DEMO_SKILLS.reduce((acc, s) => (selectedDemo.includes(s.name) ? acc + s.boost : acc), 0);

  return (
    <section id="bento-showcase" ref={sectionRef} className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.22em] text-[#0AE448]">
            Platform Architecture
          </p>
          <h2 className="font-display mt-3 text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-[#F4F4F5] leading-[1.05]">
            Everything you need to go from student to offer-ready.
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:auto-rows-[minmax(220px,auto)]">
          {/* Featured Span-2 Interactive What-If Demo */}
          <SpotlightCard featured className="bento-item md:col-span-2 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#0AE448]">
                  <GitCompare size={13} /> Interactive What-If Simulator
                </span>
                <h3 className="font-display mt-2 text-2xl font-extrabold text-[#F4F4F5]">
                  Test skills before you spend weeks learning them
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#A1A1AA]">
                  Toggle missing skills to watch your role fit and readiness climb in real time, then lock the goal into your roadmap.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0A0A0C] px-4 py-3 text-right">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A1A1AA]">Simulated Fit</p>
                <p className="font-display text-3xl font-extrabold text-[#0AE448] tabular-nums">{simulatedPct}%</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
              <div className="flex flex-wrap gap-2">
                {DEMO_SKILLS.map((s) => {
                  const active = selectedDemo.includes(s.name);
                  return (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => toggleDemo(s.name)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? 'border-[#0AE448] bg-[#0AE448] text-[#0A0A0C]'
                          : 'border-white/15 bg-white/[0.04] text-[#F4F4F5] hover:border-white/30'
                      }`}
                    >
                      {active ? `✓ ${s.name} (+${s.boost}%)` : `+ ${s.name}`}
                    </button>
                  );
                })}
              </div>
              <Link
                to="/resume/ai-guidance"
                className="inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-[#F4F4F5] hover:text-[#0AE448] transition-colors"
              >
                Open Simulator <ArrowUpRight size={14} />
              </Link>
            </div>
          </SpotlightCard>

          {/* Tall Right Card: Role-Based Visual Roadmaps */}
          <SpotlightCard spotlightColor="rgba(99, 102, 241, 0.18)" className="bento-item md:row-span-2 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#8B5CF6]">
                <Map size={13} /> Role-Based Roadmaps
              </span>
              <h3 className="font-display mt-2 text-2xl font-extrabold text-[#F4F4F5]">
                98 Interactive Learning Graphs
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                Switch between 32 Role-based career paths and 66 Skill tracks. Fix your active goal to sync courses, coding, and quizzes across the entire app.
              </p>

              <div className="mt-6 space-y-2.5">
                {[
                  { name: 'Backend Developer', topics: '155 topics', tag: 'ROLE' },
                  { name: 'Frontend Developer', topics: '128 topics', tag: 'ROLE' },
                  { name: 'AI Engineer', topics: '190 topics', tag: 'ROLE' },
                  { name: 'DevOps', topics: '142 topics', tag: 'ROLE' },
                ].map((r) => (
                  <div
                    key={r.name}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0A0A0C]/80 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#F4F4F5]">{r.name}</p>
                      <p className="font-mono-tech text-[10px] text-[#A1A1AA]">{r.topics}</p>
                    </div>
                    <span className="rounded-full bg-[#6366F1]/20 px-2 py-0.5 font-mono-tech text-[9px] font-bold text-[#A5B4FC]">
                      {r.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/roadmaps"
              className="mt-6 inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold text-[#0AE448] hover:underline"
            >
              Browse All Roadmaps <ArrowUpRight size={14} />
            </Link>
          </SpotlightCard>

          {/* Resume Roast */}
          <SpotlightCard spotlightColor="rgba(244, 63, 94, 0.16)" className="bento-item p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-rose-400">
                <Flame size={13} /> Resume Roast
              </span>
              <h3 className="font-display mt-2 text-lg font-extrabold text-[#F4F4F5]">
                Live Bullet Rewriter
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Spot passive verbs &amp; missing metrics instantly, then copy an ATS-ready rewrite tailored to your active goal.
              </p>
            </div>
            <Link
              to="/profile"
              className="mt-5 inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-[#F4F4F5] hover:text-[#0AE448]"
            >
              Roast a Bullet <ArrowUpRight size={13} />
            </Link>
          </SpotlightCard>

          {/* Coding & Free Quizzes */}
          <SpotlightCard className="bento-item p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#0AE448]">
                <Code2 size={13} /> Coding &amp; Free Quizzes
              </span>
              <h3 className="font-display mt-2 text-lg font-extrabold text-[#F4F4F5]">
                Goal-Aligned Practice
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Curated LeetCode, Frontend Mentor, &amp; live OpenTDB CS quizzes filtered automatically to your chosen field.
              </p>
            </div>
            <Link
              to="/assessments/coding"
              className="mt-5 inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-[#F4F4F5] hover:text-[#0AE448]"
            >
              Open Coding Practice <ArrowUpRight size={13} />
            </Link>
          </SpotlightCard>

          {/* Free Goal Courses */}
          <SpotlightCard className="bento-item p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-sky-400">
                <BookOpen size={13} /> Recommended Courses
              </span>
              <h3 className="font-display mt-2 text-lg font-extrabold text-[#F4F4F5]">
                Free &amp; Official Docs
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Curated learning tracks from freeCodeCamp, MDN, Kaggle, and official documentation in one sidebar view.
              </p>
            </div>
            <Link
              to="/courses"
              className="mt-5 inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-[#F4F4F5] hover:text-[#0AE448]"
            >
              View Courses <ArrowUpRight size={13} />
            </Link>
          </SpotlightCard>

          {/* Shareable Dev Card + Ctrl+K */}
          <SpotlightCard spotlightColor="rgba(10, 228, 72, 0.14)" className="bento-item md:col-span-2 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#0AE448]">
                <Share2 size={13} /> Shareable Career Dev Card &amp; Ctrl+K Palette
              </span>
              <h3 className="font-display text-xl font-extrabold text-[#F4F4F5]">
                Keyboard-first speed + 1-click LinkedIn &amp; X progress cards
              </h3>
              <p className="text-xs text-[#A1A1AA] max-w-xl">
                Press <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono-tech text-[10px] text-[#F4F4F5]">Ctrl+K</kbd> anywhere inside the workspace to jump to sprints, roadmaps, or the resume roaster.
              </p>
            </div>
            <Link
              to="/student/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-bold text-[#F4F4F5] hover:border-[#0AE448] hover:text-[#0AE448] shrink-0"
            >
              <Sparkles size={13} /> Open Dashboard
            </Link>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
