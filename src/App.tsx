import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { Booking } from './components/Booking';
import { Books } from './components/Books';
import { Courier } from './components/Courier';
import { ImageDialog } from './components/ImageDialog';
import { Road } from './components/Road';
import { Stage, type StageHandle } from './components/Stage';
import { WindTunnel } from './components/WindTunnel';
import { arcflow, awards, contact, credential, decisions, education, materials, nav, principles, thakeel } from './content';
import { track } from './lib/analytics';
import type { Stage as Runner } from './three/engine';

const loadDay = () => import('./three/scenes/site').then((m) => () => m.createSite());
const loadNight = () => import('./three/scenes/site').then((m) => () => m.createSite(true));
const loadDig = () => import('./three/scenes/dig').then((m) => m.create);
const loadRace = () => import('./three/scenes/race').then((m) => m.create);

function External({ href, children, className, onClick }: { href: string; children: ReactNode; className?: string; onClick?: () => void }) {
  return <a className={className} href={href} target="_blank" rel="noreferrer" onClick={onClick}>{children}</a>;
}

function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', close);
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Haris Ejaz, back to top"><img src="/images/haris-mark/svg/mark-white-red.svg" alt="" width={40} height={40} /></a>
      <nav className="header-nav" aria-label="Primary">{nav.map((link) => <a key={link.href} href={link.href} className={link.label === 'arcflow' ? 'arcflow-name' : undefined}>{link.label}</a>)}</nav>
      <a className="button is-butter header-mail" href={`mailto:${contact.email}`} onClick={() => track('contact_click', { placement: 'header' })}>Email me</a>
      <button className="menu-button" type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu aria-hidden="true" /></button>
      {open && (
        <div className="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="menu-close" onClick={() => setOpen(false)} aria-label="Close menu" autoFocus><X aria-hidden="true" /></button>
          <nav aria-label="Mobile">{nav.map((link) => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</a>)}</nav>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </div>
      )}
    </header>
  );
}

/** The small tag that points at the red ball. It leaves once the ball has been used. */
function BallTag({ stage, runner, delay }: { stage: React.RefObject<StageHandle>; runner: Runner | null; delay: number }) {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (!runner) return;
    let timer = 0; let gone = false;
    const canvas = document.querySelectorAll<HTMLCanvasElement>('.site-stage canvas');
    void import('./three/models/letters').then(async ({ DOT }) => {
      const { Vector3 } = await import('three');
      const place = () => { if (!gone) setSpot(runner.project(new Vector3(DOT.x, DOT.y, 0))); };
      timer = window.setTimeout(place, delay);
      window.addEventListener('resize', place);
      cleanup = () => window.removeEventListener('resize', place);
    });
    let cleanup = () => {};
    const hide = () => setUsed(true);
    canvas.forEach((node) => node.addEventListener('pointerdown', hide));
    return () => { gone = true; window.clearTimeout(timer); cleanup(); canvas.forEach((node) => node.removeEventListener('pointerdown', hide)); };
  }, [runner, delay]);
  if (!spot) return null;
  return <button type="button" className={`ball-tag${used ? ' is-used' : ''}`} style={{ left: spot.x, top: spot.y } as CSSProperties} onClick={() => stage.current?.act('swing')}>{used ? 'Swing it again' : 'Grab the red ball'}</button>;
}

function Hero() {
  const stage = useRef<StageHandle>(null);
  const focus = useRef<HTMLDivElement>(null);
  const [runner, setRunner] = useState<Runner | null>(null);
  const ready = useCallback((next: Runner) => setRunner(next), []);
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <Stage load={loadDay} handle={stage} focus={focus} onReady={ready} className="site-stage" poster="/images/scenes/day.webp" label="The name Haris in giant letters on a building site. A crane lowers the red dot onto the i while a small me, on top of the H, waves it in.">
        <div className="site-focus" ref={focus} aria-hidden="true" />
        <BallTag stage={stage} runner={runner} delay={4300} />
      </Stage>
      <div className="hero-copy wrap">
        <h1 id="hero-title"><span className="visually-hidden">Haris Ejaz </span>builds the whole thing.</h1>
        <div className="hero-row">
          <p>I’m a product engineer in Lahore. I design the data, write the backend, craft the interface, and keep it all running on AWS.</p>
          <div className="pair">
            <a className="button is-butter" href="#project-al-thakeel">See what I’ve built</a>
            <External className="button is-line is-light" href={contact.resume} onClick={() => track('resume_open', { placement: 'hero' })}>Résumé</External>
          </div>
        </div>
      </div>
    </section>
  );
}

