import { Box3, Group, Matrix4, Mesh, Vector3, type BufferAttribute, type CanvasTexture, type MeshPhysicalMaterial, type Object3D } from 'three';
import { C, bake, group, mat, part } from '../three/kit';
import { Racer } from '../three/models/cars';
import { letters } from '../three/models/letters';
import { Excavator } from '../three/models/machines';

/** Anything that can stand in the tunnel: its surface to draw, and its solid shape for the air to meet. */
export type Surface = {
  root: Object3D; parts: Object3D[]; vertices: Float32Array; count: number; materials: Float32Array; world: Float32Array;
  signs: { image: HTMLCanvasElement; vertices: Float32Array; part: number }[];
};
export type Body = Surface & { voxels: Voxels; size: Vector3; tick(dt: number, time: number, speed: number): void };
export type Voxels = { nx: number; ny: number; nz: number; data: Uint8Array; min: [number, number, number]; size: [number, number, number] };
export type Kind = 'car' | 'digger' | 'name';

const CELL = 0.05; const PAD = 8;
/** Position, normal, material and moving part: eight numbers to a corner. */
export const STRIDE = 8;

export function makeBody(kind: Kind): Body {
  const root = group(); let tick: Body['tick'] = () => undefined;
  if (kind === 'car') {
    const car = new Racer(); root.add(car.root); car.root.userData.part = true;
    tick = (dt, time, speed) => { car.roll(speed * 9 * dt); car.flap.rotation.z += ((speed > 1.5 ? -0.04 : -0.55) - car.flap.rotation.z) * Math.min(1, dt * 9); car.body.position.y = Math.sin(time * 61) * 0.0025 * speed; };
  } else if (kind === 'digger') {
    const digger = new Excavator(); digger.root.userData.part = true; root.add(digger.root); digger.reach(3.6, 1.5, -0.5);
  } else {
    const blue = mat('#2563e0', 'paint'); const red = mat(C.red, 'paint');
    const name = part(); letters(blue, red).forEach((letter) => name.add(letter.root)); root.add(name);
  }
  // Same length for everything, so the comparison is about shape and not about size.
  root.updateMatrixWorld(true); const box = new Box3().setFromObject(root); const size = box.getSize(new Vector3());
  const long = { car: 5.75, digger: 4.5, name: 5.2 }[kind]; const k = Math.min(long / Math.max(size.x, 0.01), 2 / size.y);
  const middle = box.getCenter(new Vector3()); const inner = new Group(); inner.add(...root.children); inner.scale.setScalar(k); inner.position.set(-middle.x * k, -box.min.y * k, -middle.z * k);
  root.add(inner); const surface = bodyFrom(root);
  return { ...surface, voxels: voxelise(surface.world), size: new Box3().setFromObject(root).getSize(new Vector3()), tick };
}

/** Flattens a model into one list of triangles, keeping the parts that move apart. */
export function bodyFrom(root: Object3D, equipment = false): Surface {
  bake(root); root.updateMatrixWorld(true);
  const parts: Object3D[] = [root]; const materials: MeshPhysicalMaterial[] = []; const meshes: { mesh: Mesh; part: number }[] = [];
  const walk = (node: Object3D, owner: number) => node.children.forEach((child) => {
    let mine = owner; if (child.userData.part) { mine = parts.length; parts.push(child); }
    if (child instanceof Mesh) meshes.push({ mesh: child, part: mine }); walk(child, mine);
  });
  walk(root, 0);

  const plain = meshes.filter(({ mesh }) => !(mesh.material as MeshPhysicalMaterial).map);
  const corners = plain.reduce((n, { mesh }) => n + (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count), 0);
  const vertices = new Float32Array(corners * STRIDE); const world = new Float32Array(corners * 3); let o = 0; const at = new Vector3();
  for (const { mesh, part: owner } of plain) {
    const material = mesh.material as MeshPhysicalMaterial; let m = materials.indexOf(material); if (m < 0) { m = materials.length; materials.push(material); }
    const { position, normal } = mesh.geometry.attributes as Record<string, BufferAttribute>; const index = mesh.geometry.index;
    // Meshes sit still inside their part, so their own offset is folded in here.
    mesh.updateMatrix(); const local = mesh.userData.part ? new Matrix4() : mesh.matrix;
    for (let i = 0; i < (index?.count ?? position.count); i += 1) {
      const n = index ? index.getX(i) : i; at.fromBufferAttribute(position, n).applyMatrix4(local);
      vertices.set([at.x, at.y, at.z, 0, 0, 0, m, owner], o * STRIDE);
      at.applyMatrix4(parts[owner].matrixWorld).toArray(world, o * 3);
      at.fromBufferAttribute(normal, n).transformDirection(local).toArray(vertices, o * STRIDE + 3); o += 1;
    }
  }

  const signs = meshes.filter(({ mesh }) => (mesh.material as MeshPhysicalMaterial).map).map(({ mesh, part: owner }) => {
    mesh.updateMatrix(); const g = mesh.geometry; const n = g.index?.count ?? g.attributes.position.count; const out = new Float32Array(n * STRIDE);
    for (let i = 0; i < n; i += 1) {
      const j = g.index ? g.index.getX(i) : i; at.fromBufferAttribute(g.attributes.position as BufferAttribute, j).applyMatrix4(mesh.matrix).toArray(out, i * STRIDE);
      at.fromBufferAttribute(g.attributes.normal as BufferAttribute, j).transformDirection(mesh.matrix).toArray(out, i * STRIDE + 3);
      out[i * STRIDE + 6] = g.attributes.uv.getX(j); out[i * STRIDE + 7] = 1 - g.attributes.uv.getY(j);
    }
    return { image: ((mesh.material as MeshPhysicalMaterial).map as CanvasTexture).image as HTMLCanvasElement, vertices: out, part: owner };
  });

  const finish = new Float32Array(materials.length * 8);
  materials.forEach((material, i) => finish.set([material.color.r, material.color.g, material.color.b, material.roughness, material.metalness, material.clearcoat ?? 0, material.emissive.getHex() ? 1 : 0, equipment ? 1 : 0], i * 8));
  return { root, parts, vertices, count: corners, materials: finish, world, signs };
}

