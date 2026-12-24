import { useEffect, useRef } from 'react';
import { stops } from '../content';
import { Stage, type StageHandle } from './Stage';

const load = () => import('../three/scenes/road').then((m) => m.create);
const ease = (t: number) => { const x = Math.min(Math.max(t, 0), 1); return x * x * (3 - 2 * x); };

/** The list is ordinary text; scrolling it drives the jeep behind it. */
export function Road() {
  const stage = useRef<StageHandle>(null);
  const focus = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const items = list.current?.children;
      if (!items?.length) return;
      const first = items[0].getBoundingClientRect();
      const at = (window.innerHeight / 2 - (first.top + first.height / 2)) / first.height;
      const whole = Math.floor(at);
      // Rest at each place, then drive on.
      stage.current?.act('at', Math.max(0, whole + ease((at - whole - 0.22) / 0.56)));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(read); };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    read();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
  }, []);

  return (
    <section className="road" id="experience" aria-labelledby="road-title">
      <div className="road-intro wrap">
        <h2 id="road-title">Come for a drive.</h2>
        <p>Every place I’ve worked, from today back to where it started. Keep scrolling and I’ll do the driving.</p>
      </div>
      <div className="road-track">
        <div className="road-view">
          <Stage load={load} handle={stage} focus={focus} className="road-stage" poster="/images/scenes/road.webp" label="A street with one building for each place I've worked. A red jeep, with a small me at the wheel, drives past them." />
          <div className="road-focus" ref={focus} aria-hidden="true" />
        </div>
        <ol ref={list}>
          {stops.map((stop) => (
            <li key={stop.place}>
              <article className="stop">
                <h3>{stop.href ? <a href={stop.href} target="_blank" rel="noreferrer">{stop.place}</a> : stop.place}</h3>
                <p className="stop-role"><strong>{stop.role}</strong>{stop.company && <> at {stop.company}</>}<br />{stop.period}</p>
                <p>{stop.copy}</p>
                {stop.note && <p className="stop-note">{stop.note}</p>}
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
