import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { ArcflowMedia } from './components/ArcflowMedia';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { BookingDemo } from './components/BookingDemo';
import { Credential } from './components/Credential';
import { DeliveryDemo } from './components/DeliveryDemo';
import { ImageDialog } from './components/ImageDialog';
import { Reveal } from './components/MotionPrimitives';
import { ReadinessChart } from './components/ReadinessChart';
import { SectionDrawing } from './components/SectionDrawing';
import {
  arcflow, awards, contact, decisions, education, experience, handbooks, heroFigures,
  materials, nav, pipeline, principles, thakeel, type Decision,
} from './content';
import { track } from './lib/analytics';

function External({ href, children, className = '', onClick }: { href: string; children: ReactNode; className?: string; onClick?: () => void }) {
  return <a className={className || undefined} href={href} target="_blank" rel="noreferrer" onClick={onClick}>{children}</a>;
}

function SheetHead({ number, title, note, dark = false }: { number: string; title: string; note: string; dark?: boolean }) {
  return (
    <div className={`sheet-head${dark ? ' is-dark' : ''}`}>
      <span className="sheet-no">SHEET {number}</span>
      <span className="sheet-title">{title}</span>
      <span className="sheet-note">{note}</span>
    </div>
  );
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
      <a className="brand" href="#top" aria-label="Haris Ejaz, back to top">
        <img className="brand-mark" src="/images/haris-mark/svg/mark-black-red.svg" alt="" width={28} height={28} />
        <img className="brand-name" src="/images/haris-identity/web/haris-wordmark-compact.svg" alt="" width={70} height={23} />
      </a>
      <nav className="header-nav" aria-label="Primary">
        {nav.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
      </nav>
      <a className="header-cta" href={`mailto:${contact.email}`} onClick={() => track('contact_click', { placement: 'header' })}><span aria-hidden="true" />Available for select work</a>
      <button className="menu-button" type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>Menu</button>
      {open && (
        <div className="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-menu-top"><span>HARIS EJAZ · INDEX</span><button type="button" onClick={() => setOpen(false)} aria-label="Close menu" autoFocus><X /></button></div>
          <nav aria-label="Mobile">
            {nav.map((link, index) => <a key={link.href} href={link.href} onClick={() => setOpen(false)}><small>0{index + 1}</small>{link.label}</a>)}
          </nav>
          <a className="mobile-menu-mail" href={`mailto:${contact.email}`}>{contact.email}</a>
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="titleblock">
        <span><small>NAME</small>Haris Ejaz</span>
        <span><small>DISCIPLINE</small>Full-stack product engineering</span>
        <span><small>CREDENTIAL</small>AWS Certified Solutions Architect – Associate</span>
        <span><small>LOCATION</small>Lahore · UTC+5 · UAE resident</span>
      </div>
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="kicker">Haris Ejaz · Full-stack product engineer</p>
          <h1 id="hero-title"><span>Builds the</span> <span>whole thing<b className="stop">.</b></span></h1>
          <p className="hero-deck">I design the data model, write the API and the interface, and run what I ship on AWS. Sole engineer on a live Gulf marketplace. Founder of an engineering-education platform. Author of thirteen handbooks on how production systems behave.</p>
          <div className="hero-actions">
            <a className="button button-ink" href="#project-al-thakeel">See the flagship</a>
            <a className="button" href={`mailto:${contact.email}`} onClick={() => track('contact_click', { placement: 'hero' })}>Email me</a>
            <External className="text-link" href={contact.resume} onClick={() => track('resume_open', { placement: 'hero' })}>Résumé, PDF <ArrowUpRight size={16} aria-hidden="true" /></External>
          </div>
        </div>
        <SectionDrawing />
      </div>
      <dl className="hero-figures">
        {heroFigures.map((figure) => <div key={figure.value}><dt>{figure.value}</dt><dd>{figure.label}</dd></div>)}
      </dl>
    </section>
  );
}

function DecisionText({ item }: { item: Decision }) {
  return (
    <div className="decision-text">
      <span className="decision-no">DECISION {item.number}</span>
      <h4>{item.title}</h4>
      <dl>
        <div><dt>Problem</dt><dd>{item.problem}</dd></div>
        <div><dt>Decision</dt><dd>{item.decision}</dd></div>
        <div><dt>Result</dt><dd>{item.result}</dd></div>
      </dl>
    </div>
  );
}

function Thakeel() {
  return (
    <article className="case case-thakeel" id="project-al-thakeel" aria-labelledby="thakeel-title">
      <div className="case-rail"><span>CASE 01</span><span>{thakeel.employer}</span><span>{thakeel.period}</span><span>FLAGSHIP</span></div>
      <div className="case-title">
        <h3 id="thakeel-title">Al Thakeel</h3>
        <div className="thakeel-identity">
          <img src="/images/al-thakeel-logo.png" alt="Al Thakeel circular mark" width={72} height={72} loading="lazy" />
          <span lang="ar" dir="rtl">الثقيل</span>
          <small>Kuwait · Gulf<br />Arabic / English · RTL</small>
        </div>
      </div>
      <div className="case-intro">
        <p className="case-statement">{thakeel.statement}</p>
        <div className="case-copy">
          <p>{thakeel.problem}</p>
          <p className="case-scope">{thakeel.scope}</p>
          <External className="text-link" href={thakeel.href} onClick={() => track('project_visit', { project: 'Al Thakeel' })}>Visit thakeelalarabia.com <ArrowUpRight size={16} aria-hidden="true" /></External>
        </div>
      </div>
      <figure className="case-photo">
        <img src="/images/al-thakeel-industrial.jpg" alt="Heavy equipment at an industrial site" width={1774} height={887} loading="lazy" />
        <figcaption><span>HEAVY-EQUIPMENT MARKETPLACE</span><span>SALES · RENTALS · PARTS · HIRING</span></figcaption>
      </figure>
      <dl className="figures-row">
        {thakeel.figures.map((figure) => <div key={figure.label}><dt>{figure.value}</dt><dd>{figure.label}</dd></div>)}
      </dl>
      <div className="shipped">
        <h4 className="mono-label">What shipped</h4>
        <ul>{thakeel.shipped.map(([title, copy]) => <li key={title}><strong>{title}</strong><span>{copy}</span></li>)}</ul>
        <p className="stack-line"><span className="mono-label">Stack</span>{thakeel.stack}</p>
      </div>

      <div className="decisions">
        <h4 className="decisions-title">Five engineering decisions. <em>Two you can try.</em></h4>
        <div className="decision decision-with-demo">
          <DecisionText item={decisions.booking} />
          <BookingDemo />
        </div>
        <div className="decision decision-pair">
          <DecisionText item={decisions.moderation} />
          <DecisionText item={decisions.media} />
        </div>
        <div className="decision decision-with-demo">
          <DecisionText item={decisions.delivery} />
          <div className="delivery-stack">
            <DeliveryDemo />
            <ArchitectureDiagram />
          </div>
        </div>
        <div className="decision decision-pipeline">
          <DecisionText item={decisions.deploy} />
          <div className="pipeline">
            <div className="pipeline-dim" aria-hidden="true"><span>4–6 MIN CI CHECKS</span></div>
            <ol aria-label="Release pipeline">{pipeline.map((stage, index) => <li key={stage}><span>{String(index + 1).padStart(2, '0')}</span>{stage}</li>)}</ol>
            <p className="pipeline-foot">CI checks take 4 to 6 minutes. CloudWatch alarms watch the instance after every release.</p>
          </div>
        </div>
      </div>
    </article>
  );
}

function Arcflow() {
  return (
    <article className="case case-arcflow" id="project-arcflow" aria-labelledby="arcflow-title">
      <div className="case-rail is-dark"><span>CASE 02</span><span>{arcflow.role}</span><span>{arcflow.period}</span><span>FOUNDED</span></div>
      <div className="arcflow-grid">
        <div className="arcflow-copy">
          <h3 id="arcflow-title">arcflow</h3>
          <p className="case-statement">{arcflow.statement}</p>
          <p>{arcflow.description}</p>
          <ul className="arcflow-built">{arcflow.built.map(([title, copy]) => <li key={title}><strong>{title}</strong><span>{copy}</span></li>)}</ul>
          <div className="arcflow-meta">
            <div><span className="mono-label">Monthly users</span><strong>{arcflow.users}</strong></div>
            <div><span className="mono-label">Stack</span><p>{arcflow.stack}</p></div>
          </div>
          <External className="text-link" href={arcflow.href} onClick={() => track('project_visit', { project: 'Arcflow' })}>Visit arcflow.me <ArrowUpRight size={16} aria-hidden="true" /></External>
        </div>
        <div className="arcflow-media-wrap">
          <ArcflowMedia poster="/images/arcflow-architecture.png" mp4="/videos/arcflow-systems.mp4" webm={null} />
          <span className="media-caption">FROM ARCFLOW · THE COMPLETE MULTI-AZ PUBLIC WEB APP</span>
        </div>
      </div>
    </article>
  );
}

function Work() {
  return (
    <section id="work" className="work" aria-labelledby="work-title">
      <SheetHead number="02" title="Selected work" note="Two products, owned top to bottom" />
      <div className="work-intro">
        <h2 id="work-title">One engineered alone.<br /><em>One founded.</em></h2>
        <nav className="work-index" aria-label="Case studies">
          <a href="#project-al-thakeel"><span>01</span><strong>Al Thakeel</strong><em>Gulf heavy-equipment marketplace</em></a>
          <a href="#project-arcflow"><span>02</span><strong>arcflow</strong><em>Founder-led learning platform</em></a>
        </nav>
      </div>
      <Thakeel />
      <Arcflow />
    </section>
  );
}

function Writing() {
  return (
    <section id="writing" className="writing" aria-labelledby="writing-title">
      <SheetHead number="03" title="Writing" note="13 handbooks · 999 pages · lab-measured" />
      <div className="writing-intro">
        <h2 id="writing-title">Thirteen handbooks.<br /><em>Measured, not guessed.</em></h2>
        <p>I write the arcflow handbooks: practical references on how backend systems behave in production. Postgres, caching, queues, Docker, Kubernetes, Terraform, AWS networking, HTTP and TLS, Node.js and system design, explained with lab measurements, real incidents and interview questions.</p>
      </div>
      <div className="shelf" role="region" aria-label="Handbook covers, scroll sideways" tabIndex={0}>
        <ol>
          {handbooks.map((book, index) => (
            <li key={book.slug}>
              <External href={`https://arcflow.me/handbooks/${book.slug}`} onClick={() => track('handbook_visit', { handbook: book.title })}>
                <img src={`/images/handbooks/${book.slug}.webp`} alt={`Cover of ${book.title}`} width={600} height={750} loading="lazy" decoding="async" />
                <span><small>{String(index + 1).padStart(2, '0')}</small>{book.title}</span>
              </External>
            </li>
          ))}
        </ol>
      </div>
      <div className="writing-foot">
        <ReadinessChart />
        <div className="writing-links">
          <External className="button button-ink" href="https://arcflow.me/handbooks" onClick={() => track('handbooks_browse')}>Browse the handbooks</External>
          <External className="text-link" href="https://arcflow.me/handbooks/answer-the-follow-up" onClick={() => track('handbook_visit', { handbook: 'Answer the Follow-up', placement: 'free' })}>Free: Answer the Follow-up, a backend interview guide <ArrowUpRight size={16} aria-hidden="true" /></External>
        </div>
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <SheetHead number="04" title="Experience" note="Took over, shipped, owned" dark />
      <div className="experience-intro">
        <h2 id="experience-title">Build the product.<br /><em>Own the consequences.</em></h2>
        <div>
          <p>Full-time product engineering, a founder-led platform, and the systems work underneath: enterprise IoT, an edge gateway, multi-tenant access control, and a stalled build brought to production.</p>
          <External className="text-link" href={contact.resume} onClick={() => track('resume_open', { placement: 'experience' })}>View résumé <ArrowUpRight size={16} aria-hidden="true" /></External>
        </div>
      </div>
      <ol className="ledger">
        {experience.map((item) => (
          <li key={`${item.company}-${item.role}`}>
            <span className="ledger-period">{item.period}</span>
            <div className="ledger-who">
              <h3>{item.companyHref ? <External href={item.companyHref}>{item.company} ↗</External> : item.company}</h3>
              <p>{item.role}{item.place ? ` · ${item.place}` : ''}</p>
              {item.note && <span className="ledger-note">{item.note}</span>}
            </div>
            <div className="ledger-copy">{item.points.map((point) => <p key={point.slice(0, 24)}>{point}</p>)}</div>
          </li>
        ))}
      </ol>
      <div className="materials">
        <h3 className="mono-label">Schedule of materials</h3>
        <table>
          <tbody>{materials.map(([group, items]) => <tr key={group}><th scope="row">{group}</th><td>{items}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function Endorsement() {
  const [open, setOpen] = useState(false);
  return (
    <section className="endorsement" aria-labelledby="endorsement-title">
      <SheetHead number="05" title="A good day online" note="Field note" />
      <div className="endorsement-grid">
        <div>
          <h2 id="endorsement-title">A project I shared online reached <em>Red Bull Racing.</em></h2>
          <p>Ian Brunton replied with direct feedback and an invitation to discuss an open engineering role in Formula 1.</p>
          <blockquote>
            <p>“You have some really sleek design concepts.”</p>
            <footer>Ian Brunton · Head of Software Engineering · Red Bull Racing</footer>
          </blockquote>
        </div>
        <button type="button" className="message-artifact" onClick={() => setOpen(true)} aria-label="Open Ian Brunton's message">
          <img src="/images/ian-endorsement-dm.png" alt="LinkedIn message from Ian Brunton praising Haris's design concepts" width={1384} height={1158} loading="lazy" />
          <span>READ THE MESSAGE ↗</span>
        </button>
      </div>
      <ImageDialog open={open} onClose={() => setOpen(false)} src="/images/ian-endorsement-dm.png" alt="LinkedIn message from Ian Brunton" label="Ian Brunton's message" />
    </section>
  );
}

function Principles() {
  return (
    <section className="principles" aria-labelledby="principles-title">
      <SheetHead number="06" title="How I work" note="Fundamentals first, AI in the loop" />
      <h2 id="principles-title">Fundamentals first. <em>AI in the loop.</em></h2>
      <ol>
        {principles.map(([number, title, copy], index) => (
          <li key={number}>
            <Reveal delay={index * 0.06}><span>{number}</span><h3>{title}</h3><p>{copy}</p></Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <SheetHead number="07" title="About, briefly" note="Then and now" />
      <div className="about-grid">
        <div className="about-photos">
          <figure className="photo-now"><img src="/images/IMG_6997-portfolio.jpg" alt="Low-angle portrait of Haris Ejaz beneath a vivid blue sky" loading="lazy" /><figcaption>NOW · LAHORE</figcaption></figure>
          <figure className="photo-then"><img src="/images/haris-youngpic-2.jpg" alt="Haris as a child, looking to the side" width={1290} height={1177} loading="lazy" /><figcaption>THE EARLY BUILD, BEFORE THE BUGS</figcaption></figure>
        </div>
        <div className="about-copy">
          <h2 id="about-title">Curious enough to take it apart. <em>Stubborn enough to put it back better.</em></h2>
          <p>I’m Haris, a product engineer in Lahore. I care about the entire product: how it reads, how it moves, how its data flows, and what happens when something fails.</p>
          <p>Alongside Al Thakeel at Aswad Labs, I’m building <External href="https://arcflow.me" onClick={() => track('project_visit', { project: 'Arcflow', placement: 'about' })}>arcflow</External>, the learning platform I wish had existed when I started understanding complex systems. I also write about distributed systems, AI engineering and backend architecture as <External href="https://www.instagram.com/harisejazzz/">@harisejazzz</External>.</p>
          <Credential />
          <div className="about-records">
            <div>
              <h3 className="mono-label">Education</h3>
              {education.map((item) => <p key={item.title}><strong>{item.title}</strong>{item.school}<span>{item.period} · {item.note}</span></p>)}
            </div>
            <div>
              <h3 className="mono-label">Recognition</h3>
              {awards.map((award) => <p key={award}><strong>{award}</strong></p>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <footer id="contact" className="contact">
      <SheetHead number="08" title="Available for select work" note="Remote or relocation" dark />
      <div className="contact-main">
        <p className="contact-lede">Available for product engineering, backend and AWS work, full-time or by contract. Open to remote roles and to relocation.</p>
        <h2>Let’s build<br /><em>something difficult.</em></h2>
        <a className="contact-email" href={`mailto:${contact.email}`} onClick={() => track('contact_click', { placement: 'footer' })}><span>{contact.email}</span><ArrowUpRight aria-hidden="true" /></a>
      </div>
      <div className="contact-meta">
        <p>HARIS EJAZ © {new Date().getFullYear()}</p>
        <div className="contact-links">
          {contact.links.map((link) => <External key={link.label} href={link.href}>{link.label} ↗</External>)}
          <External href={contact.resume}>Résumé ↗</External>
        </div>
        <p>LAHORE / PK · UTC+5<br />UAE RESIDENT · RELOCATION OK</p>
      </div>
    </footer>
  );
}

function App() {
  return (
    <>
      <a className="skip-link" href="#work">Skip to the work</a>
      <Header />
      <main>
        <Hero />
        <Work />
        <Writing />
        <Experience />
        <Endorsement />
        <Principles />
        <About />
      </main>
      <Contact />
    </>
  );
}

export default App;
