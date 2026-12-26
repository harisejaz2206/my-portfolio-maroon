/** Shared by everything that is drawn: the camera, the light, the studio around the car, and the shape in the tunnel. */
const SCENE = /* wgsl */ `
struct View {
  camera: mat4x4f, sunView: mat4x4f, inverse: mat4x4f, eye: vec4f, sun: vec4f, paper: vec4f,
  boxMin: vec4f, boxSize: vec4f, air: vec4f, airSize: vec4f, mode: vec4f, belt: vec4f,
};
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var linear3: sampler;
@group(0) @binding(2) var shape: texture_3d<f32>;
@group(0) @binding(3) var wind: texture_3d<f32>;
@group(0) @binding(4) var shadow: texture_depth_2d;
@group(0) @binding(5) var near: sampler_comparison;

fn crowd(p: vec3f) -> f32 {
  let uvw = ((view.inverse * vec4f(p, 1.0)).xyz - view.boxMin.xyz) / view.boxSize.xyz;
  let edge = smoothstep(vec3f(0.0), vec3f(0.06), uvw) * smoothstep(vec3f(0.0), vec3f(0.06), 1.0 - uvw);
  return textureSampleLevel(shape, linear3, uvw, 0.0).g * edge.x * edge.y * edge.z;
}
fn lit(p: vec3f, n: vec3f, spin: f32) -> f32 {
  let q = view.sunView * vec4f(p + n * 0.018, 1.0); let uv = q.xy * vec2f(0.5, -0.5) + 0.5; var s = 0.0;
  for (var i = 0; i < 14; i++) {
    let a = spin + f32(i) * 2.39996; let r = sqrt((f32(i) + 0.5) / 14.0) * 0.0032;
    s += textureSampleCompareLevel(shadow, near, uv + vec2f(cos(a), sin(a)) * r, q.z - 0.0012);
  }
  return select(s / 14.0, 1.0, any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)));
}
fn noise(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(0.06711056, 0.00583715)))); }
fn panel(q: vec2f, centre: vec2f, half: vec2f, soft: f32) -> f32 {
  let d = abs(q - centre) - half; return (1.0 - smoothstep(-soft, soft, d.x)) * (1.0 - smoothstep(-soft, soft, d.y));
}
// A photo studio: two long lamps over the tunnel and one big soft window behind the camera.
fn studio(d: vec3f, rough: f32) -> vec3f {
  var c = mix(vec3f(0.018, 0.019, 0.026), vec3f(0.12, 0.125, 0.15), smoothstep(-0.25, 1.0, d.y));
  let soft = 0.05 + rough * 0.9;
  if (d.y > 0.02) {
    let q = d.xz / d.y;
    c += vec3f(1.0, 0.95, 0.86) * (panel(q, vec2f(0.0, 0.62), vec2f(3.4, 0.15), soft) + panel(q, vec2f(0.0, -0.75), vec2f(3.4, 0.13), soft)) * 3.4 / (1.0 + rough * 5.0);
  }
  if (d.z > 0.02) { c += vec3f(0.62, 0.74, 1.0) * panel(d.xy / d.z, vec2f(-0.7, 0.75), vec2f(1.5, 0.38), soft + 0.1) * 0.75 / (1.0 + rough * 2.0); }
  return c;
}
// Keeps strong colours strong: only the very brightest parts roll off to white.
fn finish(colour: vec3f) -> vec3f {
  var c = max(colour, vec3f(0.0)); let peak = max(c.r, max(c.g, c.b));
  if (peak > 0.76) { let d = 0.24; let next = 1.0 - d * d / (peak + d - 0.76); c *= next / peak; let g = 1.0 - 1.0 / (0.15 * (peak - next) + 1.0); c = mix(c, vec3f(next), g); }
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}
// Air speed as a colour. Cream is the wind as it arrived, red has been held back, blue has been hurried along.
fn speedColour(s: f32) -> vec3f {
  let cream = vec3f(1.0, 0.84, 0.6); let red = vec3f(1.0, 0.062, 0.018); let blue = vec3f(0.1, 0.36, 1.0);
  return select(mix(cream, blue, smoothstep(1.05, 1.32, s)), mix(red, cream, smoothstep(0.3, 0.92, s)), s < 1.0);
}
fn inTunnel(p: vec3f) -> vec3f { return (p - view.air.xyz) / view.airSize.xyz; }
`;

