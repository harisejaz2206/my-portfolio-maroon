import { InstancedMesh, BoxGeometry, CapsuleGeometry, Color, Group, Matrix4, MeshStandardMaterial, Object3D, Quaternion, SphereGeometry, Vector3 } from 'three';
import { C, Spring, at, bake, ball, bar, box, canvasTexture, clamp, cyl, damp, easeOutBack, group, lerp, mat, mesh, part, plate, ring, seeded, sign, smooth, turn } from '../kit';
import { Excavator } from './machines';
import { person } from './people';
import { barrier, bricks, cone, palm, scaffold, tree } from './props';
import { Jeep } from './cars';

/** A stop on the road. `on` runs from 0 to 1 as the car pulls up, and the place comes to life. */
export type Place = { root: Group; update(on: number, dt: number, time: number): void; poke(): void };

const windows = (w: number, h: number, cols: number, rows: number, x: number, y: number, z: number, frame: string = C.white, lit = false) => {
  const made = group(); const cw = w / cols; const ch = h / rows;
  for (let i = 0; i < cols; i += 1) for (let j = 0; j < rows; j += 1) made.add(box(cw * 0.78, ch * 0.76, 0.06, mat(frame), x - w / 2 + cw * (i + 0.5), y + ch * (j + 0.5), z, 0.03), box(cw * 0.64, ch * 0.62, 0.08, lit ? mat('#ffe9a8', 'light') : mat('#bfe0ff', 'glass'), x - w / 2 + cw * (i + 0.5), y + ch * (j + 0.5), z, 0.02));
  return made;
};
const slab = (w: number, d: number, colour = '#f6ddc4') => box(w, 0.14, d, mat(colour), 0, 0.07, 0, 0.06);

// ---------- Aswad Labs: the equipment yard for Al Thakeel, with the Kuwait Towers behind ----------
export function yard(): Place {
  const root = part(); root.add(slab(11, 6.4, '#f2cf8c'));
  const tile = mat('#2f8fb8', 'paint'); const concrete = mat(C.cream);
  const tower = (h: number, balls: [number, number][]) => { const t = group(cyl(0.07, 0.44, h, concrete, 0, h / 2, 0, 28)); for (const [y, r] of balls) { t.add(ball(r, tile, 0, y, 0, 40), turn(ring(r * 1.005, 0.035, concrete, 0, y, 0), Math.PI / 2, 0, 0)); } return t; };
  root.add(at(tower(7.9, [[3.7, 1.05], [5.7, 0.55]]), 3.3, 0.1, -2.6), at(tower(6.3, [[3.0, 0.82]]), 5, 0.1, -1.7), at(tower(5.3, []), 1.8, 0.1, -2.0));
  root.add(at(palm(3.4, 2), -5.1, 0.1, 0.6), at(palm(2.7, 6), 0.4, 0.1, -2.6, 1));
  for (let i = 0; i < 9; i += 1) root.add(box(0.07, 0.8, 0.07, mat(C.white), -5 + i * 1.25, 0.5, -2.95, 0.02));
  root.add(box(10.1, 0.07, 0.05, mat(C.white), 0, 0.82, -2.95, 0.02), box(10.1, 0.07, 0.05, mat(C.white), 0, 0.52, -2.95, 0.02));
  for (const x of [-4.4, -1.5]) root.add(cyl(0.07, 0.07, 3.2, mat(C.dark), x, 1.6, -2.4, 14));
  root.add(at(sign('AL THAKEEL', 3.4, 0.74, C.ink, C.yellow), -2.95, 2.95, -2.3));
  const machine = new Excavator(C.yellow); machine.root.scale.setScalar(0.74); at(machine.root, -1.3, 0.12, 0.2, -0.22); root.add(machine.root);
  root.add(at(cone(), 1.9, 0.14, 2.4), at(cone(), -4.6, 0.14, 2.3), at(barrier(), 4, 0.14, 2.3, -0.2));
  const crew = person({ shirt: C.sky, vest: true }); at(crew.root, 2.9, 0.14, 1.1, -0.5); crew.root.scale.setScalar(1.05); root.add(crew.root);
  bake(root); const kick = new Spring(0, 0, 40, 5);
  return { root, poke() { kick.v = 7; }, update(on, dt, t) { const k = kick.step(dt); machine.reach(lerp(3.4, 4.9, on) + Math.sin(t * 0.9) * 0.35 * on, lerp(1.3, 3.9, on) + Math.sin(t * 0.7) * 0.5 * on + k, lerp(-0.2, -1.1, on) + Math.sin(t * 1.3) * 0.4 * on); machine.upper.rotation.y = lerp(0, 0.34, on) + Math.sin(t * 0.5) * 0.16 * on; machine.beacon.visible = Math.sin(t * 8) > 0; crew.armR.rotation.z = 0.12 + on * (2.4 + Math.sin(t * 7) * 0.3); } };
}

