import { useRef, useState, type PointerEvent } from 'react';

const DAYS = 14;
const taken = [{ start: 2, end: 5 }, { start: 9, end: 11 }];
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Drag your days onto days that are gone, and the database says no. */
export function Booking() {
  const track = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(6);
  const [length, setLength] = useState(3);
  const [drag, setDrag] = useState<number | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; from: number; to: number } | null>(null);
  const [bounce, setBounce] = useState(0);
  const from = useRef({ x: 0, start: 0 });

  const clash = (s: number, n: number) => taken.find((b) => s <= b.end && s + n - 1 >= b.start);

  const ask = (next: number, days = length) => {
    const s = clamp(next, 1, DAYS - days + 1);
    const ok = !clash(s, days);
    setSaid({ ok, from: s, to: s + days - 1 });
    if (ok) { setStart(s); setLength(days); } else setBounce((n) => n + 1);
  };

  const cell = () => (track.current ? track.current.clientWidth / DAYS : 60);
  const down = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    from.current = { x: event.clientX, start };
    setDrag(start);
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag === null) return;
    setDrag(clamp(from.current.start + (event.clientX - from.current.x) / cell(), 1, DAYS - length + 1));
  };
  const up = () => {
    if (drag === null) return;
    const next = Math.round(drag);
    setDrag(null);
    if (next !== start) ask(next);
  };

  const shown = drag ?? start;
  const over = drag !== null && Boolean(clash(Math.round(drag), length));
  const span = (a: number, b: number) => (a === b ? `Day ${a}` : `Days ${a} to ${b}`);

  return (
    <div className="booking">
      <div className="booking-track" ref={track}>
        {Array.from({ length: DAYS }, (_, i) => <span className="day" key={i}>{i + 1}</span>)}
        {taken.map((b) => <span className="block is-taken" key={b.start} style={{ left: `${((b.start - 1) / DAYS) * 100}%`, width: `${((b.end - b.start + 1) / DAYS) * 100}%` }}><span>Taken</span></span>)}
        <button
          type="button" key={bounce}
          className={`block is-mine${drag !== null ? ' is-held' : ''}${over ? ' is-over' : ''}${said && !said.ok && drag === null ? ' is-refused' : ''}`}
          style={{ left: `${((shown - 1) / DAYS) * 100}%`, width: `${(length / DAYS) * 100}%` }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
          onKeyDown={(event) => { if (event.key === 'ArrowLeft') { event.preventDefault(); ask(start - 1); } if (event.key === 'ArrowRight') { event.preventDefault(); ask(start + 1); } }}
          aria-label={`Your booking, ${span(start, start + length - 1)}. Press the left or right arrow key to move it.`}
        ><span>You</span></button>
      </div>
      <div className="booking-foot">
        <p aria-live="polite">
          {said === null && 'Drag your booking onto days that are already taken.'}
          {said?.ok && <><strong>Booked.</strong> {span(said.from, said.to)} were free, so the database keeps the row.</>}
          {said && !said.ok && <><strong>Refused.</strong> {span(said.from, said.to)} overlap someone else’s. PostgreSQL itself turns the booking away, so no bug in the app can let two people have the same machine.</>}
        </p>
        <div className="pair">
          <button type="button" className="chip" onClick={() => ask(start, Math.max(1, length - 1))} disabled={length === 1}>Fewer days</button>
          <button type="button" className="chip" onClick={() => ask(start, Math.min(6, length + 1))} disabled={length === 6}>More days</button>
        </div>
      </div>
    </div>
  );
}