/** Marks every small cube that the surface passes through or that the surface encloses. */
function voxelise(points: Float32Array): Voxels {
  const lo = [Infinity, Infinity, Infinity]; const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 1) { lo[i % 3] = Math.min(lo[i % 3], points[i]); hi[i % 3] = Math.max(hi[i % 3], points[i]); }
  const min = lo.map((v) => v - PAD * CELL) as [number, number, number]; const n = hi.map((v, a) => Math.ceil((v - min[a]) / CELL) + PAD);
  const [nx, ny, nz] = n; const solid = new Uint8Array(nx * ny * nz); const id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  for (let i = 0; i < points.length; i += 9) {
    const p = points.subarray(i, i + 9); const ab = Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]); const ac = Math.hypot(p[6] - p[0], p[7] - p[1], p[8] - p[2]); const bc = Math.hypot(p[6] - p[3], p[7] - p[4], p[8] - p[5]);
    const s = Math.max(1, Math.ceil(Math.max(ab, ac, bc) / (CELL * 0.6)));
    for (let a = 0; a <= s; a += 1) for (let b = 0; b <= s - a; b += 1) {
      const u = a / s; const v = b / s; const w = 1 - u - v; const cell = [0, 1, 2].map((k) => Math.floor((p[k] * w + p[k + 3] * u + p[k + 6] * v - min[k]) / CELL));
      solid[id(cell[0], cell[1], cell[2])] = 1;
    }
  }
  // Inside means there is surface on both sides, whichever of the three ways you look.
  const inside = new Uint8Array(solid.length);
  for (let axis = 0; axis < 3; axis += 1) {
    const [a, b] = [0, 1, 2].filter((k) => k !== axis); const stride = [1, nx, nx * ny];
    for (let i = 0; i < n[a]; i += 1) for (let j = 0; j < n[b]; j += 1) {
      const base = i * stride[a] + j * stride[b]; let first = -1; let last = -1;
      for (let k = 0; k < n[axis]; k += 1) if (solid[base + k * stride[axis]]) { if (first < 0) first = k; last = k; }
      for (let k = first; first >= 0 && k <= last; k += 1) inside[base + k * stride[axis]] += 1;
    }
  }
  const full = new Float32Array(solid.length); for (let i = 0; i < full.length; i += 1) full[i] = solid[i] || inside[i] === 3 ? 1 : 0;
  // A blurred copy: how crowded it is nearby. The shading uses it to darken corners and the ground beneath.
  let soft = full.slice(); const spare = new Float32Array(full.length);
  for (let round = 0; round < 2; round += 1) for (const stride of [1, nx, nx * ny]) {
    for (let i = 0; i < soft.length; i += 1) { let t = 0; for (let k = -2; k <= 2; k += 1) t += soft[i + k * stride] ?? 0; spare[i] = t / 5; } soft.set(spare);
  }
  soft = soft.map((v) => Math.min(1, v));
  const data = new Uint8Array(solid.length * 2); for (let i = 0; i < full.length; i += 1) { data[i * 2] = full[i] * 255; data[i * 2 + 1] = soft[i] * 255; }
  return { nx, ny, nz, data, min, size: [nx * CELL, ny * CELL, nz * CELL] };
}