// ---------- arcflow: a library whose roof is an open book ----------
export function library(): Place {
  const root = part(); root.add(slab(9.6, 6));
  root.add(box(7.2, 3.3, 3.6, mat(C.cream), 0, 1.78, -0.6, 0.1), box(7.6, 0.26, 4, mat(C.red, 'paint'), 0, 3.5, -0.6, 0.08), box(7.4, 0.3, 3.8, mat(C.red, 'paint'), 0, 0.28, -0.6, 0.06));
  root.add(at(sign('arcflow', 3.6, 0.86, C.red, C.cream, { size: 0.86 }), 0, 2.86, 1.23));
  const shades = [C.red, C.sky, C.ink, '#c8f135', C.cream, C.yellow]; const random = seeded(9);
  for (const x of [-2.3, 2.3]) {
    root.add(box(2, 1.5, 0.1, mat('#6e4021'), x, 1.34, 1.2, 0.03), box(1.84, 1.34, 0.06, mat('#3c2210'), x, 1.34, 1.24, 0.02));
    for (let row = 0; row < 2; row += 1) { root.add(box(1.86, 0.06, 0.2, mat('#8a5330'), x, 0.7 + row * 0.66, 1.28, 0.01)); let bx = -0.86; while (bx < 0.8) { const w = 0.09 + random() * 0.09; const h = 0.4 + random() * 0.16; root.add(box(w * 0.92, h, 0.16, mat(shades[Math.floor(random() * 6)], 'paint'), x + bx + w / 2, 0.73 + row * 0.66 + h / 2, 1.29, 0.012)); bx += w; } }
  }
  root.add(box(1.1, 1.9, 0.12, mat(C.ink, 'paint'), 0, 1.36, 1.2, 0.04), box(0.86, 1.4, 0.14, mat('#ffe9a8', 'light'), 0, 1.4, 1.2, 0.03));
  const covers: Group[] = []; const leaves: Group[] = []; const book = part(); book.position.set(0, 3.72, -0.6);
  for (const side of [-1, 1]) { const c = part(box(3, 0.14, 3.4, mat(C.sky, 'paint'), 1.5 * side, 0, 0, 0.05), box(2.84, 0.26, 3.2, mat('#fffaf0'), 1.44 * side, 0.18, 0, 0.05)); for (let i = 0; i < 6; i += 1) c.add(box(1.9 - (i % 3) * 0.3, 0.012, 0.09, mat('#b7b2a6'), 1.42 * side, 0.318, -1.1 + i * 0.42, 0)); covers.push(c); book.add(c); }
  for (let i = 0; i < 3; i += 1) { const leaf = part(box(2.7, 0.03, 3.05, mat('#fff6e2'), 1.36, 0, 0, 0.012)); leaf.position.y = 0.26; leaves.push(leaf); book.add(leaf); }
  root.add(book, at(tree(1.15, 4), -4.2, 0.1, 1.2), at(tree(0.95, 8, '#3f9b5e'), 4.2, 0.1, 1.5));
  const reader = person({ shirt: C.red, hat: null }); at(reader.root, -1.1, 0.14, 2.3, 0.3); const pal = person({ shirt: '#2f9e62', hat: null, skin: '#8d5a3b' }); at(pal.root, 1.3, 0.14, 2.2, -0.4); root.add(reader.root, pal.root);
  bake(root); const kick = new Spring(0, 0, 60, 5);
  return { root, poke() { kick.v = 6; }, update(on, dt, t) { const open = easeOutBack(on); const k = kick.step(dt); const lift = lerp(1.46, 0.2, open); covers[0].rotation.z = -lift; covers[1].rotation.z = lift; book.position.y = 3.76 + on * 0.62 + Math.sin(t * 1.4) * 0.07 * on + k * 0.4; book.rotation.x = 0.34 * on; book.rotation.y = Math.sin(t * 0.6) * 0.07 * on; leaves.forEach((leaf, i) => { const p = ((t * 0.32 + i / 3) % 1); leaf.rotation.z = lerp(1.5, lift + smooth(p) * (Math.PI - lift * 2), on); leaf.visible = on > 0.3; }); reader.armR.rotation.z = 0.12 + on * (2.3 + Math.sin(t * 6) * 0.3); } };
}

