import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { handbooks } from '../content';
import { track } from '../lib/analytics';
import { Stage, type StageHandle } from './Stage';

const load = () => import('../three/scenes/books').then((m) => m.create);
const link = (slug: string) => `https://arcflow.me/handbooks/${slug}`;

export function Books() {
  const stage = useRef<StageHandle>(null);
  const [index, setIndex] = useState(0);
  const book = handbooks[index];

  useEffect(() => {
    const at = (event: Event) => setIndex((event as CustomEvent<number>).detail);
    const open = (event: Event) => { const { slug, title } = handbooks[(event as CustomEvent<number>).detail]; track('handbook_visit', { handbook: title }); window.open(link(slug), '_blank', 'noreferrer'); };
    window.addEventListener('books:at', at);
    window.addEventListener('books:open', open);
    return () => { window.removeEventListener('books:at', at); window.removeEventListener('books:open', open); };
  }, []);

  const go = (next: number) => { const to = Math.min(Math.max(next, 0), handbooks.length - 1); setIndex(to); stage.current?.act('to', to); };

  return (
    <div className="books" id="writing">
      <Stage load={load} handle={stage} className="books-stage" poster="/images/scenes/books.webp" label="Thirteen handbooks standing in an arc, with a small me reading on top of them." />
      <div className="books-foot wrap">
        <button type="button" className="round" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous handbook"><ArrowLeft aria-hidden="true" /></button>
        <div className="books-now" aria-live="polite">
          <h3>{book.title}</h3>
          <p>{book.hook}</p>
          <a className="button is-ink" href={link(book.slug)} target="_blank" rel="noreferrer" onClick={() => track('handbook_visit', { handbook: book.title })}>{index === 0 ? 'Read it free' : 'Open this handbook'}</a>
        </div>
        <button type="button" className="round" onClick={() => go(index + 1)} disabled={index === handbooks.length - 1} aria-label="Next handbook"><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
