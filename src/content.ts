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
  { label: 'Work', href: '#work' },
  { label: 'Writing', href: '#writing' },
  { label: 'Experience', href: '#experience' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export const heroFigures = [
  { value: '500+', label: 'users on a Gulf marketplace I engineered alone, live in four months' },
  { value: '200+', label: 'monthly users on arcflow, the platform I founded' },
  { value: '999', label: 'pages across thirteen handbooks, measured in labs I ran' },
  { value: '7,000+', label: 'users on a stalled platform I took over and shipped' },
];

export type Floor = {
  level: string;
  name: string;
  tech: string;
  detail: string;
};

// Section A-A: Al Thakeel cut through every layer, top to foundation.
export const floors: Floor[] = [
  {
    level: '05',
    name: 'Interface',
    tech: 'Next.js · React · Arabic / English RTL',
    detail: 'Server-rendered listing pages for search visibility, search and filters, and a multi-step listing editor whose uploads show progress and retry on failure. A full Arabic interface with right-to-left layouts and GCC location, currency and phone rules.',
  },
  {
    level: '04',
    name: 'API',
    tech: 'NestJS modular monolith · Clerk',
    detail: '22 modules and 170 REST endpoints. Authentication through Clerk, access control in the API, and an error contract that the web forms map onto the right fields.',
  },
  {
    level: '03',
    name: 'Data',
    tech: 'PostgreSQL · TypeORM',
    detail: 'The rules that must never break live in the database: a GiST exclusion constraint makes double-booking impossible, and a message commits with its outbox row in one transaction.',
  },
  {
    level: '02',
    name: 'Delivery',
    tech: 'Amazon SQS · AppSync Events · S3',
    detail: 'A relay feeds Amazon SQS, workers publish realtime hints over IAM/SigV4 to per-user AppSync Events channels, and media uploads go straight to S3 through presigned POSTs.',
  },
  {
    level: '01',
    name: 'Foundation',
    tech: 'EC2 · Docker · Nginx · GitHub Actions · CloudWatch',
    detail: 'Exact-commit deploys gated on 365 automated tests, migrations before the API restarts, a running-image identity check and HTTPS health checks, with CloudWatch alarms watching the instance.',
  },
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

export const handbooks = [
  { title: 'Answer the Follow-up', slug: 'answer-the-follow-up' },
  { title: 'From Zero to Backend', slug: 'from-zero-to-backend' },
  { title: 'Every Hop', slug: 'every-hop' },
  { title: 'Postgres for Application Developers', slug: 'postgres' },
  { title: 'Caching, Properly', slug: 'caching' },
  { title: 'Queues, Streams and Events', slug: 'queues' },
  { title: 'Docker, Measured', slug: 'docker' },
  { title: 'Kubernetes, Observed', slug: 'kubernetes' },
  { title: 'Terraform, Planned', slug: 'terraform' },
  { title: 'VPC, Drawn', slug: 'vpc' },
  { title: 'HTTP and TLS, Traced', slug: 'http-tls' },
  { title: 'Node, Profiled', slug: 'node' },
  { title: 'System Design Under Pressure', slug: 'system-design' },
];

export type Role = {
  period: string;
  company: string;
  companyHref?: string;
  role: string;
  place?: string;
  points: string[];
  note?: string;
};

export const experience: Role[] = [
  {
    period: 'Jun 2026 to now',
    company: 'Aswad Labs',
    role: 'Product Engineer',
    place: 'Remote, Kuwait',
    points: ['Sole engineer for Al Thakeel, a bilingual heavy-equipment marketplace live at thakeelalarabia.com with 500+ users, built from first commit to production in four months.'],
  },
  {
    period: 'May 2026 to now',
    company: 'arcflow',
    companyHref: 'https://arcflow.me',
    role: 'Founder & Software Engineer',
    points: ['Founded and built the platform end to end: Next.js, NestJS, PostgreSQL with pgvector and a RAG feature on OpenAI. 200+ monthly users. Wrote and published 13 technical handbooks, 999 pages, with every measurement from labs I ran.'],
  },
  {
    period: 'Feb 2025 to May 2026',
    company: 'Septem Systems',
    role: 'Software Engineer',
    place: 'Lahore, hybrid',
    points: [
      'Kean OLT, a learning and testing platform with 7,000+ users. As Project Lead and Architecture Owner I took over a struggling project and brought it to production, owning frontend, backend and the production infrastructure; I set the multi-module NestJS and Next.js architecture and the GitLab CI/CD release pipelines, and coordinated backend, frontend and QA.',
      'BigScoots, a managed hosting platform. Designed a Cloudflare Workers API gateway for edge routing, caching and shared state, and engineered multi-tenant RBAC with team and collaborator permissions and OAuth 2.0 Authorization Code + PKCE across 5+ microservices.',
    ],
    note: 'Rising Star Award, 2025',
  },
  {
    period: 'Mar 2024 to Feb 2025',
    company: 'Innovent Tech Solutions',
    role: 'Software Engineer',
    place: 'Dubai, UAE',
    points: ['Built Innfini features used across the enterprise client base, including the Ministry of Interior (KSA) and RAK Ceramics: multi-tenant device management for the IoT platform and a dynamic form engine with 13+ configurable input types. Tuned MongoDB indexes and aggregation pipelines over collections holding millions of records.'],
  },
  {
    period: 'Oct 2023 to Mar 2024',
    company: 'Developers Core',
    role: 'Software Engineer Intern',
    place: 'Lahore',
    points: ['Built and integrated NestJS APIs with a Next.js frontend for Adboost-AI, owning routing, business logic and API design across campaign and analytics features.'],
  },
  {
    period: 'Jul to Sep 2023',
    company: 'Renesis Tech',
    role: 'Software Engineering Intern',
    points: ['Worked across APIs and product interfaces, leading integration work for a full-stack product.'],
  },
];

export const materials: [string, string][] = [
  ['Frontend', 'React, Next.js (SSR / ISR), TypeScript, JavaScript, Redux (RTK Query, Saga), RTL and bilingual UI'],
  ['Backend', 'Node.js, NestJS, Express, REST, OpenAPI / Swagger, Clerk, OAuth 2.0 with PKCE, RBAC'],
  ['Data & AI', 'PostgreSQL, TypeORM, MySQL, MongoDB, Redis, pgvector, RAG with OpenAI'],
  ['Cloud & delivery', 'AWS (EC2, S3, SQS, AppSync Events, IAM), Docker, Nginx, GitHub Actions, GitLab CI/CD, Vercel, Cloudflare Workers'],
  ['Testing', 'Jest, Supertest, Testcontainers'],
];

export const principles: [string, string, string][] = [
  ['01', 'Understand the system', 'The fastest implementation is useless when it solves the wrong boundary. I map the product, the data, the failure modes and the tradeoffs first.'],
  ['02', 'Use AI as leverage', 'Research, exploration, implementation and testing move faster. Architecture, judgment and accountability stay human.'],
  ['03', 'Ship the complete loop', 'A feature is not done at the pull request. It has to work for the user, fit the system and survive production.'],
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
