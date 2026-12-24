import { Plane, Scene, Vector3 } from 'three';
import type { World } from '../engine';
import { C, Spring, at, bake, ball, clamp, damp, group, mat, part, seeded, smooth } from '../kit';
import { Dumper, Excavator } from '../models/machines';
import { person } from '../models/people';
import { barrier, cone, palm } from '../models/props';

const SIDE = new Plane(new Vector3(0, 0, 1), 0);
const HEAP = 4.7; // where the sand is, measured from the machine
const BED = -4.6; // where the truck waits, on the other side

/** A working excavator. It digs by itself until someone takes the bucket. */
export function create(): World {
  const scene = new Scene();
  const world = group();
  scene.add(world);

  const machine = new Excavator(C.white);
  world.add(machine.root);

  const heap = part();
  const random = seeded(11);
  for (let i = 0; i < 90; i += 1) {
    const a = i * 2.399; const r = Math.sqrt(i / 90) * 1.75;
    heap.add(ball(0.24 + random() * 0.2, mat(['#c98a4b', '#b97a3e', '#dba062', '#a86a32'][i % 4]), Math.cos(a) * r, Math.max(0.04, (1.75 - r) * 0.62 + random() * 0.08), Math.sin(a) * r * 0.85, 12));
  }
  world.add(at(heap, HEAP + 0.5, 0, 0));

  const truck = new Dumper(C.red, C.cream);
  world.add(truck.root);

  world.add(at(palm(4.6, 3), -8.4, 0, -3.6), at(palm(3.7, 8), -9.7, 0, -1.8, 1), at(palm(4.1, 5), 8.6, 0, -3.4, 2));
  world.add(at(barrier(), 7.6, 0, -1.7, -0.3), at(cone(), 2.6, 0, 3, 0.2), at(cone(), -1.9, 0, 3.4, 0.6), at(cone(), 8.6, 0, 1.4));
  const haris = person({ haris: true }); haris.root.scale.setScalar(1.3); haris.root.position.set(-1.4, 0, 3.1); haris.root.rotation.y = 0.5; world.add(haris.root);

  bake(world);

  // Loose sand that falls from the bucket into the truck
  const grains = Array.from({ length: 34 }, (_, i) => { const made = ball(0.13 + (i % 4) * 0.025, mat(['#c98a4b', '#b97a3e', '#dba062'][i % 3]), 0, -9, 0, 10); scene.add(made); return { made, v: new Vector3(), on: false }; });
  let grain = 0; let pour = 0;

  const to = new Vector3(4.4, 2, 0); const now = to.clone(); const hand = new Vector3();
  let turn = 0; let carry = 0; let full = 0; let held = false; let idle = 0; let curl = -0.2; let loads = 0; let driveOff = -1; let clock = 0; let taken = false;
  const shake = new Spring(0, 0, 160, 9);
  const tooth = new Vector3(); const probe = new Vector3();

  // The machine's own routine: scoop, lift, swing, tip, return
  const routine = (c: number) => {
    const key: [number, number, number, number, number][] = [
      // time, reach, height, swing (0 heap, 1 truck), curl
      [0, 4.9, 2.6, 0, 0.35], [0.16, 5.0, 1.45, 0, 0.25], [0.3, 3.7, 1.25, 0, -0.85], [0.42, 3.7, 3.1, 0, -1.5], [0.6, 4.4, 3.9, 1, -1.5], [0.7, 4.5, 3.7, 1, 0.7], [0.8, 4.5, 3.9, 1, 0.6], [1, 4.9, 2.6, 0, 0.35],
    ];
    let i = 0; while (i < key.length - 2 && c > key[i + 1][0]) i += 1;
    const a = key[i]; const b = key[i + 1]; const k = smooth((c - a[0]) / (b[0] - a[0]));
    return [1, 2, 3, 4].map((n) => a[n] + (b[n] - a[n]) * k);
  };

  return {
    scene,
    mood: 'noon',
    view: { target: new Vector3(0.1, 2.5, 0), width: 17.6, slim: 15.2, height: 7.6, yaw: 0.32, pitch: 0.2, fov: 25, shadow: 13 },
    hot: (p) => { if (p.touch) return p.ray.ray.distanceToPoint(tooth) < 1.7; if (!p.ray.ray.intersectPlane(SIDE, probe)) return false; return Math.abs(probe.x) < 8.4 && probe.y > -0.6 && probe.y < 6.6; },
    down(p) { if (p.touch && p.ray.ray.distanceToPoint(tooth) > 1.7) return false; if (!p.ray.ray.intersectPlane(SIDE, hand)) return false; held = true; taken = true; idle = 0; return true; },
    move(p, isHeld) { if (isHeld) { p.ray.ray.intersectPlane(SIDE, hand); idle = 0; } },
    up() { held = false; idle = 0; },
    act(name) { if (name === 'dig') { taken = false; clock = 0; } },
    update(dt, time) {
      let swing = turn; let wantCurl = curl;
      idle += dt;
      if (taken && !held && idle > 5) { taken = false; clock = 0; }
      if (taken) {
        // The bucket follows the hand; crossing the machine swings it round to the truck.
        const reachX = Math.abs(hand.x);
        swing = hand.x < -0.4 ? 1 : 0;
        const over = Math.abs(turn - swing) > 0.12;
        to.set(clamp(over ? 3.6 : reachX, 2.4, 6), clamp(over ? Math.max(hand.y, 3.6) : hand.y, 0.9, 6), 0);
        const digging = !swing && to.y < 2.1;
        wantCurl = swing && !over && carry > 0.2 ? 0.75 : carry > 0.2 || digging ? -1.35 : -0.1;
      } else {
        clock = (clock + dt / 8.5) % 1;
        const [x, y, s, c] = routine(clock);
        to.set(x, y, 0); swing = s; wantCurl = c;
      }
      turn = damp(turn, swing, taken ? 4.2 : 7, dt);
      now.set(damp(now.x, to.x, 7, dt), damp(now.y, to.y, 7, dt), 0);
      curl = damp(curl, wantCurl, 6, dt);
      machine.upper.rotation.y = turn * Math.PI + (1 - turn) * 0.02;
      machine.reach(now.x, now.y, curl);
      machine.root.position.y = Math.max(0, shake.step(dt)) * 0.4;

      machine.bucket.getWorldPosition(tooth);
      const atHeap = turn < 0.15 && now.y < 1.75 && now.x > 3.1;
      if (atHeap && curl < -0.25 && carry < 1 && driveOff < 0) { if (carry === 0) shake.v += 0.5; carry = Math.min(1, carry + dt * 2.6); }
      const overBed = turn > 0.9 && now.x > 3 && now.x < 6;
      if (carry > 0 && curl > 0 && turn > 0.5) {
        carry = Math.max(0, carry - dt * 2.4); pour += dt * 40;
        while (pour > 1) {
          pour -= 1; const g = grains[grain]; grain = (grain + 1) % grains.length;
          g.on = true; g.made.position.copy(tooth).add(new Vector3((Math.random() - 0.5) * 0.7, -0.9, (Math.random() - 0.5) * 0.7 - 0)); g.v.set((Math.random() - 0.5) * 0.7, -1, (Math.random() - 0.5) * 0.7);
        }
        if (carry === 0 && overBed) { loads += 1; if (loads >= 3) driveOff = 0; }
      }
      machine.load.scale.setScalar(Math.max(0.001, smooth(carry)));
      for (const g of grains) {
        if (!g.on) continue;
        g.v.y -= 16 * dt; g.made.position.addScaledVector(g.v, dt);
        const floor = driveOff < 0 && Math.abs(g.made.position.x - BED) < 1.8 ? 1.5 + full * 0.4 : 0.1;
        if (g.made.position.y < floor) { g.on = false; g.made.position.y = -9; }
      }
      full = damp(full, driveOff >= 0 ? (driveOff > 1.9 ? 0 : 1) : loads / 3, 5, dt);
      truck.load.scale.y = Math.max(0.001, full);
      truck.load.visible = full > 0.02;
      // Three buckets fill the truck: it leaves, and an empty one backs in.
      let x = BED;
      if (driveOff >= 0) {
        driveOff += dt / 2.2;
        if (driveOff > 0.35 && driveOff < 1.6) { const k = driveOff - 0.35; x = BED - k * k * 14; }
        else if (driveOff >= 1.6) x = BED - 14 * Math.max(0, 1 - smooth((driveOff - 1.8) / 1.2));
        if (driveOff > 3.1) { driveOff = -1; loads = 0; x = BED; }
      }
      truck.roll((x - truck.root.position.x) * -1);
      truck.root.position.set(x, 0, -0.05); truck.root.rotation.y = Math.PI;
      machine.beacon.visible = Math.sin(time * 8) > -0.1;
      haris.armR.rotation.z = 2.5 + Math.sin(time * 5) * 0.35 * (carry > 0.4 ? 1 : 0.2); haris.armL.rotation.z = -0.25;
      haris.head.rotation.y = damp(haris.head.rotation.y, turn > 0.5 ? -1 : 0.5, 4, dt);
    },
  };
}
