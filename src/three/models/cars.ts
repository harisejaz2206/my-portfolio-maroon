import { CatmullRomCurve3, Group, TubeGeometry, Vector3, type Material } from 'three';
import { decals } from '../decal';
import { C, ball, bar, box, cyl, group, loft, mat, mesh, part, plate, ring, turn } from '../kit';
import { wheel } from './machines';
import { person, sit } from './people';

const tube = (points: [number, number, number][], r: number, material: Material) => mesh(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 40, r, 10), material);

/** An open little jeep with a small Haris at the wheel. Faces +x. */
export class Jeep {
  root = part(); body = part(); wheels: Group[] = []; driver;
  constructor(colour: string = C.red) {
    const paint = mat(colour, 'paint'); const dark = mat(C.dark, 'paint'); const b = this.body;
    b.add(box(2.7, 0.5, 1.36, paint, 0, 0.72, 0, 0.16), box(0.92, 0.36, 1.28, paint, 0.88, 1.0, 0, 0.14), box(2.86, 0.16, 1.44, dark, 0, 0.5, 0, 0.06));
    b.add(box(1.5, 0.2, 1.02, dark, -0.42, 0.94, 0, 0.05), box(0.14, 0.62, 1.0, mat('#e0b070'), -0.56, 1.2, 0, 0.06), box(0.5, 0.14, 1.0, mat('#e0b070'), -0.28, 1.0, 0, 0.06));
    for (const z of [-0.56, 0.56]) b.add(bar([0.42, 1.1, z], [0.26, 1.72, z], 0.04, dark), turn(cyl(0.13, 0.13, 0.07, mat('#fff3c4', 'light'), 1.36, 0.98, z * 0.8, 20), 0, 0, Math.PI / 2), box(0.05, 0.12, 0.2, mat(C.red, 'light'), -1.36, 0.82, z * 0.85, 0.02));
    b.add(bar([0.26, 1.72, -0.56], [0.26, 1.72, 0.56], 0.04, dark), turn(box(0.03, 0.54, 1.06, mat('#cfe8ff', 'glass'), 0.34, 1.41, 0, 0.01), 0, 0, 0.25));
    b.add(tube([[-1.05, 0.95, -0.6], [-1.05, 1.75, -0.56], [-1.05, 1.9, 0], [-1.05, 1.75, 0.56], [-1.05, 0.95, 0.6]], 0.05, dark));
    for (let i = 0; i < 5; i += 1) b.add(box(0.05, 0.24, 0.07, dark, 1.35, 0.98, -0.26 + i * 0.13, 0.02));
    b.add(turn(ring(0.17, 0.028, dark, 0.2, 1.24, 0.28), 0, Math.PI / 2 - 0.3, 0));
    b.add(turn(cyl(0.34, 0.34, 0.2, mat(C.ink, 'rubber'), -1.46, 0.95, 0, 28), 0, 0, Math.PI / 2), turn(cyl(0.17, 0.17, 0.22, mat(C.cream, 'paint'), -1.47, 0.95, 0, 20), 0, 0, Math.PI / 2));
    // Everything from the other jobs rides along in the back
    b.add(box(0.36, 0.3, 0.4, mat(C.sky, 'paint'), -0.98, 1.16, -0.32, 0.05), box(0.34, 0.24, 0.36, mat('#c99a5e'), -0.98, 1.13, 0.2, 0.04));
    this.driver = person({ haris: true }); sit(this.driver); this.driver.root.scale.setScalar(0.98); this.driver.root.rotation.y = Math.PI / 2; this.driver.root.position.set(-0.26, 0.68, 0.28);
    this.driver.armL.rotation.x = -1.15; this.driver.armR.rotation.x = -1.15;
    b.add(this.driver.root); this.root.add(b);
    for (const x of [0.84, -0.86]) for (const z of [-0.7, 0.7]) { const w = wheel(0.4, 0.28, C.cream); w.position.set(x, 0.4, z); this.wheels.push(w); this.root.add(w); }
  }
  roll(distance: number) { this.wheels.forEach((w) => { w.rotation.z -= distance / 0.4; }); }
}

/** The driver's name as it runs along the side: red on navy, leaning forward. */
const NAME = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${h * 0.74}px "Paytone One", sans-serif`;
  const wide = ctx.measureText('Haris Ejaz').width; const k = Math.min(1, (w * 0.86) / wide);
  ctx.setTransform(k, 0, -0.14, k, w / 2 + h * 0.07, h * 0.5); ctx.fillText('Haris Ejaz', 0, 0);
};
/** A yellow sun with the race number across it. */
const SUN = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.47, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${h * 0.72}px "Paytone One", sans-serif`;
  ctx.setTransform(1, 0, -0.14, 1, w / 2 + h * 0.05, h * 0.53); ctx.fillText('22', 0, 0);
};

