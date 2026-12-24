import { Group } from 'three';
import { C, ball, box, cyl, group, mat, part, pill, ring, turn } from '../kit';

export type Person = { root: Group; body: Group; head: Group; armL: Group; armR: Group; legL: Group; legR: Group };

type PersonLook = { shirt?: string; trousers?: string; hat?: string | null; skin?: string; vest?: boolean; haris?: boolean; racer?: boolean };

// About 1.25 units tall, feet at zero, facing +z.
export function person(look: PersonLook = {}): Person {
  const skin = mat(look.haris ? '#c68a62' : look.skin ?? C.skin);
  const shirt = mat(look.haris ? C.butter : look.shirt ?? C.sky);
  const trousers = mat(look.trousers ?? C.dark);
  const shoe = mat(look.haris ? C.white : C.ink);

  const leg = (side: number) => {
    const made = part(pill(0.085, 0.2, trousers, 0, -0.17, 0), box(0.17, 0.1, 0.26, shoe, 0, -0.335, 0.035, 0.045));
    made.position.set(0.105 * side, 0.385, 0);
    return made;
  };
  const arm = (side: number) => {
    const made = part(pill(0.068, 0.13, shirt, 0, -0.09, 0), pill(0.055, 0.14, skin, 0, -0.24, 0), ball(0.072, skin, 0, -0.35, 0, 16));
    made.position.set(0.245 * side, 0.74, 0);
    made.rotation.z = 0.12 * side;
    return made;
  };
  const legL = leg(-1); const legR = leg(1); const armL = arm(-1); const armR = arm(1);

  const torso = group(box(0.4, 0.44, 0.27, shirt, 0, 0.6, 0, 0.12), box(0.36, 0.14, 0.25, trousers, 0, 0.41, 0, 0.06));
  if (look.vest) torso.add(box(0.42, 0.055, 0.285, mat(C.yellow), 0, 0.6, 0, 0.02), box(0.07, 0.36, 0.285, mat(C.yellow), -0.11, 0.63, 0, 0.02), box(0.07, 0.36, 0.285, mat(C.yellow), 0.11, 0.63, 0, 0.02));

  const head = part(ball(0.215, skin, 0, 0.17, 0, 28));
  head.position.y = 0.84;
  const ink = mat(C.hair);
  if (look.racer) {
    const helmet = ball(0.27, mat(C.butter, 'paint'), 0, 0.18, 0);
    head.add(helmet, turn(ring(0.262, 0.035, mat(C.red, 'paint'), 0, 0.2, 0), Math.PI / 2 - 0.1, 0, 0), box(0.4, 0.13, 0.16, mat(C.ink, 'glass'), 0, 0.17, 0.17, 0.06));
  } else if (look.haris) {
    // Full dark hair, a short beard and the heavy black glasses from the portrait.
    const cap = ball(0.228, ink, 0, 0.215, -0.035, 24); cap.scale.set(1.03, 0.9, 1);
    head.add(cap);
    for (const [x, y, z, r] of [[-0.15, 0.33, 0.1, 0.06], [-0.08, 0.365, 0.12, 0.065], [0, 0.375, 0.125, 0.068], [0.08, 0.365, 0.12, 0.065], [0.15, 0.33, 0.1, 0.06], [-0.1, 0.385, 0.03, 0.07], [0.02, 0.4, 0.03, 0.075], [0.12, 0.38, 0.02, 0.065], [-0.05, 0.385, -0.08, 0.075], [0.08, 0.38, -0.08, 0.07]]) head.add(ball(r, ink, x, y, z, 14));
    // The beard follows the jaw and leaves the cheeks and mouth clear.
    const beard = ball(0.196, mat('#241a14'), 0, 0.09, 0.018, 24); beard.scale.set(1.04, 0.66, 1.04);
    head.add(beard, box(0.11, 0.03, 0.03, mat('#c17a66'), 0, 0.108, 0.203, 0.012), box(0.13, 0.022, 0.03, mat('#241a14'), 0, 0.137, 0.205, 0.01));
    const nose = ball(0.036, skin, 0, 0.172, 0.215, 12); head.add(nose);
    const frame = mat('#0b0b0d', 'paint');
    for (const side of [-1, 1]) {
      const lens = ring(0.066, 0.017, frame, 0.088 * side, 0.21, 0.2); lens.scale.set(1.12, 0.92, 1);
      head.add(lens, ball(0.02, ink, 0.088 * side, 0.21, 0.197, 10), box(0.02, 0.022, 0.2, frame, 0.19 * side, 0.225, 0.1, 0.008));
    }
    head.add(box(0.05, 0.02, 0.02, frame, 0, 0.225, 0.215, 0.008));
  } else {
    head.add(ball(0.024, ink, -0.075, 0.18, 0.2, 10), ball(0.024, ink, 0.075, 0.18, 0.2, 10));
    if (look.hat === null) { const cap = ball(0.228, ink, 0, 0.21, -0.025, 20); cap.scale.y = 0.86; head.add(cap); }
    else {
      const colour = mat(look.hat ?? C.yellow, 'paint');
      const dome = ball(0.232, colour, 0, 0.235, 0, 24); dome.scale.y = 0.84;
      head.add(dome, cyl(0.255, 0.265, 0.032, colour, 0, 0.225, 0.015), box(0.05, 0.05, 0.4, colour, 0, 0.42, 0, 0.022));
    }
  }
  const body = part(torso, head, armL, armR);
  const root = part(body, legL, legR);
  return { root, body, head, armL, armR, legL, legR };
}

export function walk(p: Person, phase: number, amount = 0.6) {
  p.legL.rotation.x = Math.sin(phase) * amount;
  p.legR.rotation.x = -Math.sin(phase) * amount;
  p.armL.rotation.x = -Math.sin(phase) * amount * 0.8;
  p.armR.rotation.x = Math.sin(phase) * amount * 0.8;
  p.body.position.y = Math.abs(Math.cos(phase)) * 0.035;
}

export function sit(p: Person) {
  p.legL.rotation.x = -Math.PI / 2 + 0.12;
  p.legR.rotation.x = -Math.PI / 2 + 0.02;
}