// ---------- Septem Systems, Kean OLT: a stalled school finished, and full ----------
export function school(): Place {
  const root = part(); root.add(slab(11.4, 7.2));
  const wall = mat('#ffd36b'); const trim = mat(C.white);
  root.add(box(6.6, 1.9, 3, wall, 0, 1.08, -1.4, 0.06), box(6.9, 0.16, 3.3, trim, 0, 2.05, -1.4, 0.04), windows(2.4, 1.2, 3, 1, -1.95, 0.62, 0.12), windows(2.4, 1.2, 3, 1, 1.95, 0.62, 0.12), box(1.1, 1.5, 0.12, mat(C.sky, 'paint'), 0, 0.88, 0.12, 0.04), box(1.6, 0.14, 0.7, trim, 0, 1.76, 0.4, 0.04));
  const floors: Group[] = [];
  for (let f = 0; f < 2; f += 1) { const x = part(box(6.6, 1.6, 3, wall, 0, 0.8, -1.4, 0.06), box(6.9, 0.16, 3.3, trim, 0, 1.66, -1.4, 0.04), windows(6, 1.1, 7, 1, 0, 0.24, 0.12)); floors.push(x); root.add(x); }
  const top = part(plate([[-1.5, 0], [1.5, 0], [0, 1.05]], 1.1, mat(C.red, 'paint'), 0.05)); top.children[0].position.z = -0.4; top.add(at(sign('KEAN OLT', 3, 0.62, C.white, C.ink), 0, -0.42, 0.18)); floors.push(top); root.add(top);
  const flag = part(); flag.add(bar([0, 0, 0], [0, 1.7, 0], 0.035, mat(C.dark))); const cloth = part(box(0.9, 0.5, 0.03, mat(C.sky), 0.47, 0, 0, 0.01)); cloth.position.set(0, 1.42, 0); flag.add(cloth); top.add(flag); flag.position.set(0, 1, -0.4);
  root.add(at(bricks(3), 4.8, 0.12, -1.6, 0.2), at(tree(1.2, 3), -4.9, 0.1, -1.4), at(tree(1, 12, '#3f9b5e'), -4.4, 0.1, 0.6));
  const rig = part(at(scaffold(6.9, 2, 0.6, 2.4), 0, 0.12, 0.75)); root.add(rig);
  bake(root);
  // The students who could finally sit their tests
  const COUNT = 96; const bodies = new InstancedMesh(new CapsuleGeometry(0.13, 0.26, 6, 12), new MeshStandardMaterial({ roughness: 0.75 }), COUNT); const heads = new InstancedMesh(new SphereGeometry(0.15, 18, 14), new MeshStandardMaterial({ roughness: 0.7 }), COUNT);
  const random = seeded(21); const shirts = [C.sky, C.red, C.white, '#2f9e62', C.ink, C.pink]; const skins = ['#c98f66', '#e0ac82', '#8d5a3b', '#f0c19a'];
  const crowd = Array.from({ length: COUNT }, (_, i) => { const c = i % 16; const r = Math.floor(i / 16); bodies.setColorAt(i, new Color(shirts[Math.floor(random() * 6)])); heads.setColorAt(i, new Color(skins[Math.floor(random() * 4)])); return { x: -4.4 + c * 0.585 + (random() - 0.5) * 0.24, z: 0.62 + r * 0.46 + (random() - 0.5) * 0.18, d: random() * 0.5, s: 0.85 + random() * 0.3, p: random() * 6 }; });
  bodies.castShadow = true; heads.castShadow = true; bodies.receiveShadow = true; root.add(bodies, heads); bodies.frustumCulled = false; heads.frustumCulled = false;
  const m = new Matrix4(); const q = new Quaternion(); let cheer = 0;
  return { root, poke() { cheer = 1; }, update(on, dt, t) {
    cheer = Math.max(0, cheer - dt * 0.5);
    floors.forEach((f, i) => { const k = clamp((on * 1.5 - i * 0.22) / 0.5, 0, 1); const rest = 2.13 + Math.min(i, 2) * 1.74; f.position.y = rest + (1 - easeOutBack(k)) * 9; f.rotation.z = (1 - k) * 0.12 * (i % 2 ? 1 : -1); f.visible = k > 0.01; });
    rig.position.y = -smooth(on * 1.4 - 0.4) * 6.2; rig.visible = rig.position.y > -6;
    cloth.rotation.y = Math.sin(t * 4) * 0.3;
    crowd.forEach((c, i) => { const k = easeOutBack(clamp((on - 0.42 - c.d * 0.5) / 0.3, 0, 1)); const s = Math.max(0.001, c.s * k); const hop = Math.abs(Math.sin(t * (cheer > 0 ? 9 : 3) + c.p)) * (0.05 + cheer * 0.42) * k; m.compose(new Vector3(c.x, 0.14 + 0.28 * s + hop, c.z), q, new Vector3(s, s, s)); bodies.setMatrixAt(i, m); m.compose(new Vector3(c.x, 0.14 + 0.66 * s + hop, c.z), q, new Vector3(s, s, s)); heads.setMatrixAt(i, m); });
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  } };
}

