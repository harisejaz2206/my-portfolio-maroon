import { MeshStandardMaterial, Plane, Scene, Vector3 } from 'three';
import type { World } from '../engine';
import { C, at, bake, ball, box, clamp, damp, group, mat, part, seeded, smooth } from '../kit';
import { Jeep, billboard, gate, library, school, tower, workshop, yard, type Place } from '../models/places';
import { cloud, lamp, tree } from '../models/props';

export const GAP = 17;

/** One street, one stop for every place worked at. The page's scroll drives the jeep along it. */
export function create(): World {
  const scene = new Scene();
  const places: Place[] = [yard(), library(), school(), gate(), tower(), billboard(), workshop()];
  places.forEach((place, i) => { place.root.position.set(i * GAP, 0, -4.4); scene.add(place.root); });
  const end = (places.length - 1) * GAP;

  const strips: ReturnType<typeof group>[] = [];
  const random = seeded(77);
  for (let i = -1; i <= places.length; i += 1) {
    const strip = part(); const x = i * GAP;
    strip.add(box(GAP + 0.02, 0.06, 2.9, mat('#464a5a'), x, 0.03, 1.4, 0), box(GAP + 0.02, 0.1, 0.24, mat(C.cream), x, 0.05, -0.16, 0.01), box(GAP + 0.02, 0.1, 0.24, mat(C.cream), x, 0.05, 2.96, 0.01));
    for (let k = 0; k < 9; k += 1) strip.add(box(1, 0.02, 0.1, mat(C.cream), x - GAP / 2 + (k + 0.5) * (GAP / 9), 0.07, 1.4, 0));
    strip.add(at(tree(0.9 + random() * 0.4, i + 20, random() > 0.5 ? C.leaf : '#3f9b5e'), x + GAP / 2, 0, -2.4 - random() * 2), at(lamp(3, true), x + GAP / 2 - 1.1, 0, -0.6, -Math.PI / 2));
    if (i > 2 || i < 0) strip.add(at(tree(0.8 + random() * 0.4, i + 40), x + GAP / 2 + 1.2, 0, -4.6));
    bake(strip); scene.add(strip); strips.push(strip);
  }
  // Low hills and clouds slide by behind
  // The ground is see-through, so the hills are cut off where they meet it.
  const ground = [new Plane(new Vector3(0, 1, 0), 0)];
  const slopes = ['#f58d68', '#f0805c'].map((color) => new MeshStandardMaterial({ color, roughness: 0.9, clippingPlanes: ground }));
  const hills = part(); for (let i = 0; i < 26; i += 1) { const r = 5 + random() * 6; const hill = ball(1, slopes[i % 2], -26 + i * 6.6, -r * 0.42, -22 - random() * 9, 40); hill.scale.set(r * 1.5, r, r * 0.8); hill.castShadow = false; hill.receiveShadow = false; hills.add(hill); }
  bake(hills); hills.traverse((n) => { n.castShadow = false; }); scene.add(hills);
  const clouds = Array.from({ length: 9 }, (_, i) => { const made = cloud(1.1 + random() * 0.9, i + 3, '#fff3e6'); made.position.set(-12 + i * 15, 8.2 + random() * 3.4, -17 - random() * 5); scene.add(made); return made; });

  const jeep = new Jeep(); bake(jeep.root); jeep.root.position.set(-13, 0.05, 1.5); scene.add(jeep.root);
  let to = 0; let x = -13; let speed = 0; let facing = 0; const awake = places.map(() => 0); let bump = 0;
  const view = { target: new Vector3(0, 2.75, -1.6), width: 14.2, height: 9.4, yaw: 0.2, pitch: 0.17, fov: 25, shadow: 14, sway: 0.7 };
  const hit = new Vector3();
  return {
    scene, mood: 'sunset', view,
    hot: (p) => !p.touch && p.ray.ray.distanceToPoint(hit.set(Math.round(x / GAP) * GAP, 2.4, -3)) < 3.6,
    down(p) { const i = clamp(Math.round(x / GAP), 0, places.length - 1); if (p.ray.ray.distanceToPoint(hit.set(i * GAP, 2.4, -3)) < 4) places[i].poke(); else if (p.ray.ray.distanceToPoint(hit.set(x - 4.3, 0.8, 1.5)) < 1.6) bump = 1; return false; },
    act(name, value) { if (name === 'at' && value !== undefined) to = clamp(value, 0, places.length - 1) * GAP; },
    update(dt, time) {
      const before = x; x = damp(x, to, 3.4, dt); const moved = x - before; speed = damp(speed, moved / Math.max(dt, 0.001), 8, dt);
      if (Math.abs(speed) > 0.6) facing = damp(facing, speed > 0 ? 0 : Math.PI, 7, dt);
      bump = Math.max(0, bump - dt * 1.6);
      const front = x - 4.3; jeep.root.position.set(front, 0.05, 1.5); jeep.root.rotation.y = facing; jeep.roll(Math.abs(moved));
      jeep.body.rotation.z = clamp(-Math.abs(speed) * 0.003, -0.05, 0.05); jeep.body.position.y = Math.sin(time * 17) * 0.008 + Math.abs(Math.sin(bump * 9)) * bump * 0.5;
      const waving = Math.abs(speed) < 0.7; jeep.driver.armR.rotation.x = damp(jeep.driver.armR.rotation.x, waving && Math.sin(time * 0.8) > 0 ? -2.9 : -1.15, 7, dt); jeep.driver.armR.rotation.z = waving ? 0.2 + Math.sin(time * 8) * 0.2 : 0.12; jeep.driver.head.rotation.y = damp(jeep.driver.head.rotation.y, waving ? -0.7 : 0, 5, dt);
      view.target.x = x;
      places.forEach((place, i) => {
        const d = Math.abs(x - i * GAP); place.root.visible = d < 24;
        const near = d < 5.5 ? 1 : 0; awake[i] = clamp(awake[i] + (near ? dt / 1.5 : -dt / 0.9), 0, 1);
        if (place.root.visible) place.update(smooth(awake[i]), dt, time);
      });
      strips.forEach((strip, i) => { strip.visible = Math.abs(x - (i - 1) * GAP) < 34; });
      clouds.forEach((c, i) => { c.position.x = -12 + i * 15 + x * 0.35 + Math.sin(time * 0.06 + i) * 1.4; }); hills.position.x = x * 0.3 - end * 0.05;
    },
  };
}
