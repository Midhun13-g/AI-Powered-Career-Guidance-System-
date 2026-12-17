import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import MagneticButton from './MagneticButton';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.08] bg-[#0A0A0C] pt-24 pb-12">
      {/* Subtle Gradient Mesh */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 opacity-30 blur-[100px]"
        style={{
          background:
            'radial-gradient(circle at 50% 100%, rgba(10,228,72,0.22), rgba(99,102,241,0.18), transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* CTA Banner */}
        <div className="flex flex-col items-center text-center pb-20 border-b border-white/[0.08]">
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.22em] text-[#0AE448]">
            Ready to Ship Your Career
          </p>
          <h2 className="font-display mt-3 max-w-3xl text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-[#F4F4F5]">
            Pick your role. Close your skill gaps. Land the interview.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton to="/register">
              <span>Create Free Account</span>
              <ArrowRight size={16} />
            </MagneticButton>
            <MagneticButton to="/login" variant="secondary">
              <span>Sign In</span>
            </MagneticButton>
          </div>
        </div>

        {/* Multi-column links */}
        <div className="grid gap-8 py-12 sm:grid-cols-2 md:grid-cols-4 text-xs">
          <div className="space-y-3">
            <p className="font-display text-sm font-extrabold text-[#F4F4F5]">
              CAREER<span className="text-[#0AE448]">AI</span>
            </p>
            <p className="text-[#A1A1AA] leading-relaxed">
              Role-based career roadmaps, live skill simulators, and daily interview sprints.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
              Explore
            </p>
            <ul className="space-y-2 text-[#F4F4F5]/80">
              <li><Link to="/roadmaps" className="hover:text-[#0AE448] transition-colors">Career Roadmaps</Link></li>
              <li><Link to="/courses" className="hover:text-[#0AE448] transition-colors">Recommended Courses</Link></li>
              <li><Link to="/resume/ai-guidance" className="hover:text-[#0AE448] transition-colors">What-If Simulator</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
              Practice
            </p>
            <ul className="space-y-2 text-[#F4F4F5]/80">
              <li><Link to="/assessments/categories" className="hover:text-[#0AE448] transition-colors">Assessment Hub</Link></li>
              <li><Link to="/assessments/coding" className="hover:text-[#0AE448] transition-colors">Coding Practice</Link></li>
              <li><Link to="/mentors" className="hover:text-[#0AE448] transition-colors">Find a Mentor</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
              Account
            </p>
            <ul className="space-y-2 text-[#F4F4F5]/80">
              <li><Link to="/login" className="hover:text-[#0AE448] transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-[#0AE448] transition-colors">Get Started</Link></li>
              <li><Link to="/student/dashboard" className="hover:text-[#0AE448] transition-colors">Dashboard</Link></li>
            </ul>
          </div>
        </div>

        {/* Giant Brand Mark */}
        <div className="pt-6 text-center select-none overflow-hidden">
          <p className="font-display font-extrabold tracking-[-0.05em] text-white/[0.04] leading-none" style={{ fontSize: 'clamp(4rem, 16vw, 13rem)' }}>
            CAREERAI
          </p>
          <p className="mt-4 font-mono-tech text-[11px] text-[#A1A1AA]">
            © 2026 CareerAI · Built for students &amp; early-career engineers
          </p>
        </div>
      </div>
    </footer>
  );
}
