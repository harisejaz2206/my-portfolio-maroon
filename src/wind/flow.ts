import type { Kit } from './gpu';

/**
 * The air. A lattice Boltzmann simulation: the tunnel is a grid of small cells, and in each one
 * nineteen numbers say how much air is moving in each of nineteen directions. Every step the air
 * moves on by one cell, bounces off anything solid, and settles a little. Flow round a car, the
 * low pressure behind it and the curls in its wake all come out of that rule. None of it is drawn by hand.
 */
export type Grid = { nx: number; ny: number; nz: number; cell: number; origin: [number, number, number] };

export const grid = (small: boolean): Grid => (small
  ? { nx: 120, ny: 32, nz: 44, cell: 0.1, origin: [-4.9, 0, -2.2] }
  : { nx: 192, ny: 52, nz: 72, cell: 0.0625, origin: [-4.9, 0, -2.25] });

/** How far undisturbed air moves in one step, in cells. Low enough that the air behaves as air does at road speed. */
export const WIND = 0.08;

const C = [
  [0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  [1, 1, 0], [-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1],
  [0, 1, 1], [0, -1, -1], [0, 1, -1], [0, -1, 1],
];
const W = C.map((c) => ['1.0 / 3.0', '1.0 / 18.0', '1.0 / 36.0'][c.filter(Boolean).length]);
const opposite = (i: number) => (i === 0 ? 0 : i % 2 ? i + 1 : i - 1);

// Two directions share one 32-bit word, which halves the memory the graphics chip has to move.
const word = (i: number) => (i + 1) >> 1;
const half = (i: number) => ((i + 1) % 2 ? 'y' : 'x');
const add = (terms: [number, string][]) => terms.filter(([k]) => k).map(([k, name], i) => `${k < 0 ? '-' : i ? '+' : ''} ${name}`).join(' ') || '0.0';
const dotted = (c: number[], v: string) => add(c.map((k, a) => [k, `${v}.${'xyz'[a]}`]));
const sum = (pick: (c: number[]) => number) => add(C.map((c, i) => [pick(c), `f${i}`]));

const HEAD = /* wgsl */ `
struct Air { n: vec4<i32>, wind: f32, calm: f32, cell: f32, count: f32, origin: vec4f, body: mat4x4f, boxMin: vec4f, boxSize: vec4f };
@group(0) @binding(0) var<uniform> air: Air;
fn at(p: vec3<i32>) -> i32 { return p.x + air.n.x * (p.y + air.n.y * p.z); }
`;

const equal = (i: number) => `(${W[i]}) * (thin + rho * (3.0 * (${dotted(C[i], 'u')}) + 4.5 * (${dotted(C[i], 'u')}) * (${dotted(C[i], 'u')}) - 1.5 * uu))`;
const store = (value: (i: number) => string) => Array.from({ length: 10 }, (_, k) => {
  const [lo, hi] = k === 0 ? ['0.0', value(0)] : [value(2 * k - 1), value(2 * k)];
  return `next[${k} * total + here] = pack2x16float(vec2f(${lo}, ${hi}) * 1024.0);`;
}).join('\n    ');

const flipped = (i: number) => C.findIndex((c) => c[0] === C[i][0] && c[1] === -C[i][1] && c[2] === C[i][2]);
const mirror = Array.from({ length: 10 }, (_, k) => {
  const from = (i: number) => `unpack2x16float(last[${word(flipped(i))} * total + above]).${half(flipped(i))}`;
  return `next[${k} * total + here] = pack2x16float(vec2f(${k ? from(2 * k - 1) : '0.0'}, ${from(2 * k)}));`;
}).join('\n    ');

const STEP = /* wgsl */ `${HEAD}
@group(0) @binding(1) var<storage, read> last: array<u32>;
@group(0) @binding(2) var<storage, read_write> next: array<u32>;
@group(0) @binding(3) var<storage, read> walls: array<u32>;

@compute @workgroup_size(8, 4, 8) fn step(@builtin(global_invocation_id) id: vec3u) {
  let p = vec3<i32>(id); let n = air.n.xyz; if (any(p >= n)) { return; }
  let here = at(p); let total = air.n.w; let wall = walls[here];
  if ((wall & 0x80000000u) != 0u) { for (var k = 0; k < 10; k++) { next[k * total + here] = 0u; } return; }
  if (p.y == 0) { // The floor is frictionless: air that reaches it comes back as if from a mirror.
    let above = here + n.x;
    ${mirror}
    return;
  }
  if (p.x == n.x - 1) { for (var k = 0; k < 10; k++) { next[k * total + here] = last[k * total + here - 1]; } return; }
  var rho = 1.0; var u = vec3f(air.wind, 0.0, 0.0);
  if (p.x == 0 || p.z == 0 || p.y == n.y - 1 || p.z == n.z - 1) {
    let uu = dot(u, u); let thin = 0.0;
    ${store((i) => equal(i))}
    return;
  }
  // Collect the air arriving from every neighbour. Where the neighbour is solid, our own air comes back instead.
  let f0 = unpack2x16float(last[here]).y / 1024.0;
  ${C.map((c, i) => (i ? `var f${i} = unpack2x16float(last[${word(i)} * total + here - (${c[0]} + n.x * (${c[1]} + n.y * (${c[2]})))]).${half(i)} / 1024.0;` : '')).join('\n  ')}
  if (wall != 0u) {
    ${C.map((_, i) => (i ? `if ((wall & ${1 << i}u) != 0u) { f${i} = unpack2x16float(last[${word(i)} * total + here]).${half(opposite(i))} / 1024.0; }` : '')).join('\n    ')}
  }
  let thin = ${C.map((_, i) => `f${i}`).join(' + ')};
  rho = 1.0 + thin;
  u = vec3f(${sum((c) => c[0])}, ${sum((c) => c[1])}, ${sum((c) => c[2])}) / rho;
  let fast = length(u); if (fast > 0.28) { u *= 0.28 / fast; }
  let uu = dot(u, u);
  // How far the air is from settled. Small eddies the grid cannot hold are treated as extra thickness.
  let xx = ${sum((c) => c[0] * c[0])} - thin / 3.0 - rho * u.x * u.x;
  let yy = ${sum((c) => c[1] * c[1])} - thin / 3.0 - rho * u.y * u.y;
  let zz = ${sum((c) => c[2] * c[2])} - thin / 3.0 - rho * u.z * u.z;
  let xy = ${sum((c) => c[0] * c[1])} - rho * u.x * u.y;
  let xz = ${sum((c) => c[0] * c[2])} - rho * u.x * u.z;
  let yz = ${sum((c) => c[1] * c[2])} - rho * u.y * u.z;
  let stress = sqrt(xx * xx + yy * yy + zz * zz + 2.0 * (xy * xy + xz * xz + yz * yz));
  // Near the way out the air is thickened, so nothing echoes back up the tunnel.
  let soft = smoothstep(0.86, 1.0, f32(p.x) / f32(n.x)) * 0.3;
  let tau = 0.5 * (air.calm + sqrt(air.calm * air.calm + 0.5 * stress / rho)) + soft;
  let keep = (1.0 - 1.0 / tau) * 4.5; let trace = (xx + yy + zz) / 3.0;
  ${C.map((c, i) => {
    const parts = [c[0] ? 'xx' : '', c[1] ? 'yy' : '', c[2] ? 'zz' : '', c[0] * c[1] ? `${c[0] * c[1] < 0 ? '-' : ''}2.0 * xy` : '', c[0] * c[2] ? `${c[0] * c[2] < 0 ? '-' : ''}2.0 * xz` : '', c[1] * c[2] ? `${c[1] * c[2] < 0 ? '-' : ''}2.0 * yz` : ''].filter(Boolean);
    return `let g${i} = ${equal(i)} + (${W[i]}) * keep * (${parts.map((x) => `(${x})`).join(' + ') || '0.0'} - trace);`;
  }).join('\n  ')}
  ${store((i) => `g${i}`)}
}`;

/** Finds which cells are inside the thing in the tunnel, and which cells touch it. */
const MARK = /* wgsl */ `${HEAD}
@group(0) @binding(1) var<storage, read_write> walls: array<u32>;
@group(0) @binding(2) var shape: texture_3d<f32>;
@group(0) @binding(3) var smooth3: sampler;
fn solid(p: vec3<i32>) -> bool {
  if (any(p < vec3<i32>(1)) || any(p >= air.n.xyz - 1)) { return false; }
  let q = (air.body * vec4f(air.origin.xyz + (vec3f(p) + 0.5) * air.cell, 1.0)).xyz;
  let uvw = (q - air.boxMin.xyz) / air.boxSize.xyz;
  if (any(uvw < vec3f(0.0)) || any(uvw > vec3f(1.0))) { return false; }
  return textureSampleLevel(shape, smooth3, uvw, 0.0).r > 0.36;
}
@compute @workgroup_size(8, 4, 8) fn mark(@builtin(global_invocation_id) id: vec3u) {
  let p = vec3<i32>(id); if (any(p >= air.n.xyz)) { return; }
  var bits = 0u;
  if (solid(p)) { bits = 0x80000000u; } else {
    ${C.map((c, i) => (i ? `if (solid(p - vec3<i32>(${c.join(', ')}))) { bits |= ${1 << i}u; }` : '')).join('\n    ')}
  }
  walls[at(p)] = bits;
}`;

/** Turns the nineteen numbers back into wind speed and pressure. */
const READ = /* wgsl */ `${HEAD}
@group(0) @binding(1) var<storage, read> last: array<u32>;
@group(0) @binding(2) var<storage, read> walls: array<u32>;
@group(0) @binding(3) var<storage, read_write> steady: array<vec4f>;
@group(0) @binding(4) var wind: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(8, 4, 8) fn listen(@builtin(global_invocation_id) id: vec3u) {
  let p = vec3<i32>(id); if (any(p >= air.n.xyz)) { return; }
  let here = at(p); let total = air.n.w; let wall = walls[here];
  if ((wall & 0x80000000u) != 0u) { textureStore(wind, p, vec4f(0.0, 0.0, 0.0, steady[here].w)); return; }
  let f0 = unpack2x16float(last[here]).y / 1024.0;
  ${Array.from({ length: 9 }, (_, k) => `let w${k + 1} = unpack2x16float(last[${k + 1} * total + here]) / 1024.0; let f${2 * k + 1} = w${k + 1}.x; let f${2 * k + 2} = w${k + 1}.y;`).join('\n  ')}
  let thin = ${C.map((_, i) => `f${i}`).join(' + ')};
  let u = vec3f(${sum((c) => c[0])}, ${sum((c) => c[1])}, ${sum((c) => c[2])}) / (1.0 + thin);
  // Pressure against the still-air pressure of the wind itself: 1 means the air has been stopped dead.
  let pressure = thin / (1.5 * air.wind * air.wind);
  // Sound waves cross a cell every couple of steps. Averaging over a moment leaves the wind and drops the ringing.
  let now = mix(steady[here], vec4f(u / air.wind, clamp(pressure, -4.0, 2.0)), vec4f(0.14, 0.14, 0.14, 0.06));
  steady[here] = now; textureStore(wind, p, now);
}`;

export class Flow {
  readonly wind: GPUTexture; readonly walls: GPUBuffer; readonly air: GPUBuffer;
  private count: number; private sides: GPUBuffer[]; private turn = 0; private data = new ArrayBuffer(160);
  private stepPipe; private markPipe; private readPipe; private stepSets; private readSets; private markSet: GPUBindGroup | null = null;
  private groups: [number, number, number];

  constructor(private kit: Kit, readonly grid: Grid) {
    const { nx, ny, nz, cell, origin } = grid; const { device } = kit.gpu; this.count = nx * ny * nz;
    this.groups = [Math.ceil(nx / 8), Math.ceil(ny / 4), Math.ceil(nz / 8)];
    const calmStart = new Uint32Array(this.count * 10); this.fill(calmStart);
    this.sides = [kit.storage(calmStart.byteLength, calmStart), kit.storage(calmStart.byteLength, calmStart)];
    this.walls = kit.storage(this.count * 4); const steady = kit.storage(this.count * 16);
    this.wind = device.createTexture({ size: [nx, ny, nz], dimension: '3d', format: 'rgba16float', usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    this.air = kit.uniform(40);
    new Int32Array(this.data, 0, 4).set([nx, ny, nz, this.count]);
    new Float32Array(this.data, 16, 8).set([WIND, cell > 0.08 ? 0.506 : 0.503, cell, this.count, ...origin, 0]);
    this.stepPipe = kit.compute(kit.module(STEP), 'step'); this.markPipe = kit.compute(kit.module(MARK), 'mark'); this.readPipe = kit.compute(kit.module(READ), 'listen');
    const [a, b] = this.sides;
    this.stepSets = [kit.bind(this.stepPipe, [this.air, a, b, this.walls]), kit.bind(this.stepPipe, [this.air, b, a, this.walls])];
    this.readSets = [a, b].map((side) => kit.bind(this.readPipe, [this.air, side, this.walls, steady, this.wind.createView()]));
  }

  /** Every cell starts with the wind already blowing. */
  private fill(words: Uint32Array) {
    const u = WIND; const f = C.map((c, i) => { const w = [1 / 3, 1 / 18, 1 / 36][C[i].filter(Boolean).length]; return w * (3 * c[0] * u + 4.5 * c[0] * c[0] * u * u - 1.5 * u * u) * 1024; });
    for (let k = 0; k < 10; k += 1) words.fill(k ? (toHalf(f[2 * k]) << 16) | toHalf(f[2 * k - 1]) : toHalf(f[0]) << 16, k * this.count, (k + 1) * this.count);
  }

  shape(texture: GPUTexture, sampler: GPUSampler, min: number[], size: number[]) {
    new Float32Array(this.data, 112, 8).set([...min, 0, ...size, 0]);
    this.markSet = this.kit.bind(this.markPipe, [this.air, this.walls, texture.createView(), sampler]);
  }

  /** Where the body is: the matrix that takes a point of the tunnel into the body's own space. */
  place(inverse: ArrayLike<number>) { new Float32Array(this.data, 48, 16).set(inverse); this.kit.gpu.device.queue.writeBuffer(this.air, 0, this.data); }

  run(encoder: GPUCommandEncoder, steps: number, moved: boolean) {
    const pass = encoder.beginComputePass(); const go = () => pass.dispatchWorkgroups(...this.groups);
    if (moved && this.markSet) { pass.setPipeline(this.markPipe); pass.setBindGroup(0, this.markSet); go(); }
    pass.setPipeline(this.stepPipe);
    for (let i = 0; i < steps; i += 1) { pass.setBindGroup(0, this.stepSets[this.turn]); go(); this.turn = 1 - this.turn; }
    pass.setPipeline(this.readPipe); pass.setBindGroup(0, this.readSets[this.turn]); go();
    pass.end();
  }

  dispose() { this.wind.destroy(); }
}

const float = new Float32Array(1); const bits = new Uint32Array(float.buffer);
function toHalf(value: number) {
  float[0] = value; const x = bits[0]; const sign = (x >>> 16) & 0x8000; const e = ((x >>> 23) & 0xff) - 112;
  return e <= 0 ? sign : sign | (e << 10) | ((x >>> 13) & 0x3ff);
}
