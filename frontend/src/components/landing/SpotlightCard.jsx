import { useRef, useState } from 'react';

export default function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(10, 228, 72, 0.14)',
  featured = false,
}) {
  const cardRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((prev) => ({ ...prev, active: false }))}
      className={`group relative overflow-hidden rounded-2xl border bg-[#141418] transition-colors duration-300 ${
        featured
          ? 'border-[#0AE448]/35 shadow-[0_0_50px_rgba(10,228,72,0.08)]'
          : 'border-white/[0.08] hover:border-white/20'
      } ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(120% 80% at 50% 0%, rgba(255,255,255,0.03) 0%, rgba(20,20,24,0) 70%)',
      }}
    >
      {/* Cursor spotlight glow */}
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`,
        }}
      />

      {/* Subtle top hairline shimmer for featured cards */}
      {featured && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(10,228,72,0.85) 50%, transparent 100%)',
          }}
        />
      )}

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
