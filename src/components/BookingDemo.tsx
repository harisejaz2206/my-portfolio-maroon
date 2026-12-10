import { useState } from 'react';

const DAYS = 14;
const existing = [
  { label: 'A', start: 2, end: 5 },
  { label: 'B', start: 9, end: 11 },
];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// An illustrative calendar: try to book overlapping days and the database refuses.
export function BookingDemo() {
  const [start, setStart] = useState(6);
  const [length, setLength] = useState(3);
  const end = start + length - 1;
  const conflict = existing.find((booking) => start <= booking.end && end >= booking.start);

  const move = (delta: number) => setStart((value) => clamp(value + delta, 1, DAYS - length + 1));
  const resize = (delta: number) => {
    const next = clamp(length + delta, 1, 6);
    setLength(next);
    setStart((value) => clamp(value, 1, DAYS - next + 1));
  };

  const cellState = (day: number) => {
    const held = existing.find((booking) => day >= booking.start && day <= booking.end);
    const requested = day >= start && day <= end;
    if (held && requested) return 'clash';
    if (requested) return 'request';
    if (held) return 'held';
    return 'free';
  };

  return (
    <div className="demo booking-demo">
      <div className="demo-head">
        <span>TRY IT · ILLUSTRATIVE CALENDAR</span>
        <span>ONE PIECE OF EQUIPMENT · 14 DAYS</span>
      </div>
      <div className="booking-grid" role="img" aria-label={`Days ${start} to ${end} requested. Existing bookings: days 2 to 5 and 9 to 11.`}>
        {Array.from({ length: DAYS }, (_, index) => index + 1).map((day) => (
          <span key={day} className={`booking-cell is-${cellState(day)}`}>
            <small>{String(day).padStart(2, '0')}</small>
          </span>
        ))}
        {existing.map((booking) => (
          <span key={booking.label} className="booking-tag" style={{ gridColumn: `${booking.start} / ${booking.end + 1}`, gridRow: 2 }}>Booking {booking.label}</span>
        ))}
        <span className={`booking-tag is-request${conflict ? ' is-error' : ''}`} style={{ gridColumn: `${start} / ${end + 1}`, gridRow: 3 }}>Request</span>
      </div>
      <div className="booking-controls" role="group" aria-label="Move or resize the requested booking">
        <button type="button" onClick={() => move(-1)}>← Earlier</button>
        <button type="button" onClick={() => move(1)}>Later →</button>
        <button type="button" onClick={() => resize(-1)}>Shorter</button>
        <button type="button" onClick={() => resize(1)}>Longer</button>
      </div>
      <p className={`demo-status ${conflict ? 'is-error' : 'is-ok'}`} aria-live="polite">
        {conflict
          ? <><strong>Rejected by PostgreSQL.</strong> Days {start} to {end} overlap booking {conflict.label}. The insert never lands, whatever the application code did.</>
          : <><strong>Accepted.</strong> Days {start} to {end} overlap nothing, so the row commits.</>}
      </p>
      <pre className="demo-code" aria-label="Simplified shape of the constraint"><code>{`EXCLUDE USING gist (
  equipment_id WITH =,
  period       WITH &&
)`}</code></pre>
      <span className="demo-foot">Simplified shape of the constraint. Ranges that overlap (&amp;&amp;) on the same equipment cannot both exist.</span>
    </div>
  );
}