const more = [
  { title: 'Sellers keep editing. Buyers see only what was approved.', item: decisions.moderation },
  { title: 'Private files stay private, even on the way up.', item: decisions.media },
  { title: 'What goes live is exactly what was tested.', item: decisions.deploy },
];

function Thakeel() {
  const stage = useRef<StageHandle>(null);
  return (
    <section className="thakeel sheet" id="project-al-thakeel" aria-labelledby="thakeel-title">
      <div className="thakeel-top wrap">
        <h2 id="thakeel-title">Al Thakeel <span lang="ar" dir="rtl">الثقيل</span></h2>
        <div>
          <p className="lede">{thakeel.statement}</p>
          <p>In Kuwait and the Gulf, big machines changed hands through calls, WhatsApp and word of mouth. Now there is a marketplace for them, in Arabic and English: buying, renting, spare parts, workers and jobs.</p>
          <External className="link" href={thakeel.href} onClick={() => track('project_visit', { project: 'Al Thakeel' })}>Visit thakeelalarabia.com <ArrowUpRight size={18} aria-hidden="true" /></External>
        </div>
      </div>
      <Stage load={loadDig} handle={stage} className="dig-stage" poster="/images/scenes/dig.webp" label="A white excavator scoops sand from a heap and tips it into a red truck. You can drag its bucket.">
        <div className="dig-tip"><p><span className="for-mouse">Take the bucket and dig.</span><span className="for-touch">Hold the bucket and dig.</span> Three loads fill the truck.</p><button type="button" onClick={() => stage.current?.act('dig')}>Dig for me</button></div>
      </Stage>
      <div className="wrap">
        <p className="big-claim">I’m the only engineer on it. From the first commit to live in <mark>four months</mark>, now with <mark>500+ users</mark>, held up by <mark>365 automated tests</mark> and close to <mark>250 production pipeline runs</mark>.</p>

        <div className="puzzle">
          <div><h3>Two people want the same machine on the same days.</h3></div>
          <Booking />
        </div>

        <div className="puzzle is-wide">
          <div><h3>A notification gets lost. The message must not.</h3></div>
          <Courier />
          <ArchitectureDiagram />
        </div>

        <div className="more">
          <h3>Three more things I had to get right</h3>
          {more.map(({ title, item }) => (
            <details key={title}><summary>{title}</summary><div><p>{item.problem}</p><p>{item.decision}</p><p>{item.result}</p></div></details>
          ))}
          <details><summary>Everything that shipped, and what it’s built with</summary><div>{thakeel.shipped.map(([name, copy]) => <p key={name}><strong>{name}.</strong> {copy}</p>)}<p>{thakeel.scope}</p><p>{thakeel.stack}</p></div></details>
        </div>
      </div>
    </section>
  );
}

function Arcflow() {
  return (
    <section className="arcflow sheet" id="project-arcflow" aria-labelledby="arcflow-title">
      <div className="arcflow-top wrap">
        <h2 id="arcflow-title">arcflow</h2>
        <div>
          <p className="lede">I founded the place I wish I’d had for learning how software really works.</p>
          <p>200+ people use it every month. I built all of it alone, and wrote its thirteen handbooks: 999 pages, with every measurement taken from labs I ran myself.</p>
          <External className="link" href={arcflow.href} onClick={() => track('project_visit', { project: 'Arcflow' })}>Visit arcflow.me <ArrowUpRight size={18} aria-hidden="true" /></External>
        </div>
      </div>
      <Books />
      <div className="arcflow-site wrap">
        <External href={arcflow.href} className="shot" onClick={() => track('project_visit', { project: 'Arcflow', placement: 'screenshot' })}><img src="/images/arcflow-home.webp" alt="The arcflow home page: a crowd in Times Square, ten seconds before New Year" width={1800} height={1030} loading="lazy" decoding="async" /></External>
        <div>
          {arcflow.built.map(([title, copy]) => <p key={title}><strong>{title}.</strong> {copy}</p>)}
        </div>
      </div>
    </section>
  );
}

