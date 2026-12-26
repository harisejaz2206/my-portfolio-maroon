import {
  BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, SRGBColorSpace,
  Shape, TorusGeometry, Vector2, Vector3, type Material, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The colours come from the portrait: a blue sky, a butter T-shirt and the red of the mark.
export const C = {
  sky: '#2f74e6', deep: '#1f57c3', butter: '#ffe39a', cream: '#fff0cf', red: '#ff4322', ink: '#15161c',
  yellow: '#ffb612', sand: '#f2c879', green: '#2f9e62', leaf: '#4fb477', white: '#ffffff', steel: '#aeb6c2',
  dark: '#2a2d38', brick: '#d9603b', glass: '#9fd0ff', skin: '#c98f66', hair: '#17130f', pink: '#ff9d8a',
};

export const clamp = MathUtils.clamp;
export const lerp = MathUtils.lerp;
export const smooth = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
export const span = (t: number, from: number, to: number) => smooth((t - from) / (to - from));
export const damp = (from: number, to: number, speed: number, dt: number) => MathUtils.damp(from, to, speed, dt);
export const easeOutBack = (t: number) => { const x = clamp(t, 0, 1) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };

// A small seeded generator, so every visitor gets the same world.
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

type Finish = 'matte' | 'satin' | 'paint' | 'metal' | 'glass' | 'light' | 'rubber';
const materials = new Map<string, MeshStandardMaterial>();

export function mat(color: string, finish: Finish = 'matte'): MeshStandardMaterial {
  const key = `${color}|${finish}`;
  const known = materials.get(key);
  if (known) return known;
  let made: MeshStandardMaterial;
  if (finish === 'paint') made = new MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.02, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  else if (finish === 'satin') made = new MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  else if (finish === 'metal') made = new MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.85 });
  else if (finish === 'glass') made = new MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  else if (finish === 'light') made = new MeshStandardMaterial({ color, emissive: new Color(color), emissiveIntensity: 1.5, roughness: 0.6 });
  else if (finish === 'rubber') made = new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
  else made = new MeshStandardMaterial({ color, roughness: 0.78, metalness: 0 });
  materials.set(key, made);
  return made;
}

const geometries = new Map<string, BufferGeometry>();
function cached(key: string, make: () => BufferGeometry) {
  let geometry = geometries.get(key);
  if (!geometry) { geometry = make(); geometries.set(key, geometry); }
  return geometry;
}

export function mesh(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const made = new Mesh(geometry, material);
  made.position.set(x, y, z);
  made.castShadow = true;
  made.receiveShadow = true;
  return made;
}

export function box(w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0, r = 0.06) {
  const radius = Math.min(r, w / 2.02, h / 2.02, d / 2.02);
  const geometry = cached(`b${w},${h},${d},${radius}`, () => (radius < 0.012 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 3, radius)));
  return mesh(geometry, material, x, y, z);
}

export function cyl(r1: number, r2: number, h: number, material: Material, x = 0, y = 0, z = 0, seg = 28) {
  return mesh(cached(`c${r1},${r2},${h},${seg}`, () => new CylinderGeometry(r1, r2, h, seg)), material, x, y, z);
}

export function ball(r: number, material: Material, x = 0, y = 0, z = 0, seg = 32) {
  return mesh(cached(`s${r},${seg}`, () => new SphereGeometry(r, seg, Math.round(seg * 0.7))), material, x, y, z);
}

export function pill(r: number, length: number, material: Material, x = 0, y = 0, z = 0) {
  return mesh(cached(`p${r},${length}`, () => new CapsuleGeometry(r, length, 8, 20)), material, x, y, z);
}

export function ring(r: number, tube: number, material: Material, x = 0, y = 0, z = 0, arc = Math.PI * 2) {
  return mesh(cached(`t${r},${tube},${arc}`, () => new TorusGeometry(r, tube, 14, 44, arc)), material, x, y, z);
}

// A round bar between two points. Lattices, cables and handrails are made of these.
const UP = new Vector3(0, 1, 0);
export function bar(a: Vector3 | [number, number, number], b: Vector3 | [number, number, number], r: number, material: Material, seg = 8) {
  const from = a instanceof Vector3 ? a : new Vector3(...a);
  const to = b instanceof Vector3 ? b : new Vector3(...b);
  const direction = to.clone().sub(from);
  const made = mesh(new CylinderGeometry(r, r, direction.length(), seg), material);
  made.position.copy(from).addScaledVector(direction, 0.5);
  made.quaternion.setFromUnitVectors(UP, direction.normalize());
  return made;
}

export function plate(points: [number, number][], depth: number, material: Material, bevel = 0.05, holes: Shape[] = []) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  shape.holes = holes;
  const geometry = new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return mesh(geometry, material);
}

export function group(...children: Object3D[]) {
  const made = new Group();
  if (children.length) made.add(...children);
  return made;
}

// A part moves on its own, so baking leaves it separate.
export function part(...children: Object3D[]) {
  const made = group(...children);
  made.userData.part = true;
  return made;
}

export function at<T extends Object3D>(object: T, x: number, y: number, z: number, ry = 0) {
  object.position.set(x, y, z);
  object.rotation.y = ry;
  return object;
}

export function turn<T extends Object3D>(object: T, x: number, y: number, z: number) {
  object.rotation.set(x, y, z);
  return object;
}

