import { useRef } from 'react';
import { ArrowRight, CheckCircle2, Flame, GitBranch, Sparkles, Target } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import MagneticButton from './MagneticButton';

const HEADLINE_WORDS = ['Map', 'Your', 'Career.', 'Master', 'Every', 'Skill.'];

export default function Hero() {
  const rootRef = useRef(null);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero-badge', { y: 18, opacity: 0, duration: 0.6 })
      .from('.hero-word', { yPercent: 115, opacity: 0, duration: 0.85, stagger: 0.06 }, '-=0.35')
      .from('.hero-sub', { y: 20, opacity: 0, duration: 0.7 }, '-=0.45')
      .from('.hero-cta', { y: 18, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.45')
      .from('.hero-preview', { y: 36, scale: 0.96, opacity: 0, duration: 0.9 }, '-=0.4');
  }, { scope: rootRef });

  return (
    <section
      ref={rootRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-12 pb-20"
    >
      {/* Ambient Radial Spotlight */}
      <div
        className="pointer-events-none absolute left-1/2 top-[-12%] h-[540px] w-[860px] -translate-x-1/2 rounded-full opacity-35 blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(10,228,72,0.22) 0%, rgba(99,102,241,0.18) 45%, transparent 75%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Eyebrow Pill */}
          <div className="hero-badge inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#0AE448] shadow-[0_0_10px_#0AE448]" />
            <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.16em] text-[#F4F4F5]">
              98 Role &amp; Skill Roadmaps · Live Simulator
            </span>
          </div>

          {/* Massive Masked Split-Text Headline */}
          <h1
            className="font-display mt-7 max-w-5xl font-extrabold tracking-[-0.04em] text-[#F4F4F5] leading-[0.96]"
            style={{ fontSize: 'clamp(2.8rem, 7vw, 6.2rem)' }}
          >
            {HEADLINE_WORDS.map((word, idx) => (
              <span key={idx} className="inline-block overflow-hidden align-bottom mr-[0.22em]">
                <span
                  className={`hero-word inline-block will-change-transform ${
                    idx >= 3 ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#0AE448] via-[#4ade80] to-[#6366F1]' : ''
                  }`}
                >
                  {word}
                </span>
              </span>
            ))}
          </h1>

          {/* Subheadline */}
          <p className="hero-sub mt-6 max-w-2xl text-base sm:text-lg leading-[1.6] text-[#A1A1AA]">
            Pick your target role, simulate how missing skills boost your readiness, rewrite weak resume bullets,
            and ship daily 5-minute career sprints — all in one kinetic workspace.
          </p>

          {/* Dual CTAs */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <div className="hero-cta">
              <MagneticButton to="/register">
                <span>Start Free Career Sprint</span>
                <ArrowRight size={16} />
              </MagneticButton>
            </div>
            <div className="hero-cta">
              <MagneticButton to="/roadmaps" variant="secondary">
                <GitBranch size={15} className="text-[#0AE448]" />
                <span>Explore 98 Roadmaps</span>
              </MagneticButton>
            </div>
          </div>
        </div>

        {/* Floating Live Preview Dock */}
        <div className="hero-preview mt-14 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#141418]/90 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
                Active Goal
              </span>
              <span className="rounded-full bg-[#0AE448]/15 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#0AE448]">
                ROLE TRACK
              </span>
            </div>
            <p className="mt-2 font-display text-lg font-extrabold text-[#F4F4F5]">Backend Developer</p>
            <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-[78%] rounded-full bg-[#0AE448]" />
            </div>
            <p className="mt-2 font-mono-tech text-[11px] text-[#A1A1AA]">155 interactive topics · 78% ready</p>
          </div>

          <div className="rounded-2xl border border-[#0AE448]/30 bg-[#141418]/95 p-5 shadow-[0_0_40px_rgba(10,228,72,0.08)]">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#0AE448] flex items-center gap-1">
                <Sparkles size={11} /> What-If Simulator
              </span>
              <span className="font-mono-tech text-[11px] font-bold text-[#0AE448]">+18% fit</span>
            </div>
            <p className="mt-2 font-display text-lg font-extrabold text-[#F4F4F5]">Full Stack Transition</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {['TypeScript ✓', 'Docker ✓', 'PostgreSQL'].map((chip) => (
                <span
                  key={chip}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    chip.includes('✓')
                      ? 'bg-[#0AE448]/15 text-[#0AE448] border border-[#0AE448]/30'
                      : 'bg-white/[0.05] text-[#A1A1AA] border border-white/10'
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#141418]/90 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] flex items-center gap-1">
                <Flame size={12} className="text-amber-400" /> Daily 5-Min Sprint
              </span>
              <span className="font-mono-tech text-[11px] font-bold text-[#F4F4F5]">7-Day Streak</span>
            </div>
            <p className="mt-2 font-display text-lg font-extrabold text-[#F4F4F5] flex items-center gap-2">
              <Target size={16} className="text-[#6366F1]" /> +50 XP Ready
            </p>
            <div className="mt-3 flex items-center gap-1.5">
              {[1, 1, 1, 1, 1, 1, 0].map((done, i) => (
                <span
                  key={i}
                  className={`h-4 flex-1 rounded ${
                    done ? 'bg-[#0AE448]' : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
            <p className="mt-2 font-mono-tech text-[11px] text-[#A1A1AA] flex items-center gap-1">
              <CheckCircle2 size={11} className="text-[#0AE448]" /> Free CS &amp; role quizzes included
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
