import { Scene, Vector3 } from 'three';
import type { World } from '../engine';
import { C, Spring, at, bake, ball, bar, box, clamp, cyl, damp, group, lerp, mat, part, plate, ring, sign, smooth, turn } from '../kit';
import { person, walk } from '../models/people';
import { tree } from '../models/props';

export type CourierStep = 'idle' | 'write' | 'save' | 'fly' | 'told' | 'lost' | 'fetch' | 'done';

function house(wall: string, roof: string) {
  const made = group();
  made.add(box(2.3, 1.9, 2, mat(wall), 0, 0.95, 0, 0.07));
  const top = plate([[-1.4, 0], [1.4, 0], [0, 1.15]], 2.3, mat(roof, 'paint'), 0.05); top.position.y = 1.87; made.add(top);
  made.add(box(0.6, 1.05, 0.08, mat(C.dark, 'paint'), -0.5, 0.54, 1.0, 0.03), ball(0.045, mat(C.yellow, 'metal'), -0.3, 0.55, 1.06, 12));
  for (const [x, y] of [[0.5, 1.0]] as const) made.add(box(0.76, 0.7, 0.06, mat(C.white), x, y, 1.0, 0.03), box(0.62, 0.56, 0.08, mat('#bfe0ff', 'glass'), x, y, 1.0, 0.02), box(0.04, 0.56, 0.1, mat(C.white), x, y, 1.0, 0.01), box(0.62, 0.04, 0.1, mat(C.white), x, y, 1.0, 0.01));
  made.add(box(0.34, 0.8, 0.34, mat(C.brick), 0.7, 2.75, -0.3, 0.03), box(0.9, 0.1, 0.5, mat(C.steel), -0.5, 0.05, 1.25, 0.02));
  return made;
}

function letterCard() {
  const made = part(box(0.62, 0.42, 0.05, mat(C.white), 0, 0, 0, 0.02), ball(0.055, mat(C.red, 'paint'), 0, 0, 0.03, 14));
  made.add(bar([-0.29, 0.19, 0.03], [0, -0.02, 0.03], 0.012, mat(C.steel)), bar([0.29, 0.19, 0.03], [0, -0.02, 0.03], 0.012, mat(C.steel)));
  return made;
}

const SENDER = -6.1; const OFFICE = 0; const FRIEND = 6.1;