// Joins every still mesh that shares a material into one, so a detailed model costs a handful of draws.
export function bake<T extends Object3D>(root: T): T {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map<string, { material: Material; list: BufferGeometry[]; cast: boolean }>();
  const parts: Object3D[] = [];
  const still: Mesh[] = [];
  const walk = (node: Object3D) => {
    for (const child of node.children) {
      if (child.userData.part) { parts.push(child); continue; }
      if (child instanceof Mesh && !child.userData.keep && child.type === 'Mesh') still.push(child);
      walk(child);
    }
  };
  walk(root);
  for (const item of still) {
    const material = item.material as MeshStandardMaterial;
    const mapped = Boolean(material.map || material.emissiveMap);
    let geometry = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal' && !(mapped && name === 'uv')) geometry.deleteAttribute(name);
    }
    geometry = geometry.applyMatrix4(item.matrixWorld.clone().premultiply(inverse));
    const key = `${material.uuid}|${item.castShadow}`;
    const bucket = buckets.get(key) ?? { material, list: [], cast: item.castShadow };
    bucket.list.push(geometry);
    buckets.set(key, bucket);
  }
  // Parts may sit inside plain groups that are about to go: keep them where they are.
  for (const item of parts) if (item.parent !== root) root.attach(item);
  for (const item of still) item.removeFromParent();
  for (const child of [...root.children]) if (!child.userData.part && child.type === 'Group' && !hasContent(child)) child.removeFromParent();
  for (const { material, list, cast } of buckets.values()) {
    const merged = mesh(mergeGeometries(list), material);
    merged.castShadow = cast;
    root.add(merged);
  }
  for (const item of parts) bake(item);
  return root;
}

function hasContent(node: Object3D): boolean {
  return node.children.some((child) => child.type !== 'Group' || child.userData.part || hasContent(child));
}

export class Spring {
  v = 0;
  constructor(public x = 0, public to = x, public k = 120, public c = 10) {}
  step(dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / steps;
    for (let i = 0; i < steps; i += 1) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; }
    return this.x;
  }
}

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A flat sign with real lettering.
export function sign(text: string, w: number, h: number, bg: string, fg: string, options: { font?: string; size?: number; light?: boolean } = {}) {
  const px = 220;
  const texture = canvasTexture(Math.round(w * px), Math.round(h * px), (ctx, cw, ch) => {
    if (bg !== 'none') { ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch); }
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = ch * (options.size ?? 0.62);
    const family = options.font ?? '"Paytone One", sans-serif';
    ctx.font = `${size}px ${family}`;
    const wide = ctx.measureText(text).width;
    if (wide > cw * 0.88) { size *= (cw * 0.88) / wide; ctx.font = `${size}px ${family}`; }
    ctx.fillText(text, cw / 2, ch * 0.53);
  });
  const material = new MeshStandardMaterial({ map: texture, roughness: 0.6 });
  if (options.light) { material.emissive = new Color('#ffffff'); material.emissiveMap = texture; material.emissiveIntensity = 0.55; }
  if (bg === 'none') { material.transparent = true; material.depthWrite = false; }
  const face = mesh(bg === 'none' ? new PlaneGeometry(w, h) : new BoxGeometry(w, h, 0.02), material);
  face.castShadow = false;
  return face;
}

/** A smooth hull through a row of cross-sections: x along the body, then centre height, width, height and how square it is. */
export type Section = [x: number, y: number, w: number, h: number, power?: number, z?: number];
export function loft(sections: Section[], material: Material, around = 40) {
  const position: number[] = []; const index: number[] = [];
  // Ease between the given sections so the hull has no visible joints.
  const rows: Section[] = [];
  for (let i = 0; i < sections.length - 1; i += 1) {
    const p0 = sections[Math.max(0, i - 1)]; const p1 = sections[i]; const p2 = sections[i + 1]; const p3 = sections[Math.min(sections.length - 1, i + 2)];
    for (let k = 0; k < 7; k += 1) {
      const t = k / 7;
      const mix = (n: number, d = 0) => { const a = p0[n] ?? d; const b = p1[n] ?? d; const c = p2[n] ?? d; const e = p3[n] ?? d; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); };
      rows.push([mix(0), mix(1), Math.max(0.01, mix(2)), Math.max(0.01, mix(3)), mix(4, 2.4), mix(5, 0)]);
    }
  }
  rows.push(sections[sections.length - 1]);
  rows.forEach(([x, y, w, h, power = 2.4, z = 0]) => {
    for (let j = 0; j < around; j += 1) {
      const a = (j / around) * Math.PI * 2; const c = Math.cos(a); const s = Math.sin(a);
      position.push(x, y + Math.sign(s) * Math.abs(s) ** (2 / power) * (h / 2), z + Math.sign(c) * Math.abs(c) ** (2 / power) * (w / 2));
    }
  });
  for (let i = 0; i < rows.length - 1; i += 1) for (let j = 0; j < around; j += 1) {
    const a = i * around + j; const b = i * around + ((j + 1) % around); const c = a + around; const d = b + around;
    index.push(a, b, c, b, d, c);
  }
  for (const [row, flip] of [[0, false], [rows.length - 1, true]] as const) {
    const centre = position.length / 3; const [x, y, , , , z = 0] = rows[row]; position.push(x, y, z);
    for (let j = 0; j < around; j += 1) { const a = row * around + j; const b = row * around + ((j + 1) % around); index.push(...(flip ? [centre, a, b] : [centre, b, a])); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setIndex(index); geometry.computeVertexNormals();
  return mesh(geometry, material);
}
