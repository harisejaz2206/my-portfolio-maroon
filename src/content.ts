// Every fact on the site lives here. Sources: the previous site copy and the
// published résumé at /haris-ejaz-resume.pdf. Do not add a claim that is not
// in one of those. User-facing copy does not use em dashes.

export const contact = {
  email: 'harisejaz2206@gmail.com',
  resume: '/haris-ejaz-resume.pdf',
  links: [
    { label: 'GitHub', href: 'https://github.com/harisejaz2206' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/harisejaz22/' },
    { label: 'X', href: 'https://x.com/buildwithharis' },
    { label: 'Upwork', href: 'https://www.upwork.com/freelancers/harisejaz' },
    { label: 'Instagram', href: 'https://www.instagram.com/harisejazzz/' },
  ],
};

export const nav = [
  { label: 'Al Thakeel', href: '#project-al-thakeel' },
  { label: 'arcflow', href: '#project-arcflow' },
  { label: 'Where I’ve worked', href: '#experience' },
  { label: 'About', href: '#about' },
];

export const thakeel = {
  period: 'Jun 2026 to now',
  employer: 'Aswad Labs',
  role: 'Product Engineer, sole engineer',
  href: 'https://thakeelalarabia.com',
  statement: 'Heavy equipment. A lighter way to find it.',
  problem:
    'Heavy equipment in Kuwait and the Gulf moved through calls, WhatsApp and word of mouth: no listings, no accounts, no structured rentals. Al Thakeel gives sellers, renters and job seekers a bilingual marketplace made for the region, for equipment sales, rentals, spare parts, worker and business profiles, and jobs.',
  scope:
    'I am the sole engineer for the data model, the NestJS API, the Next.js web app and the AWS infrastructure. The mobile app is built separately on the same API.',
  shipped: [
    ['Publishing and moderation', 'Owner drafts, immutable submissions, admin review screens, discovery, pause, resume and expiry, with owner notifications on every decision.'],
    ['Rentals', 'Rental requests that cannot double-book, enforced by PostgreSQL itself.'],
    ['Hiring', 'Verified businesses post moderated jobs; employers shortlist, accept or reject applicants through signed résumé links.'],
    ['Messaging', 'Context-based messaging with durable notification feeds and a realtime hint pipeline.'],
  ] as [string, string][],
  figures: [
    { value: '500+', label: 'users' },
    { value: '4', label: 'months to production' },
    { value: '365', label: 'automated tests' },
    { value: '170', label: 'REST endpoints' },
    { value: '~250', label: 'production pipeline runs' },
  ],
  stack: 'Next.js · NestJS · PostgreSQL + TypeORM · Clerk · AWS EC2, S3, SQS, AppSync Events, CloudWatch · Docker · GitHub Actions',
};

export type Decision = {
  number: string;
  title: string;
  problem: string;
  decision: string;
  result: string;
};

export const decisions: Record<'booking' | 'moderation' | 'delivery' | 'media' | 'deploy', Decision> = {
  booking: {
    number: '01',
    title: 'Rental double-booking',
    problem: 'Two renters could try to book the same piece of equipment for overlapping dates.',
    decision: 'Enforce it in the database: row locks plus a PostgreSQL GiST exclusion constraint on the booking range.',
    result: 'Double-booking is structurally impossible, not just checked for in application code.',
  },
  moderation: {
    number: '02',
    title: 'Immutable moderation',
    problem: 'Public listings had to show vetted content while sellers kept editing drafts underneath.',
    decision: 'Versioned, immutable submission and moderation workflows across six domains. Public pages render only the approved version.',
    result: 'Moderators and sellers work on separate timelines without either side corrupting what is already live.',
  },
  delivery: {
    number: '03',
    title: 'Realtime delivery, one source of truth',
    problem: 'Messages and notifications had to feel live on the web and on a separately built mobile app, without a second system of record.',
    decision: 'A transactional outbox. A FOR UPDATE SKIP LOCKED relay feeds Amazon SQS; a long-polling worker publishes hints over IAM/SigV4 to per-user AppSync Events channels.',
    result: 'Designed and implemented end to end. REST stays authoritative and delivery is at-least-once: a dropped hint is caught on the next poll, never lost.',
  },
  media: {
    number: '04',
    title: 'Private media',
    problem: 'Listing photos and documents had to upload straight from the browser without exposing storage credentials, and be trustworthy once there.',
    decision: 'Presigned POST uploads direct to S3, verified server-side with HeadObject, served back through short-lived signed URLs.',
    result: 'No file ever transits the API server, and nothing is readable without a time-boxed signed URL.',
  },
  deploy: {
    number: '05',
    title: 'Deployment integrity on a single EC2 box',
    problem: 'A cost-conscious single-instance stack still had to deploy safely: migrations, image identity and health had to line up on every release.',
    decision: 'GitHub Actions runs lint and 365 automated tests, builds an image, then deploys that exact commit.',
    result: 'Close to 250 production pipeline runs across web and API, with migrations and code always matching what is live.',
  },
};

export const pipeline = [
  'Lint',
  '365 tests',
  'Image build',
  'Exact-commit deploy',
  'Migrations',
  'API restart',
  'Running-image check',
  'HTTPS health check',
];

export const arcflow = {
  period: 'May 2026 to now',
  role: 'Founder & Software Engineer',
  href: 'https://www.arcflow.me',
  statement: 'A place to understand the systems behind the software.',
  description:
    'I founded arcflow to make serious engineering concepts easier to understand. It is a structured learning platform for system design, distributed systems, backend architecture, AWS, scalability, reliability and AI engineering, taught from first principles.',
  built: [
    ['Built alone', 'Concept, product direction, learning and information architecture, UX, the Next.js frontend, the NestJS backend, PostgreSQL, the AI pipeline and the infrastructure.'],
    ['Retrieval, grounded', 'A RAG feature on pgvector and OpenAI, from the retrieval API through to the learning interface, grounding explanations in curated technical content.'],
    ['Run solo', 'Backend on AWS EC2 with Docker, frontend on Vercel, each with its own release workflow.'],
  ] as [string, string][],
  stack: 'Next.js · NestJS · PostgreSQL + pgvector · OpenAI (RAG) · Docker on EC2 · Vercel',
  users: '200+',
};

// Each hook is the line printed on that handbook's own cover.
export const handbooks = [
  { title: 'Answer the Follow-up', slug: 'answer-the-follow-up', hook: 'The first answer gets you to the follow-up. The follow-up decides the offer.' },
  { title: 'From Zero to Backend', slug: 'from-zero-to-backend', hook: 'Build a real API. Deploy it. Explain it like you own it.' },
  { title: 'Every Hop', slug: 'every-hop', hook: 'Every hop between git push and an HTTPS response.' },
  { title: 'Postgres for Application Developers', slug: 'postgres', hook: 'A migration that needs milliseconds made every API read wait 3 seconds.' },
  { title: 'Caching, Properly', slug: 'caching', hook: 'Your cache made it slower. 5,716 requests a second fell to 3,318.' },
  { title: 'Queues, Streams and Events', slug: 'queues', hook: '3 crashes. 3,889 payments handled twice.' },
  { title: 'Docker, Measured', slug: 'docker', hook: 'Same one-line change. A 9.9 s rebuild became 0.3 s.' },
  { title: 'Kubernetes, Observed', slug: 'kubernetes', hook: 'No readiness probe: 161 refused requests. With one: 0.' },
  { title: 'Terraform, Planned', slug: 'terraform', hook: 'Removed one customer. Deleted a different customer’s database.' },
  { title: 'VPC, Drawn', slug: 'vpc', hook: 'No timeout set. The connect waited 134 seconds.' },
  { title: 'HTTP and TLS, Traced', slug: 'http-tls', hook: 'New connection: 135 ms. Reused: 45 ms.' },
  { title: 'Node, Profiled', slug: 'node', hook: 'One 60 ms call. Everyone else’s p99 went from 21 to 372 ms.' },
  { title: 'System Design Under Pressure', slug: 'system-design', hook: 'Nine systems on the worst night of their year.' },
];

export type Stop = { place: string; company?: string; href?: string; role: string; period: string; copy: string; note?: string };

// The road, newest first. The order matches the places in src/three/scenes/road.ts.
export const stops: Stop[] = [
  { place: 'Al Thakeel', company: 'Aswad Labs', role: 'Product Engineer', period: 'Jun 2026 to now, remote for Kuwait', copy: 'The only engineer on the marketplace: its data, its backend, its website and its servers. From the first commit to a live product in four months.' },
  { place: 'arcflow', href: 'https://www.arcflow.me', role: 'Founder & Software Engineer', period: 'May 2026 to now', copy: 'A learning platform for how software really works, used by 200+ people a month. I built all of it, including an assistant that answers from the course material, and wrote its 13 handbooks.' },
  { place: 'Kean OLT', company: 'Septem Systems', role: 'Project Lead and Architecture Owner', period: 'Feb 2025 to May 2026, Lahore', copy: 'A learning and testing platform that was struggling. I took it over, set the architecture, coordinated backend, frontend and QA, and brought it to production for 7,000+ users.', note: 'Rising Star Award, 2025' },
  { place: 'BigScoots', company: 'Septem Systems', role: 'Software Engineer', period: 'Feb 2025 to May 2026, Lahore', copy: 'A managed hosting platform. I designed the gateway its requests pass through, on Cloudflare Workers, and the rules for who gets in: team permissions and secure sign-in across 5+ services.' },
  { place: 'Innfini', company: 'Innovent Tech Solutions', role: 'Software Engineer', period: 'Mar 2024 to Feb 2025, Dubai', copy: 'Connected devices for enterprise clients, including the Ministry of Interior (KSA) and RAK Ceramics. I built device management for many companies at once, a form builder with 13+ field types, and faster queries over millions of records.' },
  { place: 'Adboost-AI', company: 'Developers Core', role: 'Software Engineer Intern', period: 'Oct 2023 to Mar 2024, Lahore', copy: 'A tool for ad campaigns. I built the backend, joined it to the interface, and owned the logic behind campaigns and analytics.' },
  { place: 'Renesis Tech', role: 'Software Engineering Intern', period: 'Jul to Sep 2023', copy: 'Where it started: joining APIs to product screens, and leading the integration work for a full-stack product.' },
];

export const materials: [string, string][] = [
  ['Frontend', 'React, Next.js (SSR / ISR), TypeScript, JavaScript, Redux (RTK Query, Saga), RTL and bilingual UI'],
  ['Backend', 'Node.js, NestJS, Express, REST, OpenAPI / Swagger, Clerk, OAuth 2.0 with PKCE, RBAC'],
  ['Data & AI', 'PostgreSQL, TypeORM, MySQL, MongoDB, Redis, pgvector, RAG with OpenAI'],
  ['Cloud & delivery', 'AWS (EC2, S3, SQS, AppSync Events, IAM), Docker, Nginx, GitHub Actions, GitLab CI/CD, Vercel, Cloudflare Workers'],
  ['Testing', 'Jest, Supertest, Testcontainers'],
];

export const principles: [string, string][] = [
  ['Understand it first', 'The fastest code is useless when it solves the wrong problem. I map the product, the data and what can fail before I build.'],
  ['Use AI as leverage', 'Research, exploration, building and testing move faster. Architecture, judgment and accountability stay human.'],
  ['Finish the whole loop', 'A feature is not done at the pull request. It has to work for the user, fit the system and survive production.'],
];

export const education = [
  { period: '2024 to 2025', title: 'MS Project Management', school: 'University of Management and Technology', note: 'CGPA 3.71 · Rector’s Award' },
  { period: '2020 to 2024', title: 'BS Software Engineering', school: 'COMSATS University Islamabad', note: 'CGPA 3.56 · Silver Medalist' },
];

export const awards = ['Rising Star Award, Septem Systems (2025)', 'Third Place, Devathon by Devsinc'];

export const credential = {
  title: 'AWS Certified Solutions Architect – Associate',
  issuer: 'Amazon Web Services',
};
