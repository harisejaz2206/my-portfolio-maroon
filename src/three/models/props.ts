import { C, ball, bar, box, cyl, group, mat, part, plate, seeded, turn } from '../kit';

export function cone() {
  return group(box(0.42, 0.06, 0.42, mat(C.red), 0, 0.03, 0, 0.02), cyl(0.045, 0.16, 0.5, mat(C.red), 0, 0.31, 0, 20), cyl(0.085, 0.112, 0.1, mat(C.white), 0, 0.34, 0, 20));
}

export function barrier() {
  const made = group();
  for (const x of [-0.7, 0.7]) made.add(box(0.08, 0.8, 0.08, mat(C.dark), x, 0.4, 0, 0.02), box(0.1, 0.06, 0.5, mat(C.dark), x, 0.03, 0, 0.02));
  for (let i = 0; i < 6; i += 1) made.add(box(0.27, 0.24, 0.07, mat(i % 2 ? C.white : C.red), -0.68 + i * 0.272, 0.66, 0.05, 0.015));
  return made;
}

export function bricks(rows = 4) {
  const made = group(box(1.5, 0.1, 1, mat('#c99a5e'), 0, 0.12, 0, 0.02));
  for (const x of [-0.6, 0, 0.6]) made.add(box(0.14, 0.12, 1, mat('#b5854b'), x, 0.05, 0, 0.02));
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < 4; x += 1) for (let z = 0; z < 2; z += 1) {
    if (y === rows - 1 && (x > 1 || z > 0)) continue;
    made.add(box(0.32, 0.17, 0.42, mat((x + y + z) % 3 ? C.brick : '#c4502f'), -0.52 + x * 0.345, 0.26 + y * 0.18, -0.23 + z * 0.45, 0.025));
  }
  return made;
}

export function pipes() {
  const made = group();
  const colours = [C.cream, C.steel, C.cream];
  [[0, 0], [0.42, 0], [0.84, 0], [0.21, 0.36], [0.63, 0.36], [0.42, 0.72]].forEach(([z, y], i) => made.add(turn(cyl(0.2, 0.2, 3.2, mat(colours[i % 3], 'paint'), 0, 0.2 + y, z, 22), 0, 0, Math.PI / 2), turn(cyl(0.145, 0.145, 3.22, mat(C.dark), 0, 0.2 + y, z, 18), 0, 0, Math.PI / 2)));
  return made;
}

export function ladder(h: number) {
  const made = group(bar([-0.22, 0, 0], [-0.22, h, 0], 0.035, mat(C.steel, 'metal')), bar([0.22, 0, 0], [0.22, h, 0], 0.035, mat(C.steel, 'metal')));
  for (let y = 0.3; y < h; y += 0.34) made.add(bar([-0.22, y, 0], [0.22, y, 0], 0.026, mat(C.steel, 'metal')));
  return made;
}

export function scaffold(w: number, floors: number, d = 1.1, floor = 2) {
  const made = group();
  const pole = mat(C.steel, 'metal'); const plank = mat('#d9a866');
  const bays = Math.max(1, Math.round(w / 2.2));
  for (let i = 0; i <= bays; i += 1) for (const z of [-d / 2, d / 2]) { const x = -w / 2 + (w * i) / bays; made.add(bar([x, 0, z], [x, floors * floor + 0.9, z], 0.04, pole)); }
  for (let f = 1; f <= floors; f += 1) {
    const y = f * floor;
    for (let p = 0; p < 4; p += 1) made.add(box(w + 0.2, 0.06, d / 4 - 0.03, plank, 0, y, -d / 2 + (d * (p + 0.5)) / 4, 0.015));
    for (const z of [-d / 2, d / 2]) made.add(bar([-w / 2, y + 0.55, z], [w / 2, y + 0.55, z], 0.026, pole));
    for (let i = 0; i < bays; i += 1) { const x0 = -w / 2 + (w * i) / bays; const x1 = x0 + w / bays; made.add(bar([i % 2 ? x1 : x0, y - floor, -d / 2], [i % 2 ? x0 : x1, y, -d / 2], 0.024, pole)); }
  }
  return made;
}

export function tree(size = 1, seed = 1, leaf: string = C.leaf) {
  const random = seeded(seed * 97 + 5);
  const made = group(cyl(0.09 * size, 0.13 * size, 1.1 * size, mat('#8a5a3a'), 0, 0.55 * size, 0, 12));
  for (let i = 0; i < 6; i += 1) { const a = i * 1.9; made.add(ball((0.42 + random() * 0.22) * size, mat(leaf), Math.cos(a) * 0.32 * size, (1.35 + random() * 0.6) * size, Math.sin(a) * 0.32 * size, 18)); }
  return made;
}

export function palm(h = 3.4, seed = 1) {
  const random = seeded(seed * 31 + 7);
  const made = group();
  let x = 0; const lean = (random() - 0.5) * 0.16;
  const rings = Math.round(h / 0.26);
  for (let i = 0; i < rings; i += 1) { x += lean * (i / rings); made.add(cyl(0.13, 0.165, 0.29, mat(i % 2 ? '#a8713f' : '#96622f'), x, 0.13 + i * 0.26, 0, 12)); }
  const top = rings * 0.26;
  for (let i = 0; i < 9; i += 1) {
    const frond = plate([[0, 0], [0.5, 0.3], [1.15, 0.28], [1.75, -0.18], [1.2, 0.08], [0.55, 0.12]], 0.3, mat(i % 2 ? C.green : C.leaf), 0.02);
    const hold = group(frond); hold.position.set(x, top, 0); hold.rotation.y = (i / 9) * Math.PI * 2 + random() * 0.3; frond.rotation.z = -0.12 + random() * 0.35;
    made.add(hold);
  }
  for (let i = 0; i < 4; i += 1) made.add(ball(0.11, mat('#c9762c'), x + Math.cos(i * 1.6) * 0.18, top - 0.1, Math.sin(i * 1.6) * 0.18, 12));
  return made;
}

export function cloud(size: number, seed: number, colour: string = C.white) {
  const random = seeded(seed * 13 + 3);
  const made = part();
  const puffs = 7;
  for (let i = 0; i < puffs; i += 1) {
    const t = i / (puffs - 1) - 0.5;
    const r = size * (0.34 + (0.5 - Math.abs(t)) * 0.62 + random() * 0.08);
    const puff = ball(r, mat(colour), t * size * 2.5, r * 0.72 - size * 0.2, (random() - 0.5) * size * 0.5, 26);
    puff.scale.y = 0.86; puff.castShadow = false; puff.receiveShadow = false; made.add(puff);
  }
  return made;
}

export function lamp(h = 2.6, on = false) {
  return group(cyl(0.09, 0.13, 0.16, mat(C.dark), 0, 0.08, 0, 16), bar([0, 0, 0], [0, h, 0], 0.045, mat(C.dark)), bar([0, h, 0], [0.5, h + 0.12, 0], 0.035, mat(C.dark)), box(0.4, 0.08, 0.2, mat(C.dark), 0.62, h + 0.12, 0, 0.03), box(0.34, 0.03, 0.16, mat('#fff0c0', on ? 'light' : 'matte'), 0.62, h + 0.07, 0, 0.01));
}