// ---------- Septem Systems, BigScoots: one gate that checks every pass ----------
export function gate(): Place {
  const root = part(); root.add(slab(11.4, 6.2, '#dfe3ea'));
  const white = mat(C.white); const navy = mat('#263a78', 'paint');
  root.add(box(8.6, 0.5, 2.6, mat(C.sky, 'paint'), 0, 3.42, 0.5, 0.14), at(sign('BIGSCOOTS', 3.6, 0.42, C.sky, C.white, { size: 0.86 }), 0, 3.42, 1.83));
  for (const x of [-3.9, 0, 3.9]) root.add(box(0.3, 3.2, 0.3, white, x, 1.7, 0.5, 0.05), box(0.9, 0.24, 2.6, mat(C.steel), x, 0.24, 0.6, 0.06));
  for (const x of [-3.9, 0]) root.add(box(0.8, 1.6, 1, navy, x, 1.1, 0.4, 0.08), box(0.6, 0.6, 0.86, mat('#bfe0ff', 'glass'), x + 0.14, 1.5, 0.42, 0.05));
  const blink: { lamp: Object3D; seed: number }[] = [];
  for (let i = 0; i < 6; i += 1) { const x = -4 + i * 1.6; root.add(box(1.36, 2.7, 1, mat(C.dark, 'paint'), x, 1.48, -2.1, 0.07)); for (let j = 0; j < 7; j += 1) { root.add(box(1.14, 0.24, 0.06, mat('#3d4252'), x, 0.5 + j * 0.34, -1.59, 0.02)); if ((i + j) % 2 === 0) { const l = box(0.09, 0.09, 0.03, mat(j % 3 ? '#4dffa0' : C.yellow, 'light'), x + 0.42, 0.5 + j * 0.34, -1.55, 0.02); l.userData.part = true; root.add(l); blink.push({ lamp: l, seed: i * 1.7 + j }); } } }
  const arms: Group[] = []; const lamps: { go: Object3D; stop: Object3D }[] = [];
  for (const x of [-3.42, 0.48]) { const arm = part(); for (let i = 0; i < 6; i += 1) arm.add(box(0.5, 0.16, 0.09, mat(i % 2 ? C.white : C.red, 'paint'), 0.36 + i * 0.5, 0, 0, 0.02)); arm.position.set(x, 1.12, 1.55); root.add(box(0.26, 1.05, 0.26, navy, x, 0.66, 1.55, 0.05), arm); arms.push(arm);
    const go = box(0.26, 0.26, 0.1, mat('#3bff94', 'light'), x + 1.7, 2.95, 1.85, 0.12); const stop = box(0.26, 0.26, 0.1, mat(C.red, 'light'), x + 1.7, 2.95, 1.85, 0.12); go.userData.part = true; stop.userData.part = true; root.add(go, stop); lamps.push({ go, stop }); }
  const van = (colour: string, pass: boolean) => { const v = part(); v.add(box(1.7, 0.85, 1.1, mat(colour, 'paint'), 0, 0.78, 0, 0.14), box(0.6, 0.4, 1.0, mat('#bfe0ff', 'glass'), 0.52, 0.95, 0, 0.08), box(1.74, 0.14, 1.14, mat(C.dark), 0, 0.4, 0, 0.04)); for (const wx of [-0.52, 0.52]) for (const z of [-0.5, 0.5]) v.add(turn(cyl(0.24, 0.24, 0.16, mat(C.ink, 'rubber'), wx, 0.26, z, 22), Math.PI / 2, 0, 0)); v.add(box(0.05, 0.42, 0.34, mat(pass ? '#3bd17f' : C.ink, 'paint'), 0.1, 1.42, 0, 0.03)); v.rotation.y = -Math.PI / 2; v.scale.setScalar(0.94); root.add(v); return v; };
  const good = van('#3bd17f', true); const bad = van('#6b7080', false);
  bake(root); let poked = 0;
  return { root, poke() { poked = 1; }, update(on, dt, t) {
    poked = Math.max(0, poked - dt * 0.4); blink.forEach(({ lamp, seed }) => { lamp.visible = Math.sin(t * (2 + (seed % 3)) + seed * 3) > -0.3; });
    // The van with a pass goes through. The one without waits.
    const c = (t * 0.16 + 0.1) % 1; const arrive = smooth(c / 0.25); const pass = smooth((c - 0.48) / 0.4); const open = smooth((c - 0.32) / 0.12) * (1 - smooth((c - 0.86) / 0.1));
    good.position.set(-1.9, 0.14, 4.7 - arrive * 1.95 - pass * 3.6); good.visible = on > 0.05; const fade = Math.min(1, c / 0.05, (1 - c) / 0.08); good.scale.setScalar(0.94 * Math.max(0.001, fade) * on || 0.001);
    bad.position.set(2.1, 0.14 + Math.abs(Math.sin(t * 9)) * 0.05 * (1 - open), 2.75); bad.scale.setScalar(Math.max(0.001, 0.94 * on));
    arms[0].rotation.z = open * 1.35; arms[1].rotation.z = Math.max(0, Math.sin(poked * 12)) * poked * 0.2; lamps[0].go.visible = open > 0.3; lamps[0].stop.visible = open <= 0.3; lamps[1].go.visible = false; lamps[1].stop.visible = Math.sin(t * 6) > -0.4;
  } };
}

