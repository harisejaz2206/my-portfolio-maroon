import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import type { Stage as Runner, World } from '../three/engine';
import { useReducedMotion } from '../lib/motion';

export type StageHandle = { act: (name: string, value?: number) => void };

type StageProps = {
  /** Loads the scene only when it is about to be seen. */
  load: () => Promise<() => World>;
  /** What a screen reader hears in place of the picture. */
  label: string;
  poster: string;
  className?: string;
  focus?: RefObject<HTMLElement>;
  handle?: Ref<StageHandle>;
  onReady?: (runner: Runner) => void;
  children?: ReactNode;
};

const canDraw = (() => {
  let answer: boolean | null = null;
  return () => {
    if (answer === null) { try { answer = Boolean(document.createElement('canvas').getContext('webgl2')); } catch { answer = false; } }
    return answer;
  };
})();

export function Stage({ load, label, poster, className = '', focus, handle, onReady, children }: StageProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const runner = useRef<Runner | null>(null);
  const queue = useRef<[string, number | undefined][]>([]);
  const still = useReducedMotion();
  const [state, setState] = useState<'waiting' | 'ready' | 'flat'>('waiting');
  const ready = useRef(onReady);
  ready.current = onReady;

  useImperativeHandle(handle, () => ({
    act: (name, value) => { if (runner.current) runner.current.act(name, value); else queue.current.push([name, value]); },
  }), []);

  useEffect(() => {
    const node = wrap.current;
    if (!node) return;
    if (!canDraw()) { setState('flat'); return; }
    let gone = false;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      void Promise.all([import('../three/engine'), load(), document.fonts?.load('40px "Paytone One"')]).then(([engine, create]) => {
        if (gone || !canvas.current) return;
        runner.current = new engine.Stage(canvas.current, create(), focus?.current ?? null, still);
        queue.current.splice(0).forEach(([name, value]) => runner.current?.act(name, value));
        ready.current?.(runner.current);
        setState('ready');
      }).catch((error) => { console.error('The 3D scene could not start.', error); if (!gone) setState('flat'); });
    }, { rootMargin: '900px 0px' });
    near.observe(node);
    return () => { gone = true; near.disconnect(); runner.current?.dispose(); runner.current = null; };
    // The loader is a module-level function, so only the motion setting can restart a stage.
  }, [load, still, focus]);

  return (
    <div ref={wrap} className={`stage is-${state}${className ? ` ${className}` : ''}`}>
      {state === 'flat' && <img className="stage-poster" src={poster} alt="" decoding="async" />}
      <canvas ref={canvas} role="img" aria-label={label} />
      {children}
    </div>
  );
}