/** A single-seater in satin navy, red and yellow, as a nod to Red Bull Racing. The name and number are Haris's own; no team logos. Faces +x, sits on the ground. */
export class Racer {
  root = part(); body = part(); wheels: Group[] = []; flap = part(); light;
  constructor() {
    const navy = mat('#16245c', 'satin'); const red = mat(C.red, 'paint'); const yellow = mat(C.yellow, 'paint'); const carbon = mat('#17181f', 'paint'); const steel = mat('#dfe3ea', 'metal');
    const b = this.body;
    // Nose and tub, engine cover, sidepods
    b.add(loft([[2.72, 0.336, 0.283, 0.17, 2.8], [2.3, 0.4, 0.34, 0.22, 3], [1.6, 0.5, 0.48, 0.32, 3.2], [0.95, 0.57, 0.62, 0.42, 3.4], [0.62, 0.57, 0.68, 0.44, 3.4]], navy));
    b.add(loft([[3.0, 0.3, 0.17, 0.11, 2.6], [2.9, 0.31, 0.225, 0.135, 2.7], [2.72, 0.335, 0.285, 0.172, 2.8]], yellow));
    b.add(loft([[2.725, 0.336, 0.288, 0.175, 2.8], [2.66, 0.346, 0.299, 0.186, 2.85]], red));
    b.add(loft([[0.7, 0.5, 0.7, 0.36, 3.6], [0.1, 0.48, 0.74, 0.34, 3.6], [-0.5, 0.52, 0.72, 0.44, 3.2]], navy));
    const cover = loft([[-0.38, 0.74, 0.34, 0.62, 2.8], [-0.55, 0.8, 0.36, 0.72, 2.8], [-0.95, 0.74, 0.44, 0.74, 2.5], [-1.5, 0.62, 0.42, 0.6, 2.3], [-2.05, 0.5, 0.28, 0.36, 2.2], [-2.45, 0.44, 0.16, 0.2, 2.2]], navy);
    b.add(loft([[-0.33, 0.98, 0.25, 0.22, 2.6], [-0.42, 0.98, 0.27, 0.24, 2.6]], carbon));
    const fin = plate([[-2.3, 0.62], [-1.9, 1.0], [-1.0, 1.1], [-0.62, 1.12], [-0.8, 0.85]], 0.03, navy, 0.008);
    b.add(cover, fin, ...decals([cover, fin], -1.02, 0.78, 0.66, 0.56, SUN));
    for (const side of [-1, 1]) {
      const pod = loft([[0.62, 0.46, 0.3, 0.3, 3.4, 0.5 * side], [0.4, 0.46, 0.46, 0.36, 3.6, 0.54 * side], [-0.3, 0.43, 0.46, 0.34, 3.2, 0.52 * side], [-1.1, 0.33, 0.32, 0.22, 2.8, 0.42 * side], [-1.75, 0.25, 0.14, 0.12, 2.4, 0.3 * side]], navy); b.add(pod);
      b.add(loft([[0.66, 0.47, 0.25, 0.22, 3.4, 0.5 * side], [0.6, 0.47, 0.27, 0.25, 3.4, 0.5 * side]], carbon));
      if (side > 0) b.add(...decals([pod], -0.1, 0.45, 1.3, 0.32, NAME));
      b.add(box(0.05, 0.1, 0.2, carbon, 0.72, 0.83, 0.52 * side, 0.03), bar([0.7, 0.74, 0.3 * side], [0.72, 0.82, 0.46 * side], 0.014, carbon));
    }
    // Floor
    b.add(plate([[1.15, -0.3], [0.7, -0.78], [-1.35, -0.8], [-1.75, -0.52], [-2.25, -0.48], [-2.25, 0.48], [-1.75, 0.52], [-1.35, 0.8], [0.7, 0.78], [1.15, 0.3]], 0.05, carbon, 0.01)); const floor = b.children[b.children.length - 1]; floor.rotation.x = -Math.PI / 2; floor.position.y = 0.13;
    // Front wing
    const wing = (x: number, y: number, chord: number, angle: number, material: Material, w = 1.9) => { const m = loft([[-chord / 2, 0, 0.018, 0.012], [-chord * 0.2, 0.012, 0.05, 0.03], [chord * 0.3, 0.008, 0.045, 0.03], [chord / 2, 0, 0.02, 0.012]].map(([a, c]) => [a, c, w, 0.03, 8] as [number, number, number, number, number]), material); m.position.set(x, y, 0); m.rotation.z = angle; return m; };
    b.add(wing(2.92, 0.14, 0.34, -0.06, carbon), wing(2.74, 0.19, 0.22, -0.22, red), wing(2.6, 0.25, 0.18, -0.38, yellow, 1.84));
    for (const side of [-1, 1]) { const end = plate([[-0.34, 0], [0.26, 0], [0.24, 0.14], [-0.34, 0.25]], 0.035, navy, 0.01); end.position.set(2.8, 0.08, 0.94 * side); b.add(end); }
    for (const z of [-0.1, 0.1]) b.add(box(0.2, 0.15, 0.02, carbon, 2.84, 0.22, z, 0.008));
    // Rear wing with a flap that opens
    for (const side of [-1, 1]) { const end = plate([[-0.3, 0], [0.24, 0.06], [0.34, 0.62], [-0.28, 0.66], [-0.36, 0.3]], 0.035, navy, 0.01); end.position.set(-2.5, 0.42, 0.62 * side); b.add(end); }
    b.add(wing(-2.46, 0.86, 0.4, -0.12, carbon, 1.22), wing(-2.5, 0.52, 0.2, -0.1, carbon, 1.22));
    this.flap.add(wing(-0.1, 0, 0.24, 0, red, 1.2)); this.flap.position.set(-2.55, 1.0, 0); this.flap.rotation.z = -0.55; b.add(this.flap);
    b.add(bar([-2.1, 0.55, 0.08], [-2.44, 0.88, 0.08], 0.022, carbon), bar([-2.1, 0.55, -0.08], [-2.44, 0.88, -0.08], 0.022, carbon));
    this.light = box(0.05, 0.12, 0.09, mat('#ff2a1a', 'light'), -2.56, 0.36, 0, 0.02); this.light.userData.part = true; b.add(this.light);
    for (const z of [-0.14, 0, 0.14]) b.add(box(0.36, 0.2, 0.015, carbon, -2.3, 0.2, z * 2.2, 0.006));
    // Cockpit, driver, halo
    b.add(loft([[0.62, 0.78, 0.4, 0.05, 3], [0.3, 0.79, 0.5, 0.06, 3], [-0.12, 0.8, 0.5, 0.07, 3], [-0.34, 0.8, 0.44, 0.07, 3]], carbon), box(0.2, 0.3, 0.44, carbon, -0.3, 0.86, 0, 0.08));
    const helmet = group(ball(0.165, mat(C.butter, 'paint'), 0, 0, 0, 32), box(0.12, 0.09, 0.27, mat('#0c0d12', 'glass'), 0.1, 0.015, 0, 0.045), turn(ring(0.163, 0.018, red, 0, 0.035, 0), Math.PI / 2, 0.16, 0)); helmet.position.set(0.02, 0.9, 0); b.add(helmet);
    b.add(tube([[-0.42, 0.86, 0.29], [-0.1, 1.05, 0.31], [0.35, 1.08, 0.2], [0.52, 1.06, 0], [0.35, 1.08, -0.2], [-0.1, 1.05, -0.31], [-0.42, 0.86, -0.29]], 0.036, carbon), tube([[0.52, 1.06, 0], [0.62, 0.94, 0], [0.8, 0.76, 0]], 0.03, carbon));
    b.add(box(0.1, 0.05, 0.16, mat(C.yellow, 'paint'), -0.5, 1.2, 0, 0.02));
    // Suspension and wheels
    for (const [x, half, r, w] of [[1.92, 0.8, 0.37, 0.32], [-1.72, 0.77, 0.37, 0.42]] as const) for (const side of [-1, 1]) {
      for (const [dx, y0, y1] of [[0.3, 0.52, 0.5], [-0.28, 0.52, 0.5], [0.3, 0.32, 0.27], [-0.28, 0.32, 0.27]]) this.root.add(bar([x + dx, y0, 0.14 * side], [x, y1, (half - 0.1) * side], 0.017, carbon));
      this.root.add(bar([x + 0.05, 0.6, 0.16 * side], [x, 0.26, (half - 0.1) * side], 0.014, steel));
      const t = part(turn(cyl(r, r, w, mat('#1b1c22', 'rubber'), 0, 0, 0, 48), Math.PI / 2, 0, 0), turn(ring(r * 0.9, r * 0.1, mat('#1b1c22', 'rubber'), 0, 0, w * 0.47), 0, 0, 0), turn(ring(r * 0.9, r * 0.1, mat('#1b1c22', 'rubber'), 0, 0, -w * 0.47), 0, 0, 0), turn(cyl(r * 0.66, r * 0.66, w * 1.03, mat('#2c2e38', 'metal'), 0, 0, 0, 36), Math.PI / 2, 0, 0));
      for (const face of [-1, 1]) {
        t.add(ring(r * 0.8, 0.012, red, 0, 0, face * w * 0.505));
        for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2; const s = box(r * 0.5, 0.032, 0.02, steel, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, face * w * 0.52, 0.008); s.rotation.z = a; t.add(s); }
        t.add(turn(cyl(0.05, 0.05, 0.05, red, 0, 0, face * w * 0.53, 16), Math.PI / 2, 0, 0));
      }
      t.position.set(x, r, half * side); this.wheels.push(t); this.root.add(t);
    }
    this.root.add(b);
  }
  roll(distance: number) { this.wheels.forEach((w) => { w.rotation.z -= distance / 0.37; }); }
}