// ---------- Innovent: a Dubai tower where every device answers ----------
export function tower(): Place {
  const root = part(); root.add(slab(10.6, 6.2, '#f2cf8c'));
  const shell = mat('#f3f6fb', 'paint'); const FL = 10; const step = 0.66;
  for (let i = 0; i < FL; i += 1) { const w = 3 - i * 0.115; const s = box(w, 0.13, w * 0.92, shell, 0, 0.3 + i * step, -0.9, 0.05); s.rotation.y = i * 0.075; root.add(s, turn(box(w * 0.86, step - 0.1, w * 0.78, mat('#2b4a86', 'glass'), 0, 0.3 + i * step + step / 2, -0.9, 0.05), 0, i * 0.075, 0)); }
  const H = 0.3 + FL * step; root.add(turn(box(1.6, 0.16, 1.5, shell, 0, H, -0.9, 0.05), 0, FL * 0.075, 0), cyl(0.02, 0.09, 2.3, mat(C.steel, 'metal'), 0, H + 1.2, -0.9, 14));
  root.add(at(sign('INNFINI', 2.1, 0.46, C.ink, C.white), -3.6, 1.7, 1.2), cyl(0.05, 0.05, 1.5, mat(C.dark), -4.4, 0.8, 1.15, 10), cyl(0.05, 0.05, 1.5, mat(C.dark), -2.8, 0.8, 1.15, 10));
  root.add(at(palm(3, 4), 4.4, 0.1, -1.6), at(palm(3.6, 9), -4.6, 0.1, -1.7, 2), at(palm(2.6, 11), 3.5, 0.1, -2.3, 1));
  // Glazed tiles on a pallet: the ceramics client
  for (let i = 0; i < 5; i += 1) root.add(turn(box(0.9, 0.09, 0.9, mat(i % 2 ? C.white : '#3a8fb7', 'glass'), 4.1, 0.24 + i * 0.1, 1.5, 0.02), 0, 0.2 + i * 0.05, 0));
  const dish = part(cyl(0.5, 0.12, 0.22, shell, 0, 0.12, 0, 30), bar([0, 0.1, 0], [0, 0.6, 0], 0.03, mat(C.dark))); dish.position.set(0.45, H + 0.3, -0.75); dish.rotation.x = 0.9; const spin = part(dish); root.add(spin);
  // Devices in front: thermostat, camera, lamp, sensor
  const gadgets: { root: Group; lamp: Object3D; s: Spring }[] = [];
  const gadget = (x: number, z: number, face: Group) => { const g = part(cyl(0.06, 0.09, 0.9, mat(C.dark), 0, 0.45, 0, 14), face); face.position.y = 1.18; const lamp = ball(0.07, mat('#3bff94', 'light'), 0, 1.72, 0, 14); lamp.userData.part = true; g.add(lamp); at(g, x, 0.14, z); root.add(g); gadgets.push({ root: g, lamp, s: new Spring(0, 0, 140, 8) }); };
  gadget(-1.5, 2.2, group(turn(cyl(0.38, 0.38, 0.16, mat(C.white, 'paint'), 0, 0, 0, 36), Math.PI / 2, 0, 0), ring(0.3, 0.045, mat(C.red, 'light'), 0, 0, 0.09, 4.2), at(sign('24', 0.32, 0.22, C.white, C.ink, { size: 0.95 }), 0, 0, 0.085)));
  gadget(-0.1, 2.35, group(box(0.44, 0.4, 0.72, mat(C.white, 'paint'), 0, 0, 0, 0.12), turn(cyl(0.15, 0.15, 0.12, mat(C.ink, 'glass'), 0, 0, 0.38, 26), Math.PI / 2, 0, 0), ball(0.04, mat(C.red, 'light'), 0.14, 0.12, 0.36, 10)));
  gadget(1.3, 2.2, group(ball(0.32, mat('#ffe07a', 'light'), 0, 0.12, 0, 28), cyl(0.15, 0.12, 0.24, mat(C.steel, 'metal'), 0, -0.22, 0, 18)));
  gadget(2.6, 2.0, group(box(0.6, 0.6, 0.12, mat(C.white, 'paint'), 0, 0, 0, 0.08), ring(0.08, 0.026, mat(C.sky, 'light'), 0, -0.12, 0.07, Math.PI), ring(0.17, 0.026, mat(C.sky, 'light'), 0, -0.12, 0.07, Math.PI), ring(0.26, 0.026, mat(C.sky, 'light'), 0, -0.12, 0.07, Math.PI)));
  bake(root);
  // Windows wake floor by floor
  const cells: { m: Matrix4; f: number; seed: number }[] = []; const random = seeded(33);
  for (let i = 0; i < FL; i += 1) { const w = (3 - i * 0.115) * 0.86; const d = (3 - i * 0.115) * 0.78; const y = 0.3 + i * step + step / 2; const holder = new Object3D(); holder.position.set(0, y, -0.9); holder.rotation.y = i * 0.075; holder.updateMatrix(); for (let c = 0; c < 6; c += 1) { const a = new Object3D(); a.position.set(-w / 2 + w * ((c + 0.5) / 6), 0, d / 2 + 0.012); a.updateMatrix(); cells.push({ m: holder.matrix.clone().multiply(a.matrix), f: i, seed: random() }); const b = new Object3D(); b.position.set(w / 2 + 0.012, 0, -d / 2 + d * ((c + 0.5) / 6)); b.rotation.y = Math.PI / 2; b.updateMatrix(); cells.push({ m: holder.matrix.clone().multiply(b.matrix), f: i, seed: random() }); } }
  const panes = new InstancedMesh(new BoxGeometry(0.29, 0.4, 0.02), new MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.4 }), cells.length); cells.forEach((c, i) => panes.setMatrixAt(i, c.m)); panes.frustumCulled = false; root.add(panes);
  const dark = new Color('#35538f'); const warm = new Color('#ffd76a'); const cool = new Color('#8fd0ff'); const tint = new Color();
  return { root, poke() { gadgets.forEach((g, i) => { g.s.v = 5 + i; }); }, update(on, dt, t) {
    cells.forEach((c, i) => { const lit = clamp(on * (FL + 4) - c.f - c.seed * 2, 0, 1) * (c.seed > 0.22 || Math.sin(t * 0.7 + c.seed * 40) > 0 ? 1 : 0); tint.copy(dark).lerp(c.seed > 0.7 ? cool : warm, lit); panes.setColorAt(i, tint); }); panes.instanceColor!.needsUpdate = true;
    spin.rotation.y = t * 0.9 * on; gadgets.forEach((g, i) => { const k = clamp(on * 2 - i * 0.24, 0, 1); g.root.position.y = 0.14 + Math.max(0, g.s.step(dt)) * 0.5; g.root.scale.setScalar(Math.max(0.001, easeOutBack(k))); g.root.rotation.y = Math.sin(t * 0.9 + i) * 0.35; g.lamp.visible = Math.sin(t * 3 - i * 1.1) > -0.2; });
  } };
}

