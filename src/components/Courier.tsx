import { useEffect, useRef, useState } from 'react';
import type { CourierStep } from '../three/scenes/courier';
import { Stage, type StageHandle } from './Stage';

const load = () => import('../three/scenes/courier').then((m) => m.create);

const LINES: Record<CourierStep, string> = {
  idle: 'I have a message for a friend. Send it, then send another and lose the drone on the way.',
  write: 'I take the message to the post office. In the product, that is the database.',
  save: 'It is filed. From now on the message is safe, whatever happens next.',
  fly: 'A drone sets off, only to say: something is waiting for you.',
  told: 'My friend hears the bell and goes straight to collect it.',
  lost: 'The drone is down. Nobody heard the bell, and the message is still in its pigeonhole.',
  fetch: 'My friend collects the message from the post office itself.',
  done: 'Delivered.',
};

export function Courier() {
  const stage = useRef<StageHandle>(null);
  const [step, setStep] = useState<CourierStep>('idle');
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const hear = (event: Event) => setStep((event as CustomEvent<CourierStep>).detail);
    window.addEventListener('courier:step', hear);
    return () => window.removeEventListener('courier:step', hear);
  }, []);

  const send = (drop: boolean) => { setLost(drop); stage.current?.act('send', drop ? 1 : 0); };
  const busy = step !== 'idle' && step !== 'done';
  const line = step === 'done' && lost ? 'Delivered anyway. They check the post office on their usual round, so losing the drone cost a little time and no message.'
    : step === 'fetch' && lost ? 'My friend makes the usual round to the post office, bell or no bell.' : LINES[step];

  return (
    <div className="courier">
      <Stage load={load} handle={stage} className="courier-stage" poster="/images/scenes/courier.webp" label="A toy street: my house, a post office and a friend's house. A letter is filed at the post office while a drone flies ahead to ring the friend's bell." />
      <div className="courier-foot">
        <p aria-live="polite">{line}</p>
        <div className="pair">
          <button type="button" className="button is-ink" disabled={busy} onClick={() => send(false)}>Send a message</button>
          <button type="button" className="button is-line" disabled={busy} onClick={() => send(true)}>Send one and lose the drone</button>
        </div>
      </div>
    </div>
  );
}
