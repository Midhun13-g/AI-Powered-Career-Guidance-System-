import { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { CheckCircle2, Flame, GitCompare, Map, Trophy } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    title: 'Pick & Fix Your Role Goal',
    desc: 'Choose from 32 role-based roadmaps (Backend, Frontend, AI Engineer, DevOps, Product Manager). Fixing your goal personalizes your entire workspace.',
    badge: 'Career Roadmaps',
    icon: Map,
    previewTitle: 'Active Goal: Backend Developer',
    previewPoints: ['155 structured topics', 'Beginner → Advanced filters', 'Official resource links'],
  },
  {
    num: '02',
    title: 'Simulate What-If Skill Transitions',
    desc: 'Toggle missing skills ON/OFF to see real-time readiness boosts and click bridge nodes for weekend mini-project ideas.',
    badge: 'What-If Simulator',
    icon: GitCompare,
    previewTitle: 'Full Stack Transition (+18% Fit)',
    previewPoints: ['TypeScript → +8% readiness', 'Docker → +7% readiness', 'Weekend project quests'],
  },
  {
    num: '03',
    title: 'Sprint Daily & Practice Free',
    desc: 'Keep your 7-day consistency heatmap green with 5-minute career sprints, goal-filtered coding challenges, and live OpenTDB quizzes.',
    badge: 'Daily Sprint Engine',
    icon: Flame,
    previewTitle: '7-Day Streak · 350 XP',
    previewPoints: ['+50 XP per daily sprint', 'Goal-matched LeetCode & SQL', 'Instant quiz score feedback'],
  },
  {
    num: '04',
    title: 'Roast Bullets & Share Your Card',
    desc: 'Rewrite weak resume bullets into quantified ATS magnets and copy your shareable Career Dev Card straight to LinkedIn or X.',
    badge: 'Offer Ready',
    icon: Trophy,
    previewTitle: 'Shareable Career Card Ready',
    previewPoints: ['ATS-quantified project bullets', 'Verified quiz & skill badges', '1-click LinkedIn summary'],
  },
];

export default function PinnedStory() {
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: '+=240%',
        pin: true,
        scrub: 0.4,
        onUpdate: (self) => {
          const idx = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
          setActiveIndex(idx);
          if (progressRef.current) {
            gsap.set(progressRef.current, { scaleX: self.progress });
          }
        },
      });
    });

    return () => mm.revert();
  }, { scope: containerRef });

  const active = STEPS[activeIndex];
  const ActiveIcon = active.icon;

  return (
    <section
      id="pinned-story"
      ref={containerRef}
      className="relative border-y border-white/[0.08] bg-[#0E0E11] py-20 lg:py-0 lg:min-h-screen lg:flex lg:items-center"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.22em] text-[#0AE448]">
              How It Works
            </p>
            <h2 className="font-display mt-2 text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-[#F4F4F5]">
              Four steps from lost to job-ready.
            </h2>
          </div>

          <div className="hidden lg:block w-56">
            <div className="flex justify-between font-mono-tech text-[10px] text-[#A1A1AA] mb-1.5">
              <span>STEP {active.num}</span>
              <span>04</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                ref={progressRef}
                className="h-full w-full origin-left scale-x-0 rounded-full bg-[#0AE448]"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 items-center">
          {/* Step List */}
          <div className="lg:col-span-6 space-y-3">
            {STEPS.map((step, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left rounded-2xl border p-5 transition-all duration-300 ${
                    isCurrent
                      ? 'border-[#0AE448]/50 bg-[#141418] shadow-[0_0_32px_rgba(10,228,72,0.08)]'
                      : 'border-white/[0.06] bg-white/[0.02] opacity-60 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-bold text-[#0AE448]">{step.num} · {step.badge}</span>
                  </div>
                  <h3 className="font-display mt-1.5 text-lg font-extrabold text-[#F4F4F5]">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{step.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Morphing Visual Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/[0.1] bg-[#141418] p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0AE448]/15 text-[#0AE448] border border-[#0AE448]/30">
                  <ActiveIcon size={22} />
                </div>
                <span className="font-mono-tech rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                  {active.badge}
                </span>
              </div>

              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0AE448]">
                  Live Workspace Preview
                </p>
                <h4 className="font-display mt-1 text-2xl font-extrabold text-[#F4F4F5]">
                  {active.previewTitle}
                </h4>
              </div>

              <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
                {active.previewPoints.map((pt) => (
                  <div key={pt} className="flex items-center gap-2.5 text-sm text-[#F4F4F5]">
                    <CheckCircle2 size={16} className="shrink-0 text-[#0AE448]" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