// ---------- Developers Core: a billboard that draws its own campaign ----------
export function billboard(): Place {
  const root = part(); root.add(slab(10.4, 5.8));
  root.add(box(3, 2.1, 2.4, mat(C.pink), -3, 1.18, -1, 0.08), box(3.2, 0.16, 2.6, mat(C.white), -3, 2.28, -1, 0.04), windows(2.5, 0.95, 3, 1, -3, 0.85, 0.22), at(sign('ADBOOST-AI', 2.3, 0.4, C.pink, C.ink, { size: 0.86 }), -3, 1.98, 0.23));
  for (const x of [0.6, 3.6]) root.add(cyl(0.13, 0.16, 3, mat(C.dark), x, 1.5, -1.3, 18), bar([x, 0.1, -2.5], [x, 2.6, -1.4], 0.06, mat(C.dark)));
  root.add(box(5.4, 3, 0.24, mat(C.dark, 'paint'), 2.1, 4.1, -1.2, 0.08), box(5.4, 0.1, 0.7, mat(C.steel), 2.1, 2.55, -0.9, 0.03));
  const canvas = canvasTexture(1040, 560, () => {}); const board = mesh(new BoxGeometry(5.1, 2.72, 0.03), new MeshStandardMaterial({ map: canvas, emissive: '#ffffff', emissiveMap: canvas, emissiveIntensity: 0.35, roughness: 0.6 }), 2.1, 4.1, -1.06); board.userData.part = true; board.castShadow = false; root.add(board);
  const bars: Group[] = []; [0.9, 1.5, 1.25, 2.1, 2.7].forEach((h, i) => { const b = part(box(0.5, h, 0.5, mat([C.sky, C.yellow, C.red, '#2f9e62', C.sky][i], 'paint'), 0, h / 2, 0, 0.06)); at(b, 0.4 + i * 0.78, 0.14, 1.2); bars.push(b); root.add(b); });
  root.add(at(tree(1, 6), -4.6, 0.1, 1.3)); const maker = person({ shirt: C.yellow, hat: null }); at(maker.root, -1.2, 0.14, 1.6, 0.6); root.add(maker.root);
  bake(root); let last = -1; let extra = 0;
  const draw = (k: number) => { const el = canvas.image as HTMLCanvasElement; const g = el.getContext('2d')!; g.fillStyle = C.yellow; g.fillRect(0, 0, 1040, 560); g.fillStyle = C.ink; g.font = '118px "Paytone One"'; g.textBaseline = 'middle'; g.fillText('Click here.'.slice(0, Math.round(clamp(k * 1.7, 0, 1) * 11)), 64, 170); if (k > 0.55) { const s = easeOutBack((k - 0.55) / 0.2); g.save(); g.translate(262, 380); g.scale(s, s); g.fillStyle = C.red; g.beginPath(); g.roundRect(-200, -62, 400, 124, 62); g.fill(); g.fillStyle = C.white; g.font = '58px "Paytone One"'; g.textAlign = 'center'; g.fillText('Go on', 0, 6); g.restore(); } if (k > 0.7) { const c = smooth((k - 0.7) / 0.22); g.save(); g.translate(lerp(940, 372, c), lerp(560, 392, c)); g.fillStyle = C.white; g.strokeStyle = C.ink; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 104); g.lineTo(26, 80); g.lineTo(46, 122); g.lineTo(68, 111); g.lineTo(48, 71); g.lineTo(82, 68); g.closePath(); g.fill(); g.stroke(); g.restore(); } canvas.needsUpdate = true; };
  draw(0);
  return { root, poke() { extra = 1; }, update(on, dt, t) { extra = Math.max(0, extra - dt * 0.6); const k = Math.round(on * 48); if (k !== last) { last = k; draw(on); } bars.forEach((b, i) => { b.scale.y = Math.max(0.001, easeOutBack(clamp(on * 1.9 - i * 0.18, 0, 1)) * (1 + Math.sin(t * 2 + i) * 0.03 + Math.max(0, Math.sin(extra * 14 - i)) * extra * 0.3)); }); maker.armR.rotation.z = 0.12 + on * 2.2; maker.armR.rotation.x = Math.sin(t * 3) * 0.15; } };
}