export const BODY = /* wgsl */ `${SCENE}
struct Finish { colour: vec3f, rough: f32, metal: f32, coat: f32, glow: f32, spare: f32 };
@group(1) @binding(0) var<storage, read> parts: array<mat4x4f>;
@group(1) @binding(1) var<storage, read> finishes: array<Finish>;
struct Out { @builtin(position) clip: vec4f, @location(0) world: vec3f, @location(1) normal: vec3f, @location(2) @interpolate(flat) finish: u32, @location(3) flip: f32 };
fn place(position: vec3f, normal: vec3f, kind: vec2f, mirror: f32) -> Out {
  var out: Out; let m = parts[u32(kind.y)]; out.world = (m * vec4f(position, 1.0)).xyz; out.normal = (m * vec4f(normal, 0.0)).xyz;
  out.finish = u32(kind.x); out.flip = mirror; var p = out.world; p.y *= mirror; out.clip = view.camera * vec4f(p, 1.0); return out;
}
@vertex fn solid(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: vec2f) -> Out { return place(p, n, k, 1.0); }
@vertex fn mirrored(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: vec2f) -> Out { return place(p, n, k, -1.0); }
@vertex fn shade(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: vec2f) -> @builtin(position) vec4f { return view.sunView * (parts[u32(k.y)] * vec4f(p, 1.0)); }

@fragment fn paint(in: Out) -> @location(0) vec4f {
  let f = finishes[in.finish]; let p = in.world; var n = normalize(in.normal);
  if (in.flip < 0.0 && p.y < 0.0) { discard; }
  // For the reflection in the floor, look from below the floor.
  let eye = vec3f(view.eye.x, view.eye.y * in.flip, view.eye.z); let v = normalize(eye - p); if (dot(n, v) < 0.0) { n = -n; }
  if (f.glow > 0.5) { return vec4f(finish(f.colour * (0.5 + 1.6 * view.mode.w)), 1.0); }
  var colour = f.colour; var rough = f.rough; var metal = f.metal; var coat = f.coat;
  let paint = view.mode.x * (1.0 - f.spare);
  if (paint > 0.001) {
    // Paint the body with the pressure of the air right next to it.
    let push = textureSampleLevel(wind, linear3, inTunnel(p + n * 0.1), 0.0).a;
    let blue = vec3f(0.025, 0.16, 0.95); let cream = vec3f(1.0, 0.8, 0.52); let red = vec3f(1.0, 0.045, 0.012); let yellow = vec3f(1.0, 0.5, 0.03);
    var tone = mix(cream, yellow, smoothstep(0.1, 0.3, push)); tone = mix(tone, red, smoothstep(0.28, 0.6, push)); tone = mix(tone, blue, smoothstep(0.02, 0.5, -push));
    colour = mix(colour, tone, paint); rough = mix(rough, 0.55, paint); metal *= 1.0 - paint; coat *= 1.0 - 0.6 * paint;
  }
  let shade = clamp(1.32 - 0.72 * (crowd(p + n * 0.12) + crowd(p + n * 0.3) * 0.8 + crowd(p + n * 0.6) * 0.5), 0.12, 1.0);
  let l = view.sun.xyz; let h = normalize(l + v); let nl = max(dot(n, l), 0.0); let nh = max(dot(n, h), 0.0); let vh = max(dot(v, h), 0.0); let nv = max(dot(n, v), 0.001);
  let sun = lit(p, n, noise(in.clip.xy) * 6.283) * nl;
  let f0 = mix(vec3f(0.04), colour, metal); let a = max(rough * rough, 0.02); let d = nh * nh * (a * a - 1.0) + 1.0;
  let spec = (a * a / (3.1416 * d * d)) * 0.25 / max(0.2, (nl + nv) * 0.5);
  let fresnel = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0); let edge = f0 + (max(vec3f(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  let r = reflect(-v, n); let sky = mix(vec3f(0.1, 0.09, 0.09), vec3f(0.36, 0.4, 0.5), n.y * 0.5 + 0.5) + vec3f(0.1, 0.12, 0.18) * max(n.z, 0.0);
  var c = colour * (1.0 - metal) * (sky * shade + vec3f(1.0, 0.93, 0.82) * 2.5 * sun) + colour * metal * sky * 0.75 * shade + fresnel * spec * sun * vec3f(2.6, 2.4, 2.1) * 1.4;
  let open = mix(1.0, smoothstep(0.1, 0.8, shade), 0.85);
  c += edge * studio(r, rough) * open;
  if (coat > 0.0) { let k = (0.04 + 0.96 * pow(1.0 - nv, 5.0)) * coat; c = c * (1.0 - k) + studio(r, 0.09) * k * open; }
  if (in.flip < 0.0) { return vec4f(finish(c * exp(-p.y * 1.5)), 1.0); }
  return vec4f(finish(c), 1.0);
}

struct Sign { @builtin(position) clip: vec4f, @location(0) uv: vec2f, @location(1) world: vec3f, @location(2) normal: vec3f };
@group(2) @binding(0) var letters: texture_2d<f32>;
@group(2) @binding(1) var<uniform> owner: vec4f;
@vertex fn sign(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f) -> Sign {
  let m = parts[u32(owner.x)]; var out: Sign; out.normal = (m * vec4f(n, 0.0)).xyz; out.world = (m * vec4f(p, 1.0)).xyz + normalize(out.normal) * 0.012; out.uv = uv; out.clip = view.camera * vec4f(out.world, 1.0); return out;
}
@fragment fn letter(in: Sign) -> @location(0) vec4f {
  // Four samples to a pixel, so small lettering stays clean from far away.
  let a = dpdx(in.uv) * 0.25; let b = dpdy(in.uv) * 0.25;
  let ink = (textureSample(letters, linear3, in.uv + a + b) + textureSample(letters, linear3, in.uv + a - b) + textureSample(letters, linear3, in.uv - a + b) + textureSample(letters, linear3, in.uv - a - b)) * 0.25; let n = normalize(in.normal); let sun = lit(in.world, n, noise(in.clip.xy) * 6.283) * max(dot(n, view.sun.xyz), 0.0);
  if (dot(n, view.eye.xyz - in.world) < 0.0) { discard; }
  return vec4f(finish(pow(ink.rgb / max(ink.a, 0.004), vec3f(2.2)) * (0.4 + 2.2 * sun)), ink.a);
}`;

