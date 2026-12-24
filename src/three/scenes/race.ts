import { InstancedMesh, Matrix4, MeshBasicMaterial, BoxGeometry, PointLight, Quaternion, Scene, Vector3 } from 'three';
import type { World } from '../engine';
import { C, Spring, at, bake, box, clamp, damp, group, mat, seeded } from '../kit';
import { Racer } from '../models/cars';

/** The car turns in the hand and, on request, goes flat out. */
export function create(): World {
  const scene = new Scene();
  const car = new Racer(); bake(car.root); scene.add(car.root);
  const track = group();
  for (let i = 0; i < 26; i += 1) for (const z of [-2.5, 2.5]) track.add(box(1, 0.09, 0.44, mat(i % 2 ? C.cream : C.red, 'paint'), -13 + i, 0.03, z, 0.03));
  const kerb = group(bake(track)); scene.add(at(kerb, 0, 0, 0));

  const random = seeded(4); const COUNT = 80;
  const streaks = new InstancedMesh(new BoxGeometry(1, 0.018, 0.018), new MeshBasicMaterial({ color: '#ffd9b0', transparent: true, opacity: 0 }), COUNT); streaks.frustumCulled = false; scene.add(streaks);
  const lines = Array.from({ length: COUNT }, () => ({ x: random() * 30 - 15, y: 0.08 + random() * 2.6, z: (random() < 0.5 ? -1 : 1) * (1.15 + random() * 2.6), k: 0.6 + random() * 0.8 }));
  const m = new Matrix4(); const q = new Quaternion();
  const tail = new PointLight('#ff2a1a', 0, 7, 2); tail.position.set(-3, 0.6, 0); scene.add(tail);

  let yaw = -0.62; let spin = 0; let speed = 0; let want = 0; let left = 0; const dive = new Spring(0, 0, 130, 9); let touched = 0; let flat = 0;
  const view = { target: new Vector3(0, 0.55, 0), width: 7.2, height: 2.7, yaw: 0, pitch: 0.2, fov: 24, shadow: 5.4, sway: 0.5 };
  return {
    scene, mood: 'studio', view,
    hot: (p) => !p.touch && Math.abs(p.ndc.y) < 0.9,
    down: () => { touched = 4; return true; },
    move(p, held) { if (held) { spin = p.dx * 0.0085; yaw += spin; touched = 4; } },
    act(name) { if (name === 'go') { want = 1; left = 5.2; } },
    update(dt, time) {
      touched = Math.max(0, touched - dt); left = Math.max(0, left - dt);
      if (left === 0) want = 0;
      const before = speed; speed = damp(speed, want, want ? 1.5 : 1.1, dt); const push = (speed - before) / Math.max(dt, 0.001);
      flat = damp(flat, want, 3, dt);
      if (touched === 0 || want) { const settle = want ? -0.34 : -0.62 + Math.sin(time * 0.28) * 0.42; yaw += ((((settle - yaw) + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * (want ? 3 : 0.9)); }
      car.root.rotation.y = yaw; kerb.rotation.y = yaw;
      const metres = speed * 46 * dt; car.roll(metres);
      kerb.children[0].position.x = ((kerb.children[0].position.x - Math.min(metres, 0.9)) % 2);
      dive.to = clamp(push * 0.035, -0.03, 0.03);
      const buzz = flat * 0.006; car.body.rotation.z = dive.step(dt) + Math.sin(time * 71) * buzz * 0.4; car.body.position.y = Math.sin(time * 93) * buzz - flat * 0.012;
      car.root.position.z = Math.sin(time * 2.1) * flat * 0.1; car.root.position.x = flat * 0.12;
      car.flap.rotation.z = damp(car.flap.rotation.z, speed > 0.75 && want ? -0.04 : -0.55, 9, dt);
      const lit = want ? Math.sin(time * 22) > 0 : Math.sin(time * 3) > 0.2; car.light.visible = lit; tail.intensity = lit ? 5 : 0;
      (streaks.material as MeshBasicMaterial).opacity = flat * 0.75; streaks.rotation.y = yaw;
      lines.forEach((l, i) => { l.x -= speed * 40 * l.k * dt; if (l.x < -15) l.x += 30; m.compose(new Vector3(l.x, l.y, l.z), q, new Vector3(0.1 + speed * 3.4 * l.k, 1, 1)); streaks.setMatrixAt(i, m); }); streaks.instanceMatrix.needsUpdate = true;
    },
  };
}
