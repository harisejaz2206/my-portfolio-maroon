import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Raycaster, Vector3, type Mesh as Solid } from 'three';
import { canvasTexture, mesh } from './kit';

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * Paint that follows the bodywork, once for each side of the car. A flat sticker would cut through the curves,
 * so every point of it is pushed inwards until it touches the shape underneath.
 */
export function decals(shapes: Solid[], x: number, y: number, w: number, h: number, draw: Draw): Mesh[] {
  const across = 22; const down = 14; const ray = new Raycaster(); const from = new Vector3(); const inwards = new Vector3(0, 0, -1);
  shapes.forEach((shape) => shape.updateMatrixWorld(true));
  const depth: number[] = []; let last = 0;
  for (let j = 0; j <= down; j += 1) for (let i = 0; i <= across; i += 1) {
    ray.set(from.set(x + (i / across - 0.5) * w, y + (0.5 - j / down) * h, 3), inwards);
    last = ray.intersectObjects(shapes, false)[0]?.point.z ?? last; depth.push(last);
  }
  const map = canvasTexture(Math.round(w * 620), Math.round(h * 620), draw);
  const material = new MeshStandardMaterial({ map, roughness: 0.55, transparent: true, depthWrite: false });
  return [1, -1].map((side) => {
    const position: number[] = []; const uv: number[] = []; const index: number[] = [];
    for (let j = 0; j <= down; j += 1) for (let i = 0; i <= across; i += 1) {
      position.push(x + (i / across - 0.5) * w, y + (0.5 - j / down) * h, (depth[j * (across + 1) + i] + 0.004) * side);
      // Seen from the far side left and right swap, so the picture is turned to stay readable.
      uv.push(side > 0 ? i / across : 1 - i / across, 1 - j / down);
      if (i === across || j === down) continue;
      const a = j * (across + 1) + i; const b = a + 1; const c = a + across + 1; const d = c + 1;
      index.push(...(side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry.setIndex(index); geometry.computeVertexNormals();
    const made = mesh(geometry, material); made.castShadow = false; return made;
  });
}
