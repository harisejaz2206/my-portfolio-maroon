# Haris Ejaz | Portfolio

The engineering portfolio of Haris Ejaz, full-stack product engineer, at harisejaz.com.

## Art direction: Load-bearing

The site is drawn as an engineering drawing set. Warm drafting paper, ink, and one signal red taken from the Haris mark. Every section opens with a sheet title strip; hatched section cuts, dimension lines and title blocks carry the identity. Condensed Archivo states the fact, expanded light Archivo adds the afterthought, and IBM Plex Mono annotates.

The interactive pieces explain real engineering rather than decorate:

- **Section A–A** (`SectionDrawing`): Al Thakeel cut through every layer, from interface to foundation.
- **Booking constraint** (`BookingDemo`): try to double-book; PostgreSQL refuses.
- **One message, two paths** (`DeliveryDemo`): trace the transactional outbox, then drop the realtime hint and watch REST still deliver.
- **Release pipeline** and **readiness chart**: the deploy sequence and the Kubernetes probe measurement.

## Stack

- React 18 + TypeScript + Vite
- Hand-authored responsive CSS, no animation library
- Motion respects `prefers-reduced-motion`; every demo works by keyboard and announces its state

## Commands

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Content convention

All copy lives in `src/content.ts`. Every claim comes from the published résumé (`public/haris-ejaz-resume.pdf`) or earlier site copy; add nothing that is not in one of them. User-facing copy does not use em dashes.
