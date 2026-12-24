import { Group, Mesh, Object3D, Vector3 } from 'three';
import { C, ball, bar, box, clamp, cyl, group, mat, part, plate, ring, turn } from '../kit';

const V = Vector3;

// ---------- wheels and tracks ----------

export function wheel(r: number, w: number, hub: string = C.steel) {
  const made = part(
    turn(cyl(r, r, w, mat(C.ink, 'rubber'), 0, 0, 0, 36), Math.PI / 2, 0, 0),
    turn(ring(r * 0.86, r * 0.15, mat(C.ink, 'rubber'), 0, 0, w * 0.4), 0, 0, 0),
    turn(ring(r * 0.86, r * 0.15, mat(C.ink, 'rubber'), 0, 0, -w * 0.4), 0, 0, 0),
    turn(cyl(r * 0.55, r * 0.6, w * 1.1, mat(hub, 'paint'), 0, 0, 0, 28), Math.PI / 2, 0, 0),
    turn(cyl(r * 0.2, r * 0.2, w * 1.24, mat(C.dark, 'metal'), 0, 0, 0, 16), Math.PI / 2, 0, 0),
  );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    made.add(turn(cyl(r * 0.055, r * 0.055, w * 1.18, mat(C.dark, 'metal'), Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38, 0, 8), Math.PI / 2, 0, 0));
  }
  return made;
}

