import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealProps = { children: ReactNode; className?: string; delay?: number };

// Fades content up once it enters the viewport. CSS handles reduced motion.
export function Reveal({ children, className = '', delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); observer.disconnect(); }
    }, { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`reveal${shown ? ' is-shown' : ''}${className ? ` ${className}` : ''}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
}
