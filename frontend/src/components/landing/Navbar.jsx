import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import MagneticButton from './MagneticButton';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#0A0A0C]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <polygon points="16,2 28,9 16,16 4,9" fill="#0AE448" />
            <polygon points="4,9 16,16 16,30 4,23" fill="#07A835" />
            <polygon points="28,9 16,16 16,30 28,23" fill="#6366F1" />
            <polygon points="16,2 16,16 4,9" fill="#FFFFFF" fillOpacity="0.25" />
          </svg>
          <span className="font-display text-base font-extrabold tracking-tight text-[#F4F4F5]">
            CAREER<span className="text-[#0AE448]">AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#A1A1AA]">
          <a href="#bento-showcase" className="hover:text-[#F4F4F5] transition-colors">Platform</a>
          <a href="#pinned-story" className="hover:text-[#F4F4F5] transition-colors">Workflow</a>
          <Link to="/roadmaps" className="hover:text-[#F4F4F5] transition-colors">Roadmaps</Link>
          <Link to="/assessments/categories" className="hover:text-[#F4F4F5] transition-colors">Assessments</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="hidden sm:inline-flex text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors px-3 py-2"
          >
            Sign in
          </Link>
          <MagneticButton to="/register" className="!px-4 !py-2 !text-xs">
            <span>Launch App</span>
            <ArrowUpRight size={14} />
          </MagneticButton>
        </div>
      </div>
    </header>
  );
}