export const FLOOR = /* wgsl */ `${SCENE}
struct Out { @builtin(position) clip: vec4f, @location(0) world: vec3f };
@vertex fn ground(@builtin(vertex_index) i: u32) -> Out {
  let c = vec2f(f32(i & 1u), f32(i >> 1u)) * 2.0 - 1.0; var out: Out; out.world = vec3f(c.x * 16.0, 0.0, c.y * 12.0 - 1.0); out.clip = view.camera * vec4f(out.world, 1.0); return out;
}
@fragment fn floor(in: Out) -> @location(0) vec4f {
  let p = in.world; let up = vec3f(0.0, 1.0, 0.0); let v = normalize(view.eye.xyz - p);
  let shade = clamp(1.15 - 0.95 * (crowd(p + up * 0.06) + crowd(p + up * 0.2) + crowd(p + up * 0.45) * 0.6), 0.05, 1.0);
  let sun = lit(p, up, noise(in.clip.xy) * 6.283);
  // The belt runs under the car at the speed of the wind, as it does in a real tunnel.
  let half = view.belt.y; let w = fwidth(p.z) + 0.004; let on = 1.0 - smoothstep(half - w, half + w, abs(p.z)); let rim = smoothstep(half - 0.07 - w, half - 0.07 + w, abs(p.z)) * on;
  let wx = fwidth(p.x) + 0.01; let s = abs(fract((p.x - view.belt.x) / 1.2) - 0.5) * 1.2; let bar = (1.0 - smoothstep(0.1 - wx, 0.1 + wx, 0.6 - s)) * on * (1.0 - rim) * (1.0 - smoothstep(half - 0.3, half - 0.3 + w, abs(p.z))) * smoothstep(half - 0.5, half - 0.5 + w, abs(p.z));
  var c = mix(vec3f(0.021, 0.022, 0.032), vec3f(0.032, 0.034, 0.047), on);
  c = mix(c, vec3f(1.0, 0.062, 0.018) * 0.5, rim); c = mix(c, vec3f(1.0, 0.84, 0.6) * 0.42, bar * view.belt.z);
  c *= 0.42 * shade + 0.95 * sun * mix(0.75, 1.0, shade);
  let away = length((p.xz - vec2f(0.0, -0.4)) / vec2f(8.2, 4.6)); let near = 1.0 - smoothstep(0.35, 1.0, away);
  let fresnel = 0.09 + 0.5 * pow(1.0 - max(v.y, 0.0), 4.0);
  // Anything behind this glassy floor is the mirrored car, so let a little of it through.
  let paper = view.paper.rgb; let sheen = (1.0 - fresnel * near * on * 0.9);
  return vec4f(mix(paper, finish(c), near), sheen);
}`;