/** Why a lost notification never loses a message: the letter stays at the post office, the drone only says it has come. */
export function create(): World {
  const scene = new Scene();
  const world = group(); scene.add(world);

  world.add(at(house(C.white, C.sky), SENDER - 0.9, 0, -0.6, 0.12), at(house(C.white, '#2f9e62'), FRIEND + 0.9, 0, -0.6, -0.12));

  // The post office stands for the database
  const office = group(); office.position.set(OFFICE, 0, -0.9); world.add(office);
  office.add(box(4.2, 0.26, 2.9, mat(C.steel), 0, 0.13, 0.2, 0.05), box(3.8, 2.7, 2, mat(C.cream), 0, 1.6, 0, 0.07), box(4.3, 0.32, 2.5, mat(C.red, 'paint'), 0, 3.08, 0, 0.08), box(3.7, 0.5, 1.9, mat(C.cream), 0, 3.4, 0, 0.06));
  const flat = plate([[-1.9, 0], [1.9, 0], [0, 0.85]], 0.5, mat(C.red, 'paint'), 0.04); flat.position.set(0, 3.62, 0.72); office.add(flat);
  for (const x of [-1.68, 1.68]) office.add(cyl(0.16, 0.18, 2.62, mat(C.white, 'paint'), x, 1.6, 1.12, 24), box(0.46, 0.14, 0.46, mat(C.white), x, 0.32, 1.12, 0.03), box(0.46, 0.14, 0.46, mat(C.white), x, 2.88, 1.12, 0.03));
  office.add(at(sign('POST OFFICE', 2.7, 0.42, C.ink, C.cream), 0, 2.55, 1.03));
  // Pigeonholes: the rows of a table
  office.add(box(2.7, 1.62, 0.12, mat('#7a4a26'), 0, 1.42, 1.0, 0.03));
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) office.add(box(0.58, 0.42, 0.1, mat('#4a2a14'), -0.975 + i * 0.65, 0.9 + j * 0.51, 1.04, 0.02));
  for (const [i, j] of [[0, 0], [2, 1], [3, 2], [0, 2], [3, 0]]) office.add(box(0.46, 0.28, 0.05, mat(C.white), -0.975 + i * 0.65, 0.86 + j * 0.51, 1.1, 0.015));

  // A road ties the three together
  world.add(box(18.4, 0.05, 1.5, mat('#4a4e5c'), 0, 0.025, 2.75, 0.02));
  for (let i = 0; i < 12; i += 1) world.add(box(0.7, 0.02, 0.09, mat(C.cream), -8 + i * 1.46, 0.055, 2.75, 0.005));
  world.add(at(tree(1.1, 2, '#3f9b5e'), -3.3, 0, -2), at(tree(1.3, 5, C.leaf), 3.5, 0, -2.2), at(tree(0.9, 7, C.leaf), 9.6, 0, 0.5), at(tree(1, 9, '#3f9b5e'), -9.7, 0, 0.2));
  for (const x of [SENDER + 0.7, FRIEND - 0.7]) world.add(bar([x, 0, 1.3], [x, 0.75, 1.3], 0.05, mat(C.dark)), box(0.3, 0.3, 0.46, mat(C.red, 'paint'), x, 0.88, 1.3, 0.1));

  const sender = person({ haris: true }); sender.root.scale.setScalar(1.25);
  const friend = person({ shirt: '#2f9e62', hat: null, skin: '#e0ac82' }); friend.root.scale.setScalar(1.25);
  world.add(sender.root, friend.root);

  const drone = part(); const rotors: ReturnType<typeof part>[] = [];
  drone.add(box(0.62, 0.22, 0.5, mat(C.ink, 'paint'), 0, 0, 0, 0.09), ball(0.09, mat(C.red, 'light'), 0, 0.02, 0.26, 14));
  for (const [x, z] of [[-0.5, -0.42], [0.5, -0.42], [-0.5, 0.42], [0.5, 0.42]] as const) {
    drone.add(bar([0, 0.03, 0], [x, 0.1, z], 0.04, mat(C.dark)), cyl(0.06, 0.06, 0.14, mat(C.dark), x, 0.14, z, 14));
    const rotor = part(box(0.62, 0.015, 0.06, mat(C.steel, 'metal'), 0, 0, 0, 0.005)); rotor.position.set(x, 0.23, z); drone.add(rotor); rotors.push(rotor);
    drone.add(turn(ring(0.33, 0.018, mat(C.red, 'paint'), x, 0.2, z), Math.PI / 2, 0, 0));
  }
  const bell = part(ball(0.2, mat(C.yellow, 'metal'), 0, -0.12, 0, 20), cyl(0.2, 0.27, 0.14, mat(C.yellow, 'metal'), 0, -0.22, 0, 24), ball(0.07, mat(C.ink), 0, -0.32, 0, 12));
  bell.position.y = -0.16; drone.add(bell);
  world.add(drone);

  const card = letterCard(); card.scale.setScalar(1.25); world.add(card);
  const ping = part(...[0.45, 0.68, 0.92].map((r) => ring(r, 0.03, mat(C.red, 'light')))); world.add(ping);
  bake(world);
  world.traverse((node) => { if (node === ping) node.traverse((n) => { n.castShadow = false; }); });

  const pad = new Vector3(1.0, 4.45, -0.9); const slot = new Vector3(0.32, 1.42, 0.3);
  let t = -1; let drop = false; let was: CourierStep = 'idle'; let fetched = false;
  const tumble = new Spring(0, 0, 40, 4);

  return {
    scene, mood: 'noon',
    view: { target: new Vector3(0, 2.1, 0), width: 19.6, slim: 16.6, height: 6.6, yaw: 0, pitch: 0.24, fov: 22, shadow: 13 },
    act(name, value) {
      if (name === 'send') { t = 0; drop = value === 1; fetched = false; tumble.x = 0; tumble.v = 0; }
      if (name === 'reset') { t = -1; }
    },
    update(dt, time) {
      if (t >= 0) t += dt;
      rotors.forEach((r, i) => { const falling = drop && t > 6.3; r.rotation.y += dt * (falling ? 2 : 38) * (i % 2 ? 1 : -1); });
      const s = t < 0 ? 0 : t;
      let step: CourierStep = 'idle';

      // Sender walks to the post office with the letter, files it and goes home
      const out = clamp((s - 0.3) / 2.5, 0, 1); const back = clamp((s - 3.8) / 2.5, 0, 1);
      const sx = lerp(SENDER + 0.1, OFFICE - 0.35, smooth(out) - smooth(back));
      const moving = t >= 0 && ((out > 0 && out < 1) || (back > 0 && back < 1));
      sender.root.position.set(sx, 0.05, 1.85);
      sender.root.rotation.y = damp(sender.root.rotation.y, t < 0 ? 0.3 : out < 1 ? Math.PI / 2 : back <= 0 ? Math.PI : back < 1 ? -Math.PI / 2 : 0.3, 9, dt);
      walk(sender, s * 9, moving ? 0.6 : 0);
      if (!moving && t < 0) sender.armR.rotation.z = 0.15 + (Math.sin(time * 0.7) > 0.3 ? 2.2 + Math.sin(time * 8) * 0.3 : 0); else sender.armR.rotation.z = 0.12;
      if (t >= 0 && t < 3.2) sender.armR.rotation.x = -1.25;
      if (t >= 0) step = 'write';

      // The letter: carried, then filed. From here on it never moves until it is read.
      const filed = clamp((s - 2.95) / 0.5, 0, 1);
      card.visible = t >= 0;
      const hand = new Vector3(sx + 0.42, 1.0, 1.95);
      card.position.copy(hand).lerp(slot, smooth(filed)); card.position.y += Math.sin(filed * Math.PI) * 0.4;
      if (filed >= 1) step = 'save';

      // The drone rings the bell at the friend's door, or never arrives
      const go = clamp((s - 4.1) / 2.7, 0, 1);
      const door = new Vector3(FRIEND - 0.4, 2.75, 1.7);
      const lost = drop && t > 5.45;
      const flight = lost ? clamp((5.45 - 4.1) / 2.7, 0, 1) : go;
      const k = smooth(flight);
      drone.position.lerpVectors(pad, door, k); drone.position.y += Math.sin(k * Math.PI) * 0.9 + Math.sin(time * 2.6) * 0.06;
      drone.rotation.set(0, 0, go > 0 && go < 1 ? -0.18 : 0);
      if (t >= 4.1) step = 'fly';
      if (lost) {
        const f = t - 5.45; const y = drone.position.y - 5.2 * f * f;
        const down = y < 0.32;
        drone.position.x += Math.min(f, 0.85) * 0.9; drone.position.z += Math.min(f, 0.85) * 1.2;
        drone.position.y = Math.max(0.32, y); drone.rotation.set(down ? 0.16 : f * 7, f * 3 * (down ? 0 : 1), down ? 2.9 : f * 9);
        step = 'lost';
      }
      const home = !drop && t > 9 ? clamp((t - 9) / 2, 0, 1) : 0;
      if (home > 0) drone.position.lerp(pad, smooth(home));
      const ringing = !drop && t > 6.8 && t < 8.4;
      if (ringing) step = 'told';
      bell.rotation.z = ringing ? Math.sin(t * 34) * 0.55 : 0;
      ping.visible = ringing; ping.position.set(door.x, 2.45, 2.0); ping.scale.setScalar(ringing ? 0.7 + ((t * 2) % 1) * 0.7 : 0.001);

      // The friend collects from the post office: at once when told, on the usual round when not
      const start = drop ? 9 : 7.7; const f1 = clamp((t - start) / 2.6, 0, 1); const f2 = clamp((t - start - 3.4) / 2.6, 0, 1);
      const fx = t < 0 ? FRIEND - 0.2 : lerp(FRIEND - 0.2, OFFICE + 0.95, smooth(f1) - smooth(f2));
      const strolling = t >= 0 && ((f1 > 0 && f1 < 1) || (f2 > 0 && f2 < 1));
      friend.root.position.set(fx, 0.05, 1.75);
      friend.root.rotation.y = damp(friend.root.rotation.y, strolling ? (f1 < 1 ? -Math.PI / 2 : Math.PI / 2) : f1 >= 1 && f2 <= 0 ? Math.PI : -0.3, 9, dt);
      walk(friend, s * 9, strolling ? 0.6 : 0);
      if (f1 > 0) step = 'fetch';
      if (f1 >= 1) { fetched = true; const grab = smooth((t - start - 2.7) / 0.5); card.position.lerpVectors(slot, new Vector3(fx - 0.42 * (f2 > 0 ? -1 : 1), 1.0, 1.9), grab); friend.armR.rotation.x = -1.25; }
      const cheer = fetched && f2 >= 1;
      if (cheer) { step = 'done'; const j = t - start - 6; friend.body.position.y = j < 1.6 ? Math.abs(Math.sin(j * 8)) * 0.2 : 0; friend.armL.rotation.z = j < 1.6 ? -2.7 : -0.12; } else friend.armL.rotation.z = -0.12;
      if (step !== was) { was = step; window.dispatchEvent(new CustomEvent<CourierStep>('courier:step', { detail: step })); }
    },
  };
}
