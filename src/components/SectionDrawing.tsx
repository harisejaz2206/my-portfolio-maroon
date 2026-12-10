import { useId, useState } from 'react';
import { floors } from '../content';

// Section A-A: the product drawn as a building cut through every floor.
// One red line, the request, drops through all of them.
export function SectionDrawing() {
  const [active, setActive] = useState(2);
  const id = useId();
  const floor = floors[active];

  return (
    <figure className="section-drawing" aria-labelledby={`${id}-cap`}>
      <div className="drawing-head">
        <span>SECTION A–A</span>
        <span>AL THAKEEL · CUT THROUGH EVERY LAYER</span>
        <span>NTS</span>
      </div>
      <div className="drawing-body">
        <div className="drawing-request" aria-hidden="true"><i /></div>
        <ol className="floors" aria-label="Layers of Al Thakeel, select one for detail">
          {floors.map((item, index) => (
            <li key={item.level}>
              <button
                type="button"
                className="floor"
                aria-pressed={index === active}
                aria-controls={`${id}-detail`}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                <span className="floor-level">L{item.level}</span>
                <span className="floor-slab" aria-hidden="true" />
                <span className="floor-name">{item.name}</span>
                <span className="floor-tech">{item.tech}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="drawing-dimension" aria-hidden="true"><span>ONE ENGINEER</span></div>
      </div>
      <div className="drawing-callout" id={`${id}-detail`} aria-live="polite">
        <span>L{floor.level} · {floor.name.toUpperCase()}</span>
        <p>{floor.detail}</p>
      </div>
      <figcaption id={`${id}-cap`} className="visually-hidden">
        A cross-section of the Al Thakeel marketplace from the interface down to the infrastructure. Haris built every layer.
      </figcaption>
    </figure>
  );
}