export const SMOKE = /* wgsl */ `${SCENE}
struct Lines { count: f32, long: f32, head: f32, wide: f32, dt: f32, born: f32, speed: f32, time: f32, end: vec4f };
@group(1) @binding(0) var<uniform> lines: Lines;
@group(1) @binding(1) var<storage, read> points: array<vec4f>;
struct Out { @builtin(position) clip: vec4f, @location(0) across: f32, @location(1) world: vec3f, @location(2) speed: f32, @location(3) side: vec3f, @location(4) out: vec3f, @location(5) here: f32 };
fn point(line: i32, age: i32) -> vec4f { let m = i32(lines.long); return points[line * m + (i32(lines.head) - age + m * 4) % m]; }
// The line is drawn through the average of its neighbours, so it reads as one smooth thread.
fn eased(line: i32, age: i32) -> vec4f {
  let last = i32(lines.long) - 1; let here = point(line, clamp(age, 0, last)); var sum = here * 3.0; var weight = 3.0;
  for (var k = 1; k <= 3; k++) { let w = 3.0 - f32(k) * 0.7; for (var s = -1; s <= 1; s += 2) { let q = point(line, clamp(age + k * s, 0, last)); if (q.y > -10.0 && distance(q.xyz, here.xyz) < 0.3) { sum += q * w; weight += w; } } }
  return select(sum / weight, here, here.y < -10.0);
}
struct Thread { p: vec3f, along: vec3f, wide: f32, speed: f32 };
fn thread(i: u32, k: u32) -> Thread {
  var t: Thread; let age = i32(k) + select(0, 1, (i & 1u) == 1u); let line = i32(k / u32(lines.long)); let a = age - line * i32(lines.long);
  let here = eased(line, a); let older = eased(line, min(a + 1, i32(lines.long) - 1)); let newer = eased(line, max(a - 1, 0));
  t.p = here.xyz; t.speed = here.w; let d = older.xyz - newer.xyz; let far = length(d); t.along = d / max(far, 1e-5);
  let gone = here.y < -10.0 || older.y < -10.0 || newer.y < -10.0;
  // A line pulled too thin breaks, as smoke does.
  let hold = (1.0 - smoothstep(0.16, 0.42, far)) * smoothstep(0.04, 0.16, here.w);
  t.wide = select(lines.wide * (1.0 - 0.4 * view.mode.x) * hold * (1.0 - smoothstep(lines.end.x, lines.end.y, here.x)), 0.0, gone); return t;
}
@vertex fn ribbon(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Out {
  let t = thread(i, k); let v = normalize(view.eye.xyz - t.p); let side = normalize(cross(t.along, v) + vec3f(1e-6)); let s = select(-1.0, 1.0, (i & 2u) == 2u);
  var out: Out; out.world = t.p + side * s * t.wide; out.across = s; out.side = side; out.out = normalize(cross(side, t.along) + vec3f(1e-6)); if (dot(out.out, v) < 0.0) { out.out = -out.out; } out.speed = t.speed; out.here = t.wide;
  out.clip = view.camera * vec4f(out.world, 1.0); return out;
}
@vertex fn shade(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
  let t = thread(i, k); let side = normalize(cross(t.along, view.sun.xyz) + vec3f(1e-6)); let s = select(-1.0, 1.0, (i & 2u) == 2u); return view.sunView * vec4f(t.p + side * s * t.wide * 0.8, 1.0);
}
@fragment fn silk(in: Out) -> @location(0) vec4f {
  if (in.here < 0.0004) { discard; }
  let n = normalize(in.side * in.across + in.out * sqrt(max(0.0, 1.0 - in.across * in.across))); let v = normalize(view.eye.xyz - in.world); let l = view.sun.xyz;
  let sun = lit(in.world, n, noise(in.clip.xy) * 6.283) * max(dot(n, l) * 0.75 + 0.25, 0.0); let shade = clamp(1.25 - 0.8 * crowd(in.world + n * 0.12), 0.25, 1.0);
  let colour = speedColour(in.speed); let shine = pow(max(dot(n, normalize(l + v)), 0.0), 40.0);
  return vec4f(finish(colour * (vec3f(0.42, 0.44, 0.5) * shade + 1.25 * sun) + shine * sun * 0.35), 1.0);
}`;

