import { Color, MeshPhysicalMaterial, Plane, PointLight, Scene, Vector3 } from 'three';
import type { PointerInfo, World } from '../engine';
import { C, Spring, at, bake, ball, box, clamp, cyl, damp, easeOutBack, group, mat, part, span, turn } from '../kit';
import { DOT, letters, type Letter } from '../models/letters';
import { Crane, Dumper, Excavator } from '../models/machines';
import { person, sit, walk, type Person } from '../models/people';
import { barrier, bricks, cloud, cone, ladder, lamp, pipes, scaffold } from '../models/props';

const REST = new Vector3(DOT.x, DOT.y, 0);
const FACE = new Plane(new Vector3(0, 0, 1), 0);
const MAST = new Vector3(15.6, 0, -5.2);

type Block = Letter & { tilt: Spring; hop: Spring; squash: Spring; land: number };

/** The name as a building site: by day a crane sets the last dot, by night the crew has gone home. */
export function createSite(night = false): World {
  const scene = new Scene();
  const world = group();
  scene.add(world);

  const cream = new MeshPhysicalMaterial({ color: night ? '#ffedc4' : C.cream, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const thin = new MeshPhysicalMaterial({ color: C.cream, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  if (night) { thin.emissive = new Color('#ffcf7a'); thin.emissiveIntensity = 0.75; }
  const blocks: Block[] = letters(cream, thin).map((letter, i) => ({ ...letter, tilt: new Spring(0, 0, 46, 3.4), hop: new Spring(0, 0, 90, 7), squash: new Spring(0, 0, 190, 11), land: 0.15 + i * 0.16 }));
  blocks.forEach((block) => world.add(block.root));

  // The crane and the red dot it holds in place
  const crane = new Crane(13.3, 17.5);
  crane.root.position.copy(MAST);
  world.add(crane.root);
  const dot = part(ball(DOT.r, night ? new MeshPhysicalMaterial({ color: '#7a1204', emissive: '#ff2a08', emissiveIntensity: 0.8, roughness: 0.6 }) : mat(C.red, 'paint'), 0, 0, 0, 48));
  world.add(dot);
  const toDot = REST.clone().sub(MAST);
  const slewAt = Math.atan2(-toDot.z, toDot.x);
  const reachAt = Math.hypot(toDot.x, toDot.z);
  crane.slew.rotation.y = slewAt - (night ? 0 : 1.05);
  crane.trolley.position.x = reachAt;

  // Scaffold behind the short letters, ladder against the H
  world.add(at(scaffold(10.4, 3, 1.4), 0.7, 0, -2.4));
  const rungs = ladder(7.4); rungs.rotation.set(0.16, 0, 0); rungs.position.set(-11.2, 0, 2.35); rungs.rotation.x = -0.17;
  world.add(rungs);

  world.add(at(bricks(5), -4.6, 0, 4.2, 0.25), at(bricks(3), -2.6, 0, 5, -0.2), at(pipes(), 9.6, 0, 3.4, 0.12));
  for (const [x, z] of [[-13.6, 3.9], [-7.8, 4.6], [2.2, 4.8], [6.4, 5], [13.8, 3.8]] as const) world.add(at(cone(), x, 0, z, x));
  world.add(at(barrier(), 4.3, 0, 5.4, -0.16), at(barrier(), 15.2, 0, 2.2, 0.3));

  const digger = new Excavator();
  digger.root.position.set(-18.9, 0, -0.4);
  digger.root.rotation.y = night ? 0.35 : 0.1;
  world.add(digger.root);
  const heap = group();
  for (let i = 0; i < 40; i += 1) { const a = i * 2.4; const r = Math.sqrt(i / 40) * 1.5; heap.add(ball(0.3 + (i % 5) * 0.06, mat(i % 2 ? '#c98a4b' : '#b97a3e'), Math.cos(a) * r, Math.max(0.05, (1.5 - r) * 0.52), Math.sin(a) * r * 0.8, 12)); }
  world.add(at(heap, -14.4, 0, 1.5));

  const truck = new Dumper(C.red, C.cream);
  truck.root.position.set(-24, 0, -4.6);
  truck.load.scale.y = 1;
  world.add(truck.root);

  // The crew
  const haris = person({ haris: true });
  blocks[0].root.add(haris.root);
  haris.root.position.set(night ? 1.6 : 0.95, blocks[0].top, night ? 1.02 : 0.1);
  haris.root.scale.setScalar(1.45);
  haris.root.rotation.y = night ? 0.2 : 0.55;
  if (night) {
    sit(haris);
    haris.root.position.y -= 0.42;
    const laptop = group(box(0.5, 0.03, 0.34, mat('#c9ced8', 'metal'), 0, 0, 0, 0.012), turn(box(0.5, 0.34, 0.025, mat('#c9ced8', 'metal'), 0, 0.16, 0.2, 0.012), 0.24, 0, 0), turn(box(0.45, 0.29, 0.012, mat('#bfe3ff', 'light'), 0, 0.165, 0.181, 0.004), 0.24, 0, 0));
    laptop.position.set(0, 0.56, 0.36);
    haris.root.add(laptop);
    haris.armL.rotation.x = -0.95; haris.armR.rotation.x = -0.95;
  }
  type Job = { who: Person; kind: 'hammer' | 'walk' | 'watch' | 'cheer'; x: number; z: number; y: number; w?: number; seed: number };
  const jobs: Job[] = [];
  const hire = (kind: Job['kind'], x: number, y: number, z: number, ry: number, shirt: string, w?: number) => {
    const who = person({ shirt, vest: true, hat: [C.yellow, C.white, C.red][jobs.length % 3], skin: ['#c98f66', '#e0ac82', '#8d5a3b', '#b97a50'][jobs.length % 4] });
    who.root.scale.setScalar(1.28);
    who.root.position.set(x, y, z); who.root.rotation.y = ry;
    world.add(who.root);
    jobs.push({ who, kind, x, y, z, w, seed: jobs.length * 1.7 });
    if (kind === 'hammer') {
      const tool = part(cyl(0.026, 0.026, 0.42, mat('#a8713f'), 0, -0.36, 0.17, 10).rotateX(Math.PI / 2), box(0.11, 0.2, 0.1, mat(C.dark, 'metal'), 0, -0.36, 0.4, 0.02));
      who.armR.add(tool);
    }
    if (kind === 'walk') { const plank = box(2.3, 0.05, 0.2, mat('#d9a866'), 0, 1.02, 0.12, 0.012); plank.rotation.y = Math.PI / 2; who.body.add(plank); plank.position.x = 0.24; }
  };
  if (!night) {
    hire('walk', 0.7, 6.04, -2.4, Math.PI / 2, C.sky, 4.2);
    hire('hammer', -2.9, 0, 3.4, 2.7, C.white);
    hire('watch', 11.6, 0, 5.2, -2.6, '#3cb371');
    hire('cheer', 3.4, 4.04, -2.1, 0.5, C.white);
    hire('hammer', 8.4, 0, 4.6, 2.2, C.sky);
    hire('watch', -9.2, 0, 3.6, 2.6, '#3cb371');
  } else {
    hire('watch', -4.6, 1.02, 4.2, 0.4, C.sky); sit(jobs[0].who); jobs[0].who.root.position.y -= 0.3;
    hire('watch', -3.7, 1.02, 4.3, 0.1, '#3cb371'); sit(jobs[1].who); jobs[1].who.root.position.y -= 0.3;
  }

  const clouds = (night ? [[-23, 10.5, -26, 2.2], [27, 9.6, -30, 2.6]] : [[-22, 11.6, -20, 2.5], [-6, 11.8, -30, 1.7], [24, 9.4, -22, 2.6], [36, 13.5, -30, 2.3], [-38, 14.5, -30, 2.4]]).map(([x, y, z, s], i) => {
    const made = cloud(s, i + 2, night ? '#5b6fae' : C.white); made.position.set(x, y, z); scene.add(made); return { made, x };
  });

  let glow: PointLight | null = null;
  if (night) {
    glow = new PointLight('#ff5a30', 90, 14, 1.8);
    world.add(glow);
    const warm = (x: number, y: number, z: number, power: number) => { const l = new PointLight('#ffd9a0', power * 0.8, 26, 1.8); l.position.set(x, y, z); world.add(l); };
    warm(-10, 2.6, 6.5, 120); warm(1.5, 2.6, 6.5, 120); warm(10.5, 3, 5.5, 70);
    world.add(at(lamp(3.2, true), -14.6, 0, 5.8), at(lamp(3.2, true), 5.4, 0, 6.4, Math.PI));
    const moon = ball(2.5, mat('#ffeec2', 'light'), -17, 14.6, -34, 40); moon.castShadow = false; scene.add(moon);
  }

  bake(world);

  // Dust for landings and knocks
  const puffs = Array.from({ length: 22 }, () => { const made = ball(0.34, mat(night ? '#7383b8' : C.white), 0, -5, 0, 12); made.castShadow = false; scene.add(made); return { made, age: 9, vx: 0, vz: 0, size: 1 }; });
  let nextPuff = 0;
  const dust = (x: number, y: number, z: number, count: number, size = 1) => {
    for (let i = 0; i < count; i += 1) { const p = puffs[nextPuff]; nextPuff = (nextPuff + 1) % puffs.length; const a = (i / count) * Math.PI * 2; p.age = 0; p.size = size; p.vx = Math.cos(a) * 3.4; p.vz = Math.sin(a) * 2.2; p.made.position.set(x + Math.cos(a) * 0.6, y + 0.2, z + Math.sin(a) * 0.5); }
  };

  // The dot hangs on a real cable
  const pos = night ? REST.clone() : new Vector3(9, 11.6, -10); const vel = new Vector3(); const pull = new Vector3();
  let length = night ? 5 : 2; let held = false; let free = 0; let jolt = 0; let landed = night ? 1 : 0; let played = false;
  const tip = new Vector3();
  const plane = { point: new Vector3() };

  const strike = (block: Block, push: number, height: number) => {
    block.tilt.v += clamp(push * (0.35 + height / 10) * (block.top > 8 ? 1.15 : 0.62), -7, 7);
    block.squash.v -= Math.min(2.4, Math.abs(push) * 0.3);
    if (Math.abs(push) > 2.5) jolt = 1;
  };

  const collide = (dt: number) => {
    for (const block of blocks) {
      let cx: number; let cy: number; let r = DOT.r;
      if (block.name === 'i') { const t = clamp(pos.y / 9.27, 0, 1); cx = 5.96 + 0.27 + t * 1.74; cy = clamp(pos.y, 0, 9.27); r += 0.24; }
      else { cx = clamp(pos.x, block.x0, block.x1); cy = clamp(pos.y, 0, block.top); }
      const nx = pos.x - cx; const ny = pos.y - cy; const d = Math.hypot(nx, ny);
      if (Math.abs(pos.z) > 1.8 || d >= r) continue;
      let ux = d > 0.001 ? nx / d : 0; let uy = d > 0.001 ? ny / d : 0;
      if (d <= 0.001) { const mid = (block.x0 + block.x1) / 2; const side = pos.x < mid ? -1 : 1; const deep = side < 0 ? pos.x - block.x0 : block.x1 - pos.x; if (block.top - pos.y < deep) uy = 1; else ux = side; pos.x += ux * (deep + r); if (uy) pos.y = block.top + r; }
      else { pos.x = cx + ux * r; pos.y = cy + uy * r; }
      const speed = -(vel.x * ux + vel.y * uy);
      if (speed > 0.4) {
        strike(block, -ux * Math.min(speed, 16) * 0.62, pos.y);
        if (uy > 0.6) { block.squash.v -= Math.min(4, speed * 0.4); block.hop.v += 1.2; }
        if (speed > 5) dust(cx, Math.max(0, cy - 0.3), 0.6, 6, 0.8);
        vel.x += ux * speed * 1.5; vel.y += uy * speed * 1.5;
      }
    }
    if (pos.y < DOT.r) { pos.y = DOT.r; vel.y = Math.abs(vel.y) * 0.4; vel.multiplyScalar(1 - 2 * dt); }
  };

  const overDot = (p: PointerInfo) => p.ray.ray.distanceToPoint(pos) < DOT.r * (p.touch ? 2.4 : 1.5);
  const overLetter = (p: PointerInfo) => {
    p.ray.ray.intersectPlane?.(FACE, plane.point);
    return blocks.find((b) => plane.point.x > b.x0 && plane.point.x < b.x1 && plane.point.y > 0 && plane.point.y < b.top);
  };

  return {
    scene,
    mood: night ? 'night' : 'day',
    view: { target: new Vector3(0.6, 6.7, 0), width: 27.6, height: 15.4, yaw: -0.2, pitch: 0.13, fov: 24, shadow: 25 },
    hot: (p) => overDot(p),
    down(p) {
      if (overDot(p)) { held = true; played = true; free = 0; return true; }
      const letter = overLetter(p);
      if (letter) { letter.hop.v += 9; letter.squash.v -= 3; played = true; }
      return false;
    },
    move(p) {
      if (!held) return;
      p.ray.ray.intersectPlane(FACE, pull);
      pull.x = clamp(pull.x, -16, 21); pull.y = clamp(pull.y, DOT.r, 14);
    },
    up() { held = false; free = 6.5; },
    act(name) {
      if (name === 'swing') { free = 7; played = true; pos.set(16.4, 11, 0); vel.set(-9, 0, 0); length = pos.distanceTo(tip); }
    },
    update(dt, time) {
      const t = time;
      // Letters land one after another
      for (const block of blocks) {
        if (!night && t < block.land + 0.55) {
          const k = clamp((t - block.land) / 0.55, 0, 1);
          block.root.position.y = (1 - k * k) * 21;
          if (k >= 1 || (t + dt >= block.land + 0.55)) { block.squash.v = -4.6; dust((block.x0 + block.x1) / 2, 0, 1.3, 6); }
          continue;
        }
        const tilt = block.tilt.step(dt);
        const hop = Math.max(0, block.hop.step(dt));
        if (block.hop.x < 0) { block.hop.x = 0; if (block.hop.v < -1.5) block.squash.v += block.hop.v * 0.35; block.hop.v *= -0.25; }
        const squash = clamp(block.squash.step(dt), -0.16, 0.16);
        // Rock on whichever lower corner is down
        const half = (block.x1 - block.x0) / 2 * (block.name === 'i' ? 0.13 : 0.94); const foot = block.name === 'i' ? (5.96 + 6.5) / 2 : (block.x0 + block.x1) / 2;
        const centre = (block.x0 + block.x1) / 2; const pivot = foot + (tilt > 0 ? -half : half) - centre;
        block.root.rotation.z = tilt;
        block.root.position.x = centre + pivot - pivot * Math.cos(tilt);
        block.root.position.y = hop - pivot * Math.sin(tilt);
        block.root.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
      }
      // A hard lean passes the push along to the neighbour
      for (let i = 0; i < blocks.length; i += 1) {
        const a = blocks[i];
        const next = blocks[i + (a.tilt.x < 0 ? 1 : -1)];
        const gap = a.name === 'i' || a.name === 's' ? 0.05 : 0.13;
        if (next && Math.abs(a.tilt.x) > gap && Math.sign(a.tilt.v) === Math.sign(a.tilt.x) && Math.abs(a.tilt.v) > 0.5) { next.tilt.v += a.tilt.v * 0.45; a.tilt.v *= 0.4; }
        a.tilt.x = clamp(a.tilt.x, -0.42, 0.42);
      }

      // Crane: carry the dot over, then hold it
      const carry = night ? 1 : span(t, 0.2, 3.1); const lower = night ? 1 : span(t, 2.2, 4.1);
      const chase = held || free > 0 ? clamp((pos.x - REST.x) * 0.045, -0.35, 0.35) : 0;
      crane.slew.rotation.y = damp(crane.slew.rotation.y, slewAt - (1 - carry) * 1.05 - chase * 0.6, 5, dt);
      crane.trolley.position.x = damp(crane.trolley.position.x, reachAt + (1 - carry) * 3 - chase * 6, 4, dt);
      tip.copy(crane.tip()).add(MAST);
      const wanted = 1.9 + (tip.y - REST.y - 1.9) * lower;
      jolt = Math.max(0, jolt - dt * 0.7);

      if (held) {
        vel.copy(pull).sub(pos).multiplyScalar(13); pos.addScaledVector(vel, Math.min(dt, 0.05)); length = pos.distanceTo(tip); collide(dt);
      } else {
        const steps = 4; const h = dt / steps;
        free = Math.max(0, free - dt);
        length = damp(length, wanted, free > 0 ? 0.5 : 4, dt);
        for (let i = 0; i < steps; i += 1) {
          vel.y -= 34 * h; vel.multiplyScalar(1 - (free > 0 ? 0.24 : 1.7) * h);
          pos.addScaledVector(vel, h);
          const d = pos.clone().sub(tip); const far = d.length();
          if (far > length) { d.multiplyScalar(1 / far); pos.copy(tip).addScaledVector(d, length); const out = vel.dot(d); if (out > 0) vel.addScaledVector(d, -out); }
          if (free > 0 || t > 5) collide(h);
          if (free > 0) { pos.z *= 1 - 3 * h; }
        }
        if (free === 0 && lower === 1) { pos.lerp(REST, 1 - Math.exp(-2.6 * dt)); vel.multiplyScalar(1 - Math.min(1, 2.4 * dt)); }
      }
      dot.position.copy(pos);
      crane.hang(new Vector3().copy(pos).sub(MAST).add(new Vector3(0, DOT.r + 0.1, 0)));
      if (glow) glow.position.copy(pos);
      if (!landed && lower >= 1 && pos.distanceTo(REST) < 0.25) { landed = t; if (!played) { blocks[3].squash.v -= 1.2; } }

      // Machines
      digger.beacon.visible = Math.sin(t * 7) > -0.2;
      if (night) digger.reach(4.2, 1.5, 0.1);
      else {
        const c = (t * 0.36) % 1;
        const dig = Math.sin(c * Math.PI * 2);
        digger.upper.rotation.y = -0.42 + 0.16 * Math.sin(c * Math.PI * 2 + 1);
        digger.reach(4.5 + 0.7 * Math.cos(c * Math.PI * 2), 2.0 + 0.95 * dig, -0.35 - 0.75 * Math.max(0, dig));
        const speed = 2.6; truck.root.position.x = -30 + ((t * speed + 9) % 64); truck.roll(speed * dt);
      }

      // Crew
      if (!night) {
        const calm = landed ? clamp((t - landed) / 0.6, 0, 1) : 0;
        const signal = Math.sin(t * 5.2);
        const party = landed && t - landed < 2.6;
        haris.armL.rotation.z = -(2.2 + signal * 0.4) * (1 - calm) - (party ? 2.75 : 0.22) * calm;
        haris.armR.rotation.z = (2.2 - signal * 0.4) * (1 - calm) + (party ? 2.75 : 2.1 + 0.42 * Math.sin(t * 6) * (Math.sin(t * 0.6) > 0.35 ? 1 : 0) - (Math.sin(t * 0.6) > 0.35 ? 0 : 1.85)) * calm;
        haris.body.position.y = party ? Math.abs(Math.sin(t * 8)) * 0.16 : Math.sin(t * 2.4) * 0.008;
        haris.head.rotation.x = -0.26 * (1 - calm * 0.8);
      } else { haris.head.rotation.x = 0.2 + Math.sin(t * 0.7) * 0.04; haris.armL.rotation.x = -0.95 + Math.sin(t * 13) * 0.04; haris.armR.rotation.x = -0.95 + Math.cos(t * 11) * 0.04; haris.legL.rotation.x = -1.32 + Math.sin(t * 1.6) * 0.14; haris.legR.rotation.x = -1.32 - Math.sin(t * 1.6) * 0.14; }
      jobs.forEach(({ who, kind, x, y, w, seed }) => {
        const s = t + seed;
        const hop = Math.abs(Math.sin(jolt * 9 + seed)) * jolt * 0.55;
        if (!night) who.root.position.y = y + hop;
        if (kind === 'hammer') { const beat = (s * 1.5) % 1; who.armR.rotation.x = -0.5 - 1.5 * (beat < 0.72 ? span(beat, 0, 0.72) : 1 - easeOutBack((beat - 0.72) / 0.28)); who.body.rotation.x = 0.16; }
        else if (kind === 'walk') { const run = (w ?? 3) * 2; const d = (s * 1.05) % (run * 2); const forth = d < run; who.root.position.x = x - (w ?? 3) + (forth ? d : run * 2 - d); who.root.rotation.y = damp(who.root.rotation.y, forth ? Math.PI / 2 : -Math.PI / 2, 9, dt); walk(who, s * 7, 0.55); who.armR.rotation.x = -2.5; who.armL.rotation.x = -0.3; }
        else if (!night) { who.head.rotation.x = -0.35; who.head.rotation.y = Math.sin(s * 0.8) * 0.3; if (kind === 'cheer' || jolt > 0.1) { who.armL.rotation.z = -2.6 + Math.sin(s * 6) * 0.25; who.armR.rotation.z = 2.6 + Math.sin(s * 6) * 0.25; } else { who.armL.rotation.z = damp(who.armL.rotation.z, -0.12, 6, dt); who.armR.rotation.z = damp(who.armR.rotation.z, 0.12, 6, dt); } }
        else who.head.rotation.y = Math.sin(s * 0.5) * 0.4;
      });

      clouds.forEach(({ made, x }, i) => { made.position.x = x + Math.sin(t * 0.05 + i) * 2.4 + Math.sin(t * 0.023 + i * 2) * 1.5; });
      puffs.forEach((p) => { if (p.age > 1) { p.made.visible = false; return; } p.age += dt * 1.7; p.made.visible = true; p.made.position.x += p.vx * dt * (1 - p.age); p.made.position.z += p.vz * dt * (1 - p.age); p.made.position.y += dt * 0.9; p.made.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, p.age) * Math.PI) * p.size)); });
    },
  };
}