function crawler(length: number, r: number, w: number) {
  const made = group();
  const rubber = mat('#23252e', 'rubber');
  const straight = length - r * 2;
  const outline: [number, number][] = [];
  for (let i = 0; i <= 14; i += 1) { const a = -Math.PI / 2 + (i / 14) * Math.PI; outline.push([straight / 2 + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 0; i <= 14; i += 1) { const a = Math.PI / 2 + (i / 14) * Math.PI; outline.push([-straight / 2 + Math.cos(a) * r, Math.sin(a) * r]); }
  made.add(plate(outline, w, rubber, 0.03));
  // Shoes all the way round the belt.
  const around = straight * 2 + Math.PI * 2 * r;
  const count = Math.round(around / 0.2);
  const shoe = mat('#3a3d49', 'rubber');
  for (let i = 0; i < count; i += 1) {
    let d = (i / count) * around;
    let x: number; let y: number; let a: number;
    if (d < straight) { x = -straight / 2 + d; y = r; a = 0; }
    else if ((d -= straight) < Math.PI * r) { const t = Math.PI / 2 - d / r; x = straight / 2 + Math.cos(t) * r; y = Math.sin(t) * r; a = t - Math.PI / 2; }
    else if ((d -= Math.PI * r) < straight) { x = straight / 2 - d; y = -r; a = 0; }
    else { d -= straight; const t = -Math.PI / 2 - d / r; x = -straight / 2 + Math.cos(t) * r; y = Math.sin(t) * r; a = t - Math.PI / 2; }
    const s = box(0.13, 0.07, w + 0.08, shoe, x, y, 0, 0.02); s.rotation.z = a; made.add(s);
  }
  for (const side of [-1, 1]) {
    const z = (w / 2 + 0.01) * side;
    const face = mat(C.steel, 'metal');
    made.add(turn(cyl(r * 0.66, r * 0.66, 0.08, face, straight / 2, 0, z, 26), Math.PI / 2, 0, 0), turn(cyl(r * 0.66, r * 0.66, 0.08, face, -straight / 2, 0, z, 26), Math.PI / 2, 0, 0));
    made.add(turn(cyl(r * 0.28, r * 0.28, 0.12, mat(C.dark), straight / 2, 0, z, 16), Math.PI / 2, 0, 0), turn(cyl(r * 0.28, r * 0.28, 0.12, mat(C.dark), -straight / 2, 0, z, 16), Math.PI / 2, 0, 0));
    for (let i = 0; i < 5; i += 1) made.add(turn(cyl(r * 0.3, r * 0.3, 0.08, face, -straight / 2 + (straight * (i + 0.5)) / 5, -r * 0.5, z, 18), Math.PI / 2, 0, 0));
  }
  return made;
}

// ---------- a hydraulic ram that follows two anchors ----------

class Ram {
  private barrel: Group; private rod: Group;
  private a = new V(); private b = new V(); private d = new V();
  constructor(private space: Object3D, private from: Object3D, private to: Object3D, r: number, private z: number, private length: number) {
    this.barrel = part(turn(cyl(r, r, length, mat(C.dark, 'paint'), length / 2, 0, 0, 18), 0, 0, Math.PI / 2), turn(cyl(r * 1.18, r * 1.18, 0.09, mat(C.dark, 'paint'), length, 0, 0, 18), 0, 0, Math.PI / 2));
    this.rod = part(turn(cyl(r * 0.52, r * 0.52, length, mat('#e4e8ee', 'metal'), -length / 2, 0, 0, 14), 0, 0, Math.PI / 2), turn(cyl(r * 0.9, r * 0.9, r * 2.2, mat(C.dark, 'metal'), 0, 0, 0, 14), Math.PI / 2, 0, 0));
    space.add(this.barrel, this.rod);
  }
  update() {
    this.from.getWorldPosition(this.a); this.to.getWorldPosition(this.b);
    this.space.worldToLocal(this.a); this.space.worldToLocal(this.b);
    this.d.copy(this.b).sub(this.a);
    const angle = Math.atan2(this.d.y, this.d.x);
    this.barrel.position.set(this.a.x, this.a.y, this.z); this.barrel.rotation.z = angle;
    this.rod.position.set(this.b.x, this.b.y, this.z); this.rod.rotation.z = angle;
    const reach = Math.hypot(this.d.x, this.d.y);
    this.barrel.scale.x = Math.min(1, (reach * 0.92) / this.length);
    this.rod.scale.x = Math.min(1, (reach * 0.92) / this.length);
  }
}

const anchor = (parent: Object3D, x: number, y: number) => { const made = part(); made.position.set(x, y, 0); parent.add(made); return made; };

// ---------- excavator ----------

const L1 = 3.4; const L2 = 2.15;

export class Excavator {
  root = part();
  upper = part();
  boom = part();
  stick = part();
  bucket = part();
  load = part();
  beacon: Mesh;
  private rams: Ram[] = [];
  private pivot = new V(0.62, 0.62, 0);

  constructor(colour: string = C.yellow) {
    const paint = mat(colour, 'paint'); const dark = mat(C.dark, 'paint'); const ink = mat(C.ink); const glass = mat('#bfe0ff', 'glass');
    // Undercarriage
    for (const side of [-1, 1]) { const belt = crawler(3.5, 0.46, 0.56); belt.position.set(0, 0.5, 0.98 * side); this.root.add(belt); }
    this.root.add(box(1.7, 0.34, 1.5, dark, 0, 0.62, 0, 0.1), cyl(0.72, 0.78, 0.26, mat(C.steel, 'metal'), 0, 0.92, 0, 40));
    this.root.add(this.upper);
    this.upper.position.y = 1.04;

    // House: deck, engine cover, counterweight, cab
    const u = this.upper;
    u.add(box(3.1, 0.2, 2.06, dark, -0.25, 0.1, 0, 0.08));
    u.add(box(1.72, 0.92, 1.98, paint, -0.92, 0.66, 0, 0.16));
    const weight = plate([[-0.35, 0], [0.32, 0], [0.32, 1.02], [-0.12, 1.02], [-0.35, 0.72]], 2.12, dark, 0.09); weight.position.set(-1.92, 0.16, 0); u.add(weight);
    u.add(box(1.2, 0.05, 1.5, dark, -0.9, 1.14, 0, 0.02));
    for (let i = 0; i < 5; i += 1) for (const side of [-1, 1]) u.add(box(0.07, 0.46, 0.04, ink, -1.42 + i * 0.17, 0.68, 0.985 * side, 0.015));
    u.add(cyl(0.075, 0.075, 0.42, mat(C.steel, 'metal'), -1.25, 1.35, -0.55), turn(cyl(0.08, 0.075, 0.16, mat(C.steel, 'metal'), -1.28, 1.58, -0.55), 0, 0, 0.5));
    // Handrail
    for (const x of [-1.6, -0.35]) u.add(bar([x, 1.1, -0.86], [x, 1.5, -0.86], 0.024, ink));
    u.add(bar([-1.6, 1.5, -0.86], [-0.35, 1.5, -0.86], 0.024, ink));
    // Cab: a dark frame, big glass, a roof
    const cab = group(); cab.position.set(0.52, 0.18, 0.62);
    cab.add(box(1.06, 0.5, 0.8, paint, 0, 0.25, 0, 0.08));
    cab.add(box(0.98, 0.98, 0.72, glass, 0.01, 0.92, 0, 0.07));
    for (const [x, z] of [[-0.49, -0.36], [-0.49, 0.36], [0.47, -0.36], [0.47, 0.36], [-0.05, 0.37]] as const) cab.add(box(0.07, 1.06, 0.06, ink, x, 0.94, z, 0.02));
    cab.add(box(1.14, 0.11, 0.88, paint, 0, 1.47, 0, 0.05), box(0.34, 0.05, 0.06, ink, 0.16, 0.7, 0.4, 0.02));
    cab.add(box(0.1, 0.12, 0.14, mat('#fff3c4', 'light'), 0.52, 1.5, 0.26, 0.03), box(0.1, 0.12, 0.14, mat('#fff3c4', 'light'), 0.52, 1.5, -0.26, 0.03));
    u.add(cab);
    this.beacon = ball(0.08, mat(C.red, 'light'), 0.2, 1.76, 0.62, 16);
    u.add(this.beacon);
    // Boom foot
    for (const side of [-1, 1]) u.add(plate([[0.3, 0.1], [1.0, 0.1], [0.82, 0.78], [0.5, 0.82]], 0.1, paint, 0.03).translateZ(-0.24 + 0.24 * side - 0));
    u.add(this.boom);
    this.boom.position.copy(this.pivot).setZ(-0.24);

    const boom = plate([[-0.18, -0.16], [-0.2, 0.16], [0.35, 0.5], [1.3, 0.98], [1.72, 0.98], [L1 + 0.05, 0.22], [L1 + 0.18, 0], [L1 + 0.02, -0.17], [1.62, 0.46], [1.32, 0.44], [0.3, -0.1]], 0.36, paint, 0.055);
    this.boom.add(boom, turn(cyl(0.14, 0.14, 0.5, dark, 0, 0, 0, 20), Math.PI / 2, 0, 0), turn(cyl(0.13, 0.13, 0.5, dark, L1, 0, 0, 20), Math.PI / 2, 0, 0));
    this.boom.add(bar([0.4, 0.62, 0.12], [1.35, 1.1, 0.12], 0.022, ink), bar([1.35, 1.1, 0.12], [2.9, 0.52, 0.12], 0.022, ink), bar([0.4, 0.62, 0.05], [1.35, 1.1, 0.05], 0.022, ink), bar([1.35, 1.1, 0.05], [2.9, 0.52, 0.05], 0.022, ink));
    this.boom.add(this.stick);
    this.stick.position.set(L1, 0, 0);
    this.stick.add(plate([[-0.62, 0.3], [-0.5, 0.42], [0.1, 0.34], [L2 + 0.06, 0.12], [L2 + 0.1, -0.1], [0.1, -0.2], [-0.25, -0.08]], 0.28, paint, 0.045), turn(cyl(0.1, 0.1, 0.42, dark, L2, 0, 0, 18), Math.PI / 2, 0, 0));
    this.stick.add(this.bucket);
    this.bucket.position.set(L2, 0, 0);

    // Bucket: a curved shell between two side plates, with teeth
    const steel = mat('#4a4e5c', 'paint'); const width = 0.98;
    const curve: [number, number][] = [[-0.12, 0.08], [0.24, 0.1], [0.55, -0.06], [0.74, -0.36], [0.72, -0.7], [0.5, -0.96], [0.2, -1.08], [-0.16, -1.1]];
    const inner = curve.map(([x, y]) => [x * 0.9 - 0.012, (y + 0.5) * 0.9 - 0.5] as [number, number]).reverse();
    this.bucket.add(plate([...curve, ...inner], width, steel, 0.012));
    for (const side of [-1, 1]) { const cheek = plate([...curve, [-0.24, -0.5]], 0.07, steel, 0.02); cheek.position.z = (width / 2) * side; this.bucket.add(cheek); }
    for (let i = 0; i < 5; i += 1) this.bucket.add(turn(cyl(0.075, 0.03, 0.26, mat('#dfe3ea', 'metal'), -0.24, -1.1, -0.38 + i * 0.19, 4), 0, 0, -Math.PI / 2));
    for (const side of [-1, 1]) this.bucket.add(box(0.2, 0.28, 0.06, dark, 0.1, 0.12, 0.13 * side, 0.03));
    this.bucket.add(this.load);
    const dirt = [mat('#c98a4b'), mat('#b97a3e'), mat('#dba062')];
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4; const r = 0.13 + ((i * 7) % 5) * 0.02;
      this.load.add(ball(r, dirt[i % 3], 0.18 + Math.cos(a) * 0.22, -0.52 + Math.sin(a * 1.3) * 0.36, ((i % 7) - 3) * 0.125, 10));
    }
    this.load.scale.setScalar(0.001);

    const feet = anchor(this.upper, 1.12, 0.28); const belly = anchor(this.boom, 1.42, 0.5);
    this.rams.push(new Ram(this.upper, feet, belly, 0.1, -0.24 + 0.27, 1.35), new Ram(this.upper, feet, belly, 0.1, -0.24 - 0.27, 1.35));
    this.rams.push(new Ram(this.upper, anchor(this.boom, 1.4, 1.1), anchor(this.stick, -0.54, 0.34), 0.095, -0.24, 1.35));
    this.rams.push(new Ram(this.upper, anchor(this.stick, 0.2, 0.42), anchor(this.bucket, 0.2, 0.2), 0.08, -0.24, 1.2));
  }

  /** Put the bucket hinge at (x, y), measured from the ground under the slewing ring; curl is the bucket's own angle. */
  reach(x: number, y: number, curl: number) {
    const dx = x - this.pivot.x; const dy = y - this.pivot.y - this.upper.position.y;
    const d = clamp(Math.hypot(dx, dy), 1.75, L1 + L2 - 0.04);
    const base = Math.atan2(dy, dx);
    const boom = base + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const inner = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const stick = boom - (Math.PI - inner);
    this.boom.rotation.z = boom;
    this.stick.rotation.z = stick - boom;
    this.bucket.rotation.z = curl - stick;
    this.root.updateWorldMatrix(true, true);
    this.rams.forEach((ram) => ram.update());
  }
}

// ---------- dumper ----------

export class Dumper {
  root = part();
  bed = part();
  load = part();
  wheels: Group[] = [];
  constructor(cab: string = C.red, tray: string = C.cream) {
    const paint = mat(cab, 'paint'); const dark = mat(C.dark, 'paint'); const glass = mat('#bfe0ff', 'glass');
    this.root.add(box(3.9, 0.22, 0.9, dark, 0, 0.72, 0, 0.05));
    const c = group(); c.position.set(1.42, 0.78, 0);
    c.add(box(1.02, 0.72, 1.6, paint, 0, 0.36, 0, 0.12), box(0.86, 0.74, 1.44, glass, -0.04, 1.02, 0, 0.1), box(0.98, 0.12, 1.6, paint, -0.06, 1.44, 0, 0.05));
    for (const z of [-0.7, 0.7]) c.add(box(0.07, 0.74, 0.07, paint, 0.35, 1.03, z, 0.02), box(0.07, 0.74, 0.07, paint, -0.45, 1.03, z, 0.02));
    c.add(box(0.1, 0.22, 1.2, mat(C.ink), 0.5, 0.3, 0, 0.03), box(0.2, 0.18, 1.7, dark, 0.5, 0.02, 0, 0.06));
    for (const z of [-0.6, 0.6]) c.add(box(0.06, 0.16, 0.22, mat('#fff3c4', 'light'), 0.52, 0.3, z, 0.03));
    this.root.add(c, this.bed);
    this.bed.position.set(-1.85, 0.86, 0);
    const t = mat(tray, 'paint');
    const outline: [number, number][] = [[0, 0.02], [2.5, 0.02], [2.72, 0.92], [-0.22, 0.92]];
    for (const side of [-1, 1]) { const cheek = plate(outline, 0.09, t, 0.03); cheek.position.z = 0.8 * side; this.bed.add(cheek); }
    this.bed.add(box(2.5, 0.12, 1.6, t, 1.25, 0.06, 0, 0.03));
    const front = box(0.1, 0.95, 1.6, t, 2.6, 0.48, 0, 0.03); front.rotation.z = -0.24; const back = box(0.1, 0.95, 1.6, t, -0.1, 0.48, 0, 0.03); back.rotation.z = 0.24;
    this.bed.add(front, back);
    for (let i = 0; i < 4; i += 1) for (const side of [-1, 1]) this.bed.add(box(0.08, 0.78, 0.08, t, 0.3 + i * 0.62, 0.46, 0.87 * side, 0.02));
    this.bed.add(this.load);
    const dirt = [mat('#c98a4b'), mat('#b97a3e'), mat('#dba062')];
    for (let i = 0; i < 46; i += 1) { const a = i * 2.399; const r = Math.sqrt(i / 46); this.load.add(ball(0.2 + (i % 4) * 0.025, dirt[i % 3], 1.25 + Math.cos(a) * r * 1.02, 0.36 + (1 - r) * 0.42, Math.sin(a) * r * 0.6, 10)); }
    this.load.scale.y = 0.001;
    for (const x of [1.35, -0.62, -1.42]) for (const z of [-0.72, 0.72]) { const w = wheel(0.44, 0.34, C.cream); w.position.set(x, 0.44, z); this.wheels.push(w); this.root.add(w); }
  }
  roll(distance: number) { this.wheels.forEach((w) => { w.rotation.z -= distance / 0.44; }); }
}

// ---------- tower crane ----------

export class Crane {
  root = part();
  slew = part();
  trolley = part();
  private cable: Mesh;
  hook = part();
  constructor(public height: number, public reach: number, colour: string = C.yellow) {
    const paint = mat(colour, 'paint'); const dark = mat(C.dark, 'paint');
    const w = 0.52; const r = 0.07;
    this.root.add(box(3, 0.5, 3, mat(C.steel), 0, 0.25, 0, 0.08), box(1.7, 0.4, 1.7, dark, 0, 0.62, 0, 0.06));
    const levels = Math.round(height / 1.15);
    const step = height / levels;
    for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]] as const) this.root.add(bar([x, 0.5, z], [x, height, z], r, paint));
    for (let i = 0; i < levels; i += 1) {
      const y0 = i * step + 0.5 * (i === 0 ? 1 : 0); const y1 = (i + 1) * step; const flip = i % 2 ? 1 : -1;
      this.root.add(bar([-w, y1, -w], [w, y1, -w], r * 0.6, paint), bar([-w, y1, w], [w, y1, w], r * 0.6, paint), bar([-w, y1, -w], [-w, y1, w], r * 0.6, paint), bar([w, y1, -w], [w, y1, w], r * 0.6, paint));
      this.root.add(bar([-w * flip, y0, w], [w * flip, y1, w], r * 0.55, paint), bar([-w * flip, y0, -w], [w * flip, y1, -w], r * 0.55, paint), bar([-w, y0, -w * flip], [-w, y1, w * flip], r * 0.55, paint), bar([w, y0, -w * flip], [w, y1, w * flip], r * 0.55, paint));
    }
    this.root.add(this.slew);
    this.slew.position.y = height;
    const s = this.slew;
    s.add(cyl(0.85, 0.85, 0.3, dark, 0, 0.1, 0, 36));
    // Jib runs along +x: a triangular lattice.
    const top = 1.02; const base = 0.42; const from = 0.4; const bays = Math.round(reach / 1.05); const bay = (reach - from) / bays;
    s.add(bar([from, base, -0.45], [reach, base, -0.45], 0.06, paint), bar([from, base, 0.45], [reach, base, 0.45], 0.06, paint), bar([from, base + top, 0], [reach - bay, base + top * 0.75, 0], 0.06, paint));
    for (let i = 0; i < bays; i += 1) {
      const x0 = from + i * bay; const x1 = x0 + bay; const mid = (x0 + x1) / 2; const y = base + top * (1 - (0.25 * i) / bays);
      s.add(bar([x0, base, -0.45], [mid, y, 0], 0.034, paint), bar([mid, y, 0], [x1, base, -0.45], 0.034, paint), bar([x0, base, 0.45], [mid, y, 0], 0.034, paint), bar([mid, y, 0], [x1, base, 0.45], 0.034, paint), bar([x0, base, -0.45], [x0, base, 0.45], 0.034, paint));
    }
    // Counter-jib with its weights, the tower head and the tie bars
    s.add(bar([0, base, -0.45], [-4.6, base, -0.45], 0.06, paint), bar([0, base, 0.45], [-4.6, base, 0.45], 0.06, paint), box(4.4, 0.06, 0.9, dark, -2.4, base + 0.04, 0, 0.02));
    for (let i = 0; i < 3; i += 1) s.add(box(0.42, 1.2, 1.1, mat(C.steel), -3.4 - i * 0.48, base - 0.25, 0, 0.05));
    s.add(box(0.9, 0.55, 0.7, mat(C.red, 'paint'), -2.1, base + 0.35, 0, 0.08));
    for (const z of [-0.35, 0.35]) s.add(bar([-0.3, base, z], [0, 3.1, 0], 0.06, paint), bar([0.35, base, z], [0, 3.1, 0], 0.06, paint));
    s.add(bar([0, 3.1, 0], [reach * 0.62, base + top * 0.86, 0], 0.028, dark), bar([0, 3.1, 0], [reach * 0.3, base + top * 0.93, 0], 0.028, dark), bar([0, 3.1, 0], [-4.4, base + 0.06, 0], 0.028, dark));
    // Cab
    s.add(box(0.78, 0.36, 0.72, mat(C.cream, 'paint'), 0.75, -0.15, 0.85, 0.07), box(0.72, 0.52, 0.66, mat('#bfe0ff', 'glass'), 0.77, 0.24, 0.85, 0.07), box(0.8, 0.08, 0.74, mat(C.cream, 'paint'), 0.75, 0.53, 0.85, 0.03));
    // Trolley, cable, hook
    s.add(this.trolley);
    this.trolley.add(box(0.62, 0.16, 1.06, dark, 0, base - 0.06, 0, 0.04), turn(cyl(0.12, 0.12, 0.3, mat(C.steel, 'metal'), 0, base - 0.16, 0, 18), Math.PI / 2, 0, 0));
    this.trolley.position.x = 6;
    this.cable = cyl(0.028, 0.028, 1, mat(C.ink), 0, 0, 0, 8);
    this.cable.userData.part = true;
    this.root.add(this.cable, this.hook);
    this.hook.add(box(0.34, 0.36, 0.2, mat(C.red, 'paint'), 0, 0.3, 0, 0.06), cyl(0.05, 0.05, 0.2, mat(C.steel, 'metal'), 0, 0.05, 0, 12), ring(0.11, 0.035, mat(C.steel, 'metal'), 0, -0.11, 0));
  }

  private top = new V();
  /** The point the cable hangs from, in the crane's own space. */
  tip() {
    const a = this.slew.rotation.y; const x = this.trolley.position.x;
    return this.top.set(Math.cos(a) * x, this.height + 0.24, -Math.sin(a) * x);
  }

  hang(to: Vector3) {
    const from = this.tip();
    const d = to.clone().sub(from); d.y += 0.45;
    this.cable.position.copy(from).addScaledVector(d, 0.5);
    this.cable.scale.y = d.length();
    this.cable.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
    this.hook.position.copy(to);
  }
}
