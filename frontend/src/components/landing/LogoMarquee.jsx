const TRACKS = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack',
  'AI Engineer',
  'Data Analyst',
  'DevOps',
  'Cyber Security',
  'Android & iOS',
  'Product Manager',
  'Software Architect',
  'Spring Boot',
  'React & TypeScript',
  'PostgreSQL',
  'Docker & Kubernetes',
];

export default function LogoMarquee() {
  return (
    <section className="relative border-y border-white/[0.08] bg-[#0E0E11] py-7">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-4">
        <p className="font-mono-tech text-center text-[10px] font-bold uppercase tracking-[0.24em] text-[#A1A1AA]">
          Built for 32 Role-Based Career Tracks &amp; 66 Skill Roadmaps
        </p>
      </div>

      <div
        className="marquee-container overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
        }}
      >
        <div className="marquee-track gap-3">
          {[...TRACKS, ...TRACKS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#141418] px-4 py-2 font-mono-tech text-xs font-semibold text-[#F4F4F5] shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0AE448]" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
