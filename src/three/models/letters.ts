import { ExtrudeGeometry, Group, Shape, Vector2, type Material } from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mesh, part } from '../kit';

// The Haris wordmark, taken from public/images/haris-identity and given depth.
const HAR = 'M280 0L55 0L55-688L280-688L280-429L493-429L493-688L719-688L719 0L493 0L493-271L280-271L280 0ZM1040 8L1040 8Q971 8 915-25.5Q859-59 826.5-118Q794-177 794-253L794-253Q794-329 826.5-386Q859-443 915-475.5Q971-508 1040-508L1040-508Q1089-508 1135-481Q1181-454 1206-392L1206-392L1206-501L1414-501L1414 0L1204 0L1204-93Q1180-44 1140-18Q1100 8 1040 8ZM1105-150L1105-150Q1146-150 1175-179.5Q1204-209 1204-252L1204-252Q1204-295 1175-322.5Q1146-350 1105-350L1105-350Q1062-350 1033-321Q1004-292 1004-250L1004-250Q1004-208 1033-179Q1062-150 1105-150ZM1725 0L1514 0L1514-501L1722-501L1722-376Q1742-444 1784.5-476Q1827-508 1886-508L1886-508L1911-331Q1887-334 1864-334L1864-334Q1725-334 1725-220L1725-220L1725 0Z';
const I = 'M1888.6,0L1943.2,0L2090,-926.8L2035.4,-926.8Z';
const S = 'M2469.3,-758.8C2487.7,-875.2 2442.7,-911 2335,-911C2233.6,-911 2163.9,-830.4 2142.6,-696.1C2117.1,-535 2164.9,-517.1 2264.1,-463.4C2363.3,-409.7 2411.1,-391.8 2385.6,-230.7C2364.4,-96.4 2294.6,-15.9 2193.2,-15.9C2085.5,-15.9 2040.5,-51.7 2059,-168';

const MID = 1293;
const place = (p: Vector2) => new Vector2((p.x - MID) / 100, -p.y / 100);

function shapesOf(d: string) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return paths.flatMap((path) => SVGLoader.createShapes(path));
}

function clean(points: Vector2[]) {
  const out: Vector2[] = [];
  for (const p of points) if (!out.length || out[out.length - 1].distanceTo(p) > 0.004) out.push(p);
  if (out.length > 1 && out[0].distanceTo(out[out.length - 1]) < 0.004) out.pop();
  return out;
}

function solid(shape: Shape, depth: number, bevel: number, material: Material) {
  const flat = new Shape(clean(shape.getPoints(26).map(place)));
  flat.holes = shape.holes.map((hole) => new Shape(clean(hole.getPoints(26).map(place))));
  const geometry = new ExtrudeGeometry(flat, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 26 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return mesh(geometry, material);
}

function ribbon(d: string, width: number) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const line = clean(paths[0].subPaths[0].getPoints(28));
  const left: Vector2[] = []; const right: Vector2[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]; const b = line[Math.min(line.length - 1, i + 1)];
    const n = new Vector2(-(b.y - a.y), b.x - a.x).normalize().multiplyScalar(width / 2);
    left.push(p.clone().add(n)); right.push(p.clone().sub(n));
  });
  return new Shape([...left, ...right.reverse()]);
}

export type Letter = { name: string; root: Group; x0: number; x1: number; top: number };
export const DOT = { x: (2080.8 - MID) / 100, y: 10.55, r: 0.74 };

/** Five separate letters. Each one's origin sits on the ground at the middle of its foot. */
export function letters(thick: Material, thin: Material): Letter[] {
  const har = shapesOf(HAR);
  const pieces = [
    { name: 'H', shape: har[0], depth: 2.3, bevel: 0.13, material: thick },
    { name: 'a', shape: har[1], depth: 2.3, bevel: 0.13, material: thick },
    { name: 'r', shape: har[2], depth: 2.3, bevel: 0.13, material: thick },
    { name: 'i', shape: shapesOf(I)[0], depth: 0.62, bevel: 0.07, material: thin },
    { name: 's', shape: ribbon(S, 60), depth: 0.62, bevel: 0.07, material: thin },
  ];
  return pieces.map(({ name, shape, depth, bevel, material }) => {
    const made = solid(shape, depth, bevel, material);
    made.geometry.computeBoundingBox();
    const bounds = made.geometry.boundingBox!.clone();
    const middle = (bounds.min.x + bounds.max.x) / 2;
    made.geometry.translate(-middle, -Math.min(0, bounds.min.y), 0);
    const root = part(made);
    root.position.x = middle;
    return { name, root, x0: bounds.min.x, x1: bounds.max.x, top: bounds.max.y };
  });
}
