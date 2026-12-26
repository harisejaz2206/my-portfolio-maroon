import { useEffect, useRef, useState } from 'react';
import type { Kind } from '../wind/body';
import type { Tunnel } from '../wind/tunnel';
import { useReducedMotion } from '../lib/motion';

const THINGS: [Kind, string, string][] = [
  ['car', 'My car', 'The tangle behind the rear wing is dirty air. It is why following another car is so hard.'],
  ['digger', 'A digger', 'Nobody shaped this one for speed. Look how long the air stays torn up behind it.'],
  ['name', 'My name', 'My own name, in the wind. The gaps between the letters are where the smoke gets lost.'],
];

/** Real air blowing past the car, worked out on the visitor's own graphics chip. Calls onFail where that is not possible. */
export function WindTunnel({ onFail }: { onFail: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tunnel = useRef<Tunnel | null>(null);
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [thing, setThing] = useState<Kind>('car');
  const [pressure, setPressure] = useState(false);
  const fail = useRef(onFail);
  fail.current = onFail;

  useEffect(() => {
    if (!wrap.current) return;
    let gone = false;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      void Promise.all([import('../wind/tunnel'), document.fonts?.load('40px "Paytone One"')]).then(async ([{ Tunnel: Made }]) => {
        if (gone || !canvas.current) return;
        const made = await Made.open(canvas.current, still);
        if (gone) { made?.dispose(); return; }
        if (!made) { fail.current(); return; }
        made.onLost = () => { if (!gone) fail.current(); };
        tunnel.current = made;
        if (import.meta.env.DEV) Object.assign(window, { tunnel: made });
        setReady(true);
      }).catch((error) => { console.error('The wind tunnel could not start.', error); if (!gone) fail.current(); });
    }, { rootMargin: '900px 0px' });
    near.observe(wrap.current);
    return () => { gone = true; near.disconnect(); tunnel.current?.dispose(); tunnel.current = null; };
  }, [still]);

  const keys = (event: React.KeyboardEvent) => {
    const act = { ArrowLeft: () => tunnel.current?.rotate(-0.12), ArrowRight: () => tunnel.current?.rotate(0.12), ArrowUp: () => tunnel.current?.lift(0.1), ArrowDown: () => tunnel.current?.lift(-0.1) }[event.key];
    if (act) { event.preventDefault(); act(); }
  };

  return (
    <>
      <div ref={wrap} className={`stage tunnel-stage is-${ready ? 'ready' : 'waiting'}`}>
        <canvas ref={canvas} tabIndex={0} role="application" aria-label="A wind tunnel with my racing car in it. Lines of smoke bend around the car. Left and right arrows turn the car, up and down arrows move the smoke." onKeyDown={keys} />
      </div>
      <div className="tunnel-desk wrap">
        <div className="tunnel-words">
          <p><strong>Drag the car to turn it. Slide the red rake up or down to move the smoke.</strong> The air is real physics, worked out live on your device. Red smoke has been slowed down. Blue smoke is rushing.</p>
          <p aria-live="polite">{THINGS.find(([kind]) => kind === thing)![2]}</p>
        </div>
        <div className="tunnel-keys">
          <div className="switch" role="group" aria-label="What stands in the tunnel">
            {THINGS.map(([kind, label]) => <button key={kind} type="button" aria-pressed={thing === kind} onClick={() => { setThing(kind); tunnel.current?.put(kind); }}>{label}</button>)}
          </div>
          <div className="pair">
            <button type="button" className="button is-red" onClick={() => tunnel.current?.blow()}>Turn up the wind</button>
            <button type="button" className="button is-line is-light" aria-pressed={pressure} onClick={() => { setPressure(!pressure); tunnel.current?.paint(!pressure); }}>{pressure ? 'Hide the pressure' : 'Show the pressure'}</button>
          </div>
        </div>
      </div>
    </>
  );
}
