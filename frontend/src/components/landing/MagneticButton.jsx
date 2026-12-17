import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export default function MagneticButton({
  to,
  href,
  onClick,
  children,
  variant = 'primary',
  className = '',
  strength = 0.28,
}) {
  const ref = useRef(null);

  useGSAP(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      xTo(dx);
      yTo(dy);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, { scope: ref });

  const base =
    variant === 'primary'
      ? 'bg-[#0AE448] text-[#0A0A0C] hover:bg-[#22f55e] shadow-[0_0_28px_rgba(10,228,72,0.28)] hover:shadow-[0_0_38px_rgba(10,228,72,0.45)]'
      : 'border border-white/15 bg-white/[0.04] text-[#F4F4F5] hover:border-white/30 hover:bg-white/[0.08]';

  const classes = `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold tracking-tight transition-colors duration-200 will-change-transform ${base} ${className}`;

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes}>
        {children}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes}>
        {children}
      </a>
    );
  }
  return (
    <button ref={ref} type="button" onClick={onClick} className={classes}>
      {children}
    </button>
  );
}