function Race() {
  const stage = useRef<StageHandle>(null);
  const [open, setOpen] = useState(false);
  // Browsers without WebGPU keep the car on its track.
  const [windy, setWindy] = useState(() => typeof navigator !== 'undefined' && Boolean(navigator.gpu));
  return (
    <section className="race sheet" aria-labelledby="race-title">
      <div className="race-top wrap">
        <h2 id="race-title">Then Red Bull Racing wrote back.</h2>
        <p>I shared a project online and it reached Ian Brunton, their Head of Software Engineering, who replied with direct feedback and an invitation to talk about an open role in Formula 1.</p>
      </div>
      {windy
        ? <WindTunnel onFail={() => setWindy(false)} />
        : <Stage load={loadRace} handle={stage} className="race-stage" poster="/images/scenes/race.webp" label="A blue and red single-seater racing car on a dark track. Drag to turn it." />}
      <div className="race-foot wrap">
        <blockquote><p>“You have some really sleek design concepts.”</p><footer>Ian Brunton, Red Bull Racing</footer></blockquote>
        <div className="pair">
          {!windy && <button type="button" className="button is-red" onClick={() => stage.current?.act('go')}>Floor it</button>}
          <button type="button" className="button is-line is-light" onClick={() => setOpen(true)}>Read the message</button>
        </div>
        {!windy && <p className="aside">The car is my own, painted as a nod to Red Bull. Drag it to look around.</p>}
      </div>
      <ImageDialog open={open} onClose={() => setOpen(false)} src="/images/ian-endorsement-dm.png" alt="LinkedIn message from Ian Brunton praising Haris's design concepts and mentioning an open role" label="Ian Brunton's message" />
    </section>
  );
}

function About() {
  return (
    <section className="about sheet" id="about" aria-labelledby="about-title">
      <div className="about-main wrap">
        <div className="about-copy">
          <h2 id="about-title">Curious enough to take it apart. Stubborn enough to put it back better.</h2>
          <p>I’m Haris. I care about the entire product: how it reads, how it moves, how its data flows, and what happens when something fails.</p>
          <p>I also write about distributed systems, AI engineering and backend architecture as <External href="https://www.instagram.com/harisejazzz/">@harisejazzz</External>.</p>
          <figure className="then"><img src="/images/haris-youngpic-2.jpg" alt="Haris as a child, looking to the side" width={1290} height={1177} loading="lazy" /><figcaption>The early build, before the bugs</figcaption></figure>
        </div>
        <img className="now" src="/images/haris-now.webp" alt="Haris Ejaz seen from below against a clear blue sky" width={1200} height={1600} loading="lazy" decoding="async" />
      </div>
      <div className="about-more wrap">
        <ol className="principles">{principles.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ol>
        <div className="records">
          <div>
            <h3>On paper</h3>
            <p><strong>{credential.title}</strong><br />{credential.issuer}</p>
            {education.map((item) => <p key={item.title}><strong>{item.title}</strong><br />{item.school}, {item.period}<br />{item.note.replace(' · ', ', ')}</p>)}
            {awards.map((award) => <p key={award}><strong>{award}</strong></p>)}
          </div>
          <div>
            <h3>In the toolbox</h3>
            {materials.map(([group, items]) => <p key={group}><strong>{group}</strong><br />{items}</p>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const stage = useRef<StageHandle>(null);
  const focus = useRef<HTMLDivElement>(null);
  return (
    <footer className="contact sheet" id="contact">
      <Stage load={loadNight} handle={stage} focus={focus} className="site-stage" poster="/images/scenes/night.webp" label="The same building site at night. The name is finished and lit, and a small me sits on the H with a laptop."><div className="site-focus" ref={focus} aria-hidden="true" /></Stage>
      <div className="contact-copy wrap">
        <h2>Let’s build something difficult.</h2>
        <p>I’m available for product engineering, backend and AWS work, full-time or by contract. Remote, or I’ll relocate.</p>
        <a className="contact-mail" href={`mailto:${contact.email}`} onClick={() => track('contact_click', { placement: 'footer' })}>{contact.email}</a>
        <nav aria-label="Elsewhere">{contact.links.map((link) => <External key={link.label} href={link.href}>{link.label}</External>)}<External href={contact.resume}>Résumé</External></nav>
        <small>© {new Date().getFullYear()} Haris Ejaz. Lahore, UTC+5, UAE resident.</small>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#project-al-thakeel">Skip to the work</a>
      <Header />
      <main>
        <Hero />
        <Thakeel />
        <Arcflow />
        <Road />
        <Race />
        <About />
      </main>
      <Contact />
    </>
  );
}
