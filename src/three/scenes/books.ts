import { MeshPhysicalMaterial, MeshStandardMaterial, Scene, SRGBColorSpace, TextureLoader, Vector3, type Mesh } from 'three';
import type { World } from '../engine';
import { C, Spring, bake, box, canvasTexture, clamp, damp, group, mat, part } from '../kit';
import { person, sit } from '../models/people';
import { handbooks } from '../../content';

const W = 2.4; const H = 3; const D = 0.42;
const SPINES = [C.sky, C.ink, '#c8f135', C.ink, C.sky, C.ink, '#c8f135', C.ink, C.sky, C.ink, '#c8f135', C.sky, C.ink];

/** Thirteen real covers standing along an arc. Drag along it, or step with the buttons. */
export function create(): World {
  const scene = new Scene();
  const world = group(); scene.add(world);
  const loader = new TextureLoader();
  const pages = new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9 });

  const books = handbooks.map((book, i) => {
    const root = part();
    const cover = loader.load(`/images/handbooks/${book.slug}.webp`, (texture) => { texture.needsUpdate = true; });
    cover.colorSpace = SRGBColorSpace; cover.anisotropy = 16;
    const colour = SPINES[i % SPINES.length];
    const board = mat(colour, 'paint');
    const spineText = canvasTexture(660, 92, (ctx, w, h) => {
      ctx.fillStyle = colour; ctx.fillRect(0, 0, w, h); ctx.fillStyle = colour === '#c8f135' ? C.ink : C.cream; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      let size = 40; ctx.font = `${size}px "Paytone One"`; const wide = ctx.measureText(book.title).width; if (wide > w * 0.88) { size *= (w * 0.88) / wide; ctx.font = `${size}px "Paytone One"`; }
      ctx.fillText(book.title, w / 2, h * 0.54);
    });
    root.add(box(W - 0.09, H - 0.12, D - 0.1, pages, 0.02, H / 2, 0, 0.02), box(W, H, 0.055, board, 0, H / 2, D / 2 - 0.03, 0.02), box(W, H, 0.055, board, 0, H / 2, -D / 2 + 0.03, 0.02), box(0.07, H, D, board, -W / 2 + 0.03, H / 2, 0, 0.03));
    bake(root);
    const face = box(W - 0.03, H - 0.03, 0.012, mat(C.white), 0, H / 2, D / 2 + 0.002, 0) as Mesh;
    face.material = new MeshPhysicalMaterial({ map: cover, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
    const spine = box(H * 0.98, D * 0.98, 0.008, mat(C.white), -W / 2 - 0.006, H / 2, 0, 0) as Mesh;
    spine.material = new MeshStandardMaterial({ map: spineText, roughness: 0.5 }); spine.rotation.set(0, -Math.PI / 2, Math.PI / 2, 'YXZ');
    root.add(face, spine);
    world.add(root);
    return { root, lift: new Spring(0, 0, 130, 12), nod: new Spring(0, 0, 90, 8) };
  });

  const reader = person({ haris: true }); sit(reader); reader.root.scale.setScalar(1.15);
  reader.armL.rotation.x = -1.1; reader.armR.rotation.x = -1.1;
  const small = part(box(0.42, 0.05, 0.3, mat(C.sky, 'paint'), 0, 0, 0, 0.015), box(0.38, 0.04, 0.27, pages, 0, 0.03, 0, 0.01)); small.position.set(0, 0.62, 0.36); small.rotation.x = 0.5; reader.root.add(small);
  bake(reader.root); scene.add(reader.root);

  let index = 0; let shown = -5; let drag = 0; let start = 0; let moved = 0; let hover = -1; let grabbing = false;
  const tell = () => window.dispatchEvent(new CustomEvent<number>('books:at', { detail: index }));
  const go = (next: number) => { const to = clamp(Math.round(next), 0, books.length - 1); if (to !== index) { books[to].nod.v += 1.6; } index = to; tell(); };

  return {
    scene, mood: 'plain',
    view: { target: new Vector3(0, 1.72, 0), width: 13.6, height: 4.9, yaw: 0, pitch: 0.1, fov: 26, shadow: 11 },
    hot: (p) => !p.touch && Math.abs(p.ndc.y) < 0.8,
    down(p) { grabbing = Math.abs(p.ndc.y) < 0.85; drag = 0; moved = 0; start = index; return grabbing; },
    move(p, held) {
      if (held) { drag -= p.dx / 130; moved += Math.abs(p.dx); return; }
      hover = p.ndc.y > -0.75 && p.ndc.y < 0.8 ? nearest(p.ndc.x) : -1;
    },
    up(p) { grabbing = false; if (moved < 6) { const n = nearest(p.ndc.x); if (n === index) window.dispatchEvent(new CustomEvent('books:open', { detail: index })); else go(n); } else go(start + drag); drag = 0; },
    act(name, value) { if (name === 'to' && value !== undefined) go(value); },
    update(dt, time) {
      shown = damp(shown, grabbing ? clamp(start + drag, -0.4, books.length - 0.6) : index, grabbing ? 16 : 5.5, dt);
      if (grabbing && Math.round(clamp(start + drag, 0, books.length - 1)) !== index) { index = Math.round(clamp(start + drag, 0, books.length - 1)); tell(); }
      books.forEach(({ root, lift, nod }, i) => {
        const o = i - shown; const side = clamp(o, -1, 1); const far = Math.max(0, Math.abs(o) - 1);
        lift.to = i === hover && i !== index ? 0.22 : 0;
        // One faces you; its neighbours turn away and close up along the arc.
        root.position.set(side * 2.42 + Math.sign(o) * far * 1.02, lift.step(dt) + Math.max(0, 1 - Math.abs(o)) * 0.06, 1.5 * (1 - Math.abs(side)) - far * 0.42 - Math.abs(side) * 0.3);
        root.rotation.set(0, side * -1.02 + (i === index ? Math.sin(time * 0.8) * 0.05 + nod.step(dt) : 0), 0);
        root.visible = Math.abs(o) < 7.5;
      });
      const host = index < books.length - 1 ? index + 1 : index - 1; const target = books[host].root;
      const px = damp(reader.root.position.x, target.position.x, 7, dt); const jump = Math.min(1, Math.abs(px - target.position.x));
      reader.root.position.set(px, H - 0.5 + target.position.y + jump * 0.9, damp(reader.root.position.z, target.position.z, 7, dt));
      reader.root.rotation.y = damp(reader.root.rotation.y, target.rotation.y * 0.35, 5, dt);
      reader.legL.rotation.x = -1.42 + Math.sin(time * 2) * 0.12; reader.legR.rotation.x = -1.42 - Math.sin(time * 2) * 0.12;
    },
  };

  function nearest(ndcX: number) {
    let best = index; let least = 99;
    books.forEach(({ root }, i) => { if (!root.visible) return; const d = Math.abs(root.position.x - ndcX * 6.8 * aspect()); if (d < least) { least = d; best = i; } });
    return best;
  }
  function aspect() { const canvas = document.querySelector<HTMLCanvasElement>('[data-books] canvas, canvas'); return canvas ? Math.max(1, (canvas.clientWidth / canvas.clientHeight) * (4.9 / 13.6)) : 1; }
}
