# Haris Ejaz | Portfolio

The engineering portfolio of Haris Ejaz, full-stack product engineer, at harisejaz.com.

## Art direction: the building site

The page is one day, told in colour: a blue morning, a yellow noon, a red afternoon, a peach sunset, a dark track, a blue sky again and then night. Paytone One is the display face, Instrument Sans the text face. A small 3D Haris with glasses, beard and butter tee appears in every scene.

Each scene does one job, and most can be played with:

- **The name** (`scenes/site`): a crane sets the red dot on the i. Grab the ball and swing it at the letters. The same site comes back at night, finished, above the contact details.
- **The dig** (`scenes/dig`): take the excavator's bucket and fill the truck. Al Thakeel sells heavy equipment.
- **The booking** (`Booking`): drag a booking onto taken days and it is refused, as PostgreSQL refuses it.
- **The post office** (`scenes/courier`): lose the drone and the message still arrives, because it was kept first.
- **The handbooks** (`scenes/books`): thirteen real covers to flick through.
- **The drive** (`scenes/road`): scrolling drives a jeep past every workplace.
- **The race car** (`scenes/race`): an original car, not any team's livery.

## How the 3D works

- Everything is modelled in code with three.js; there are no model files to download.
- `src/three/engine.ts` keeps one WebGL renderer for the whole page. Each `Stage` draws its world and copies it to its own canvas, only while it is on screen.
- `src/three/kit.ts` holds the palette, materials and shape helpers. `models/` holds people, machines, letters, cars and places. `scenes/` puts them together.
- three.js loads after the page, and each scene loads just before it is seen.
- With `prefers-reduced-motion`, scenes settle at once and stay still. Without WebGL, `public/images/scenes/*.webp` is shown instead.

## Stack

- React 18, TypeScript, Vite, three.js
- Hand-written responsive CSS, no animation library

## Commands

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Content convention

All copy lives in `src/content.ts`. Every claim comes from the published résumé (`public/haris-ejaz-resume.pdf`) or earlier site copy; add nothing that is not in one of them. User-facing copy does not use em dashes.