/** Carries every point of every smoke line along with the air. */
export const CARRY = /* wgsl */ `
struct Lines { count: f32, long: f32, head: f32, wide: f32, dt: f32, born: f32, speed: f32, time: f32, end: vec4f };
struct Tunnel { origin: vec4f, size: vec4f };
@group(0) @binding(0) var<uniform> lines: Lines;
@group(0) @binding(1) var<uniform> tunnel: Tunnel;
@group(0) @binding(2) var<storage, read_write> points: array<vec4f>;
@group(0) @binding(3) var<storage, read> jets: array<vec4f>;
@group(0) @binding(4) var wind: texture_3d<f32>;
@group(0) @binding(5) var linear3: sampler;
fn blow(p: vec3f) -> vec3f { return textureSampleLevel(wind, linear3, (p - tunnel.origin.xyz) / tunnel.size.xyz, 0.0).xyz; }
@compute @workgroup_size(64) fn carry(@builtin(global_invocation_id) id: vec3u) {
  let m = u32(lines.long); let i = id.x; if (i >= m * u32(lines.count)) { return; }
  let line = i / m; let slot = i32(i % m); let age = (i32(lines.head) - slot + i32(m)) % i32(m); let born = i32(lines.born);
  var q = points[i]; var dt = lines.dt;
  // The newest points leave the jet one after another within the frame, so the line has even spacing.
  if (age < born) { q = vec4f(jets[line].xyz, 1.0); dt = lines.dt * f32(age) / f32(max(born, 1)); }
  if (q.y < -10.0) { return; }
  let one = blow(q.xyz); let mid = blow(q.xyz + one * lines.speed * dt * 0.5); var p = q.xyz + mid * lines.speed * dt; p.y = max(p.y, 0.02);
  let rate = length(mid); q = vec4f(p, mix(q.w, rate, 1.0 - exp(-7.0 * dt)));
  if (p.x > tunnel.origin.x + tunnel.size.x - 0.1) { q.y = -99.0; }
  points[i] = q;
}`;