// ---------- Renesis: joining two things so the light comes on ----------
export function workshop(): Place {
  const root = part(); root.add(slab(9.8, 5.6));
  root.add(box(4.6, 2.5, 2.6, mat('#8ec7ff'), 0, 1.38, -1.2, 0.08)); const roof = plate([[-2.6, 0], [2.6, 0], [1.6, 1.1], [-1.6, 1.1]], 3, mat(C.sky, 'paint'), 0.06); roof.position.set(0, 2.6, -1.2); root.add(roof);
  root.add(at(sign('RENESIS', 2.1, 0.44, C.white, C.ink), 0, 2.22, 0.13), box(1.9, 1.6, 0.1, mat(C.dark, 'paint'), 0, 0.96, 0.1, 0.04)); for (let i = 0; i < 4; i += 1) root.add(box(1.76, 0.05, 0.12, mat('#4b5062'), 0, 0.42 + i * 0.36, 0.12, 0.01));
  root.add(windows(1, 0.9, 1, 1, -1.65, 0.95, 0.12), windows(1, 0.9, 1, 1, 1.65, 0.95, 0.12), at(tree(1.1, 10, '#3f9b5e'), -4, 0.1, -1), at(tree(0.9, 14), 4.1, 0.1, -1.3));
  const plug = part(turn(cyl(0.42, 0.42, 1.1, mat(C.white, 'paint'), -0.55, 0, 0, 34), 0, 0, Math.PI / 2), turn(cyl(0.3, 0.42, 0.4, mat(C.white, 'paint'), -1.3, 0, 0, 30), 0, 0, Math.PI / 2), turn(cyl(0.11, 0.11, 2.2, mat(C.ink, 'rubber'), -2.5, 0, 0, 18), 0, 0, Math.PI / 2), box(0.5, 0.09, 0.2, mat('#e8c15a', 'metal'), 0.22, 0.17, 0, 0.02), box(0.5, 0.09, 0.2, mat('#e8c15a', 'metal'), 0.22, -0.17, 0, 0.02));
  const socket = part(turn(cyl(0.5, 0.5, 0.9, mat(C.red, 'paint'), 0.48, 0, 0, 34), 0, 0, Math.PI / 2), turn(cyl(0.38, 0.38, 0.05, mat(C.ink), 0.04, 0, 0, 30), 0, 0, Math.PI / 2), turn(cyl(0.32, 0.5, 0.4, mat(C.red, 'paint'), 1.12, 0, 0, 30), 0, 0, -Math.PI / 2), turn(cyl(0.11, 0.11, 2.2, mat(C.ink, 'rubber'), 2.3, 0, 0, 18), 0, 0, Math.PI / 2));
  for (const x of [-1.9, 1.9]) root.add(box(0.5, 0.7, 0.5, mat(C.steel), x, 0.5, 1.5, 0.06));
  root.add(plug, socket); const lamp = part(ball(0.62, mat('#ffe07a', 'light'), 0, 0.5, 0, 36)); const off = part(ball(0.6, mat('#e9e4d6', 'glass'), 0, 0.5, 0, 36)); const cap = part(cyl(0.3, 0.26, 0.5, mat(C.steel, 'metal'), 0, 0, 0, 26)); for (const x of [lamp, off, cap]) { x.position.set(0, 3.95, -1.2); root.add(x); }
  const rays = part(); for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 1.5 - Math.PI * 0.25; rays.add(turn(pillAt(1.12, a), 0, 0, a)); } rays.position.set(0, 4.45, -1.2); root.add(rays);
  bake(root); let kick = 0;
  return { root, poke() { kick = 1; }, update(on, dt, t) { kick = Math.max(0, kick - dt * 0.8); const join = smooth((on - 0.25) / 0.4) * (1 - Math.sin(clamp(kick, 0, 1) * Math.PI) * 0.9); const gap = (1 - join) * 1.15; plug.position.set(-0.1 - gap, 1.2, 1.5); socket.position.set(0.12 + gap, 1.2, 1.5); const lit = join > 0.93; lamp.visible = lit; off.visible = !lit; rays.scale.setScalar(damp(rays.scale.x, lit ? 1 + Math.sin(t * 3) * 0.04 : 0.001, 9, dt)); } };
}
const pillAt = (r: number, a: number) => cyl(0.05, 0.05, 0.42, mat('#ffe07a', 'light'), Math.cos(a) * r, Math.sin(a) * r, 0, 10).rotateZ(Math.PI / 2);
export { Jeep };
