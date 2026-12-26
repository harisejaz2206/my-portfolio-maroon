import { Matrix4, Ray, Raycaster, Vector2, Vector3 } from 'three';
import { C, bar, box, clamp, cyl, damp, group, mat, part, turn } from '../three/kit';
import { STRIDE, bodyFrom, makeBody, type Body, type Kind, type Surface } from './body';
import { Flow, grid } from './flow';
import { Kit, isSmall, ortho, lookAt, openGpu, perspective, times, type Gpu, type Vec3 } from './gpu';
import { BODY, CARRY, FLOOR, SMOKE } from './shaders';

const DEPTH = 'depth24plus'; const SAMPLES = 4; const SHADOW = 2048;
const SUN: Vec3 = [-0.42, 0.8, 0.43];
const RAKE = -3.72; const BELT = 1.42;

type Drawn = { buffer: GPUBuffer; count: number; parts: GPUBuffer; set: GPUBindGroup; signs: { buffer: GPUBuffer; count: number; set: GPUBindGroup }[]; made: Surface };
type Standing = Drawn & { body: Body; texture: GPUTexture };

/** The wind tunnel in the Red Bull section: the air, whatever stands in it, and the smoke that shows where the air goes. */
export class Tunnel {
  live = false; still = false; yaw = Math.PI; pressure = 0; showPressure = false; wind = 1;
  onLost?: () => void;
  private kit: Kit; private flow: Flow; private bodies = new Map<Kind, Standing>(); private now: Standing; private kind: Kind = 'car'; private next: Kind | null = null;
  private rake: Drawn; private rakeRoot = group(); private height = 0.66; private wantHeight = 0.66;
  private view: GPUBuffer; private viewData = new Float32Array(16 * 3 + 9 * 4); private viewSet!: GPUBindGroup; private shadeSet!: GPUBindGroup;
  private pipes; private layouts; private shadow: GPUTexture; private samples: GPUTexture | null = null; private depth: GPUTexture | null = null; private smooth: GPUSampler; private near: GPUSampler;
  private lines: GPUBuffer; private lineData = new Float32Array(12); private points: GPUBuffer; private jets: GPUBuffer; private jetData: Float32Array; private lineSet: GPUBindGroup; private carrySet: GPUBindGroup; private carryPipe;
  private count: number; private long: number; private head = 0; private due = 0;
  private wantYaw = Math.PI; private spin = 0; private offset = 0; private wantOffset = 0; private hop = 0; private gust = 0; private belt = 0; private time = 0; private last = 0; private loop = 0; private slow = 0; private timing = false; private sharp = 1; private effort = 1;
  private sway = [0, 0]; private aim = [0, 0]; private held: 'body' | 'rake' | null = null; private point = new Vector2(); private camera = new Matrix4(); private eye: Vec3 = [0, 0, 1];
  private stops: (() => void)[] = []; private moved = true; private quiet = 0;

  static async open(canvas: HTMLCanvasElement, still: boolean) {
    const gpu = await openGpu(canvas).catch(() => null);
    return gpu ? new Tunnel(canvas, gpu, still) : null;
  }

  private constructor(private canvas: HTMLCanvasElement, private gpu: Gpu, still: boolean) {
    const { device, format } = gpu; const kit = new Kit(gpu); this.kit = kit; this.still = still; const small = isSmall();
    void device.lost.then((info) => { if (info.reason !== 'destroyed') this.onLost?.(); });
    this.flow = new Flow(kit, grid(small));
    this.smooth = device.createSampler({ magFilter: 'linear', minFilter: 'linear' }); this.near = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
    this.view = kit.uniform(this.viewData.length); this.shadow = kit.texture(SHADOW, SHADOW, 'depth32float', GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING);

    // Bind group layouts, written out because three pipelines share them.
    const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT; const frag = GPUShaderStage.FRAGMENT;
    const scene = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: both, buffer: {} }, { binding: 1, visibility: frag, sampler: {} }, { binding: 2, visibility: frag, texture: { viewDimension: '3d' } }, { binding: 3, visibility: frag, texture: { viewDimension: '3d' } },
      { binding: 4, visibility: frag, texture: { sampleType: 'depth' } }, { binding: 5, visibility: frag, sampler: { type: 'comparison' } } ] });
    const plain = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: both, buffer: {} }] });
    const skin = device.createBindGroupLayout({ entries: [0, 1].map((binding) => ({ binding, visibility: both, buffer: { type: 'read-only-storage' as const } })) });
    const sign = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: frag, texture: {} }, { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: {} }] });
    const silk = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} }, { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }] });
    this.layouts = { scene, plain, skin, sign, silk };
    const layout = (...groups: GPUBindGroupLayout[]) => device.createPipelineLayout({ bindGroupLayouts: groups });
    const body = kit.module(BODY); const floor = kit.module(FLOOR); const smoke = kit.module(SMOKE);
    const buffers: GPUVertexBufferLayout[] = [{ arrayStride: STRIDE * 4, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }, { shaderLocation: 2, offset: 24, format: 'float32x2' }] }];
    const multisample = { count: SAMPLES }; const depthStencil: GPUDepthStencilState = { format: DEPTH, depthCompare: 'less', depthWriteEnabled: true };
    const over: GPUBlendState = { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' }, alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'max' } };
    const draw = (entryPoint: string) => device.createRenderPipeline({ layout: layout(scene, skin), vertex: { module: body, entryPoint, buffers }, fragment: { module: body, entryPoint: 'paint', targets: [{ format }] }, primitive: { topology: 'triangle-list' }, depthStencil, multisample });
    const deep: GPUDepthStencilState = { format: 'depth32float', depthCompare: 'less', depthWriteEnabled: true };
    this.pipes = {
      solid: draw('solid'), mirrored: draw('mirrored'),
      sign: device.createRenderPipeline({ layout: layout(scene, skin, sign), vertex: { module: body, entryPoint: 'sign', buffers }, fragment: { module: body, entryPoint: 'letter', targets: [{ format, blend: over }] }, depthStencil: { ...depthStencil, depthWriteEnabled: false, depthBias: -4 }, multisample }),
      floor: device.createRenderPipeline({ layout: layout(scene), vertex: { module: floor, entryPoint: 'ground' }, fragment: { module: floor, entryPoint: 'floor', targets: [{ format, blend: over }] }, primitive: { topology: 'triangle-strip' }, depthStencil, multisample }),
      silk: device.createRenderPipeline({ layout: layout(scene, silk), vertex: { module: smoke, entryPoint: 'ribbon' }, fragment: { module: smoke, entryPoint: 'silk', targets: [{ format }] }, primitive: { topology: 'triangle-strip' }, depthStencil, multisample }),
      castBody: device.createRenderPipeline({ layout: layout(plain, skin), vertex: { module: body, entryPoint: 'shade', buffers }, depthStencil: deep }),
      castSilk: device.createRenderPipeline({ layout: layout(plain, silk), vertex: { module: smoke, entryPoint: 'shade' }, primitive: { topology: 'triangle-strip' }, depthStencil: deep }),
    };

    // The smoke: rows of jets on a rake, each one leaving an unbroken line
    const across = small ? 11 : 17; const rows = small ? 2 : 3; const step = 0.17; this.count = across * rows; this.long = small ? 260 : 420;
    this.jetData = new Float32Array(this.count * 4); for (let i = 0; i < this.count; i += 1) { const a = i % across; const r = Math.floor(i / across); this.jetData.set([RAKE + 0.14, (r - (rows - 1) / 2) * step, ((a + (r % 2) * 0.5 - (across - 0.5) / 2 + 0.25) / across) * 2.3, 0], i * 4); }
    this.jets = kit.storage(this.jetData.byteLength); this.points = kit.storage(this.count * this.long * 16, new Float32Array(this.count * this.long * 4).fill(-99)); this.lines = kit.uniform(12);
    this.lineSet = device.createBindGroup({ layout: silk, entries: [{ binding: 0, resource: { buffer: this.lines } }, { binding: 1, resource: { buffer: this.points } }] });
    const { nx, ny, nz, cell, origin } = this.flow.grid; const tunnel = kit.uniform(8); device.queue.writeBuffer(tunnel, 0, new Float32Array([...origin, 0, nx * cell, ny * cell, nz * cell, 0]));
    this.carryPipe = kit.compute(kit.module(CARRY), 'carry'); this.carrySet = kit.bind(this.carryPipe, [this.lines, tunnel, this.points, this.jets, this.flow.wind.createView(), this.smooth]);

    const steel = mat('#3a3d49', 'metal'); const red = mat(C.red, 'paint'); const holder = part();
    for (let r = 0; r < rows; r += 1) holder.add(bar([RAKE, (r - (rows - 1) / 2) * step, -1.34], [RAKE, (r - (rows - 1) / 2) * step, 1.34], 0.016, steel));
    for (let i = 0; i < this.count; i += 1) holder.add(turn(cyl(0.011, 0.018, 0.13, steel, RAKE + 0.07, this.jetData[i * 4 + 1], this.jetData[i * 4 + 2], 8), 0, 0, -Math.PI / 2));
    for (const z of [-1.36, 1.36]) holder.add(box(0.13, rows * step + 0.06, 0.08, red, RAKE, 0, z, 0.03));
    this.rakeRoot.add(holder); for (const z of [-1.36, 1.36]) this.rakeRoot.add(box(0.05, 1.72, 0.04, steel, RAKE, 0.86, z, 0.01), box(0.26, 0.05, 0.2, steel, RAKE, 0.025, z, 0.015));
    this.rake = this.upload(bodyFrom(this.rakeRoot, true));
    this.now = this.stand('car'); this.enter(this.now);

    const sized = new ResizeObserver(() => { this.resize(); if (!this.live) this.render(0); }); sized.observe(canvas); this.stops.push(() => sized.disconnect());
    const seen = new IntersectionObserver(([entry]) => { this.live = entry.isIntersecting && !this.still; if (this.live) this.wake(); }, { rootMargin: '60px' }); seen.observe(canvas); this.stops.push(() => seen.disconnect());
    const back = () => { if (!document.hidden && this.live) this.wake(); }; document.addEventListener('visibilitychange', back); this.stops.push(() => document.removeEventListener('visibilitychange', back));
    this.listen(); this.resize(); this.settle(still ? 260 : 2); this.render(0);
  }

  // ---- What stands in the tunnel ----
  private upload(made: Surface): Drawn {
    const { kit, gpu: { device } } = this; const buffer = device.createBuffer({ size: made.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(buffer, 0, made.vertices);
    const parts = kit.storage(made.parts.length * 64); const finishes = kit.storage(made.materials.byteLength, made.materials);
    const set = device.createBindGroup({ layout: this.layouts.skin, entries: [{ binding: 0, resource: { buffer: parts } }, { binding: 1, resource: { buffer: finishes } }] });
    const signs = made.signs.map((one) => {
      const face = device.createTexture({ size: [one.image.width, one.image.height], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT }); device.queue.copyExternalImageToTexture({ source: one.image }, { texture: face, premultipliedAlpha: true }, [one.image.width, one.image.height]);
      const corners = device.createBuffer({ size: one.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(corners, 0, one.vertices);
      const owner = kit.uniform(4); device.queue.writeBuffer(owner, 0, new Float32Array([one.part, 0, 0, 0]));
      return { buffer: corners, count: one.vertices.length / STRIDE, set: device.createBindGroup({ layout: this.layouts.sign, entries: [{ binding: 0, resource: face.createView() }, { binding: 1, resource: { buffer: owner } }] }) };
    });
    return { buffer, count: made.count, parts, set, signs, made };
  }

  private stand(kind: Kind): Standing {
    const known = this.bodies.get(kind); if (known) return known;
    const body = makeBody(kind); const { nx, ny, nz, data } = body.voxels; const { device } = this.gpu;
    const texture = device.createTexture({ size: [nx, ny, nz], dimension: '3d', format: 'rg8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    device.queue.writeTexture({ texture }, data as unknown as BufferSource, { bytesPerRow: nx * 2, rowsPerImage: ny }, [nx, ny, nz]);
    const made = { ...this.upload(body), body, texture }; this.bodies.set(kind, made); return made;
  }

  private enter(one: Standing) {
    const { device } = this.gpu; const { voxels } = one.body; this.now = one;
    this.flow.shape(one.texture, this.smooth, voxels.min, voxels.size); this.moved = true;
    this.viewSet = device.createBindGroup({ layout: this.layouts.scene, entries: [{ binding: 0, resource: { buffer: this.view } }, { binding: 1, resource: this.smooth }, { binding: 2, resource: one.texture.createView() }, { binding: 3, resource: this.flow.wind.createView() }, { binding: 4, resource: this.shadow.createView() }, { binding: 5, resource: this.near }] });
    this.shadeSet = device.createBindGroup({ layout: this.layouts.plain, entries: [{ binding: 0, resource: { buffer: this.view } }] });
  }

  /** Which way round the body faces the wind. The name is turned so that it can be read. */
  private get home() { return this.kind === 'name' ? 0 : Math.PI; }

  // ---- What a visitor can do ----
  /** Blows the current body away and rolls in another. */
  put(kind: Kind) { if (kind === (this.next ?? this.kind)) return; this.next = kind; if (this.still) { this.swap(); this.offset = this.wantOffset = 0; this.settle(260); this.render(0); } else { this.wantOffset = 11; } }
  private swap() { this.kind = this.next!; this.next = null; this.enter(this.stand(this.kind)); this.offset = -8; this.wantOffset = 0; this.wantYaw = this.yaw = this.home; }
  blow() { this.gust = 5; if (this.still) this.render(0); }
  paint(on: boolean) { this.showPressure = on; if (this.still) { this.pressure = on ? 1 : 0; this.render(0); } }
  rotate(by: number) { this.wantYaw += by; this.quiet = 6; this.nudge(); }
  lift(by: number) { this.wantHeight = clamp(this.wantHeight + by, 0.3, 1.42); this.nudge(); }
  private nudge() { if (!this.still) return; this.yaw = this.wantYaw; this.height = this.wantHeight; this.settle(200); this.render(0); }

  private ray(event: PointerEvent | Touch) {
    const rect = this.canvas.getBoundingClientRect(); const x = ((event.clientX - rect.left) / rect.width) * 2 - 1; const y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    const far = new Vector3(x, y, 0.9).applyMatrix4(this.camera.clone().invert()); const from = new Vector3(...this.eye); return new Ray(from, far.sub(from).normalize());
  }
  private under(event: PointerEvent | Touch, touch: boolean): 'body' | 'rake' | null {
    const ray = this.ray(event); const room = touch ? 0.35 : 0.15; const hit = new Vector3();
    const { size } = this.now.body; const turnBack = new Matrix4().makeRotationY(-this.yaw); const inner = ray.clone().applyMatrix4(turnBack);
    const inside = (r: Ray, min: Vector3, max: Vector3) => { const cast = new Raycaster(r.origin, r.direction); return cast.ray.intersectBox({ min, max, isBox3: true } as never, hit); };
    const rake = inside(ray, new Vector3(RAKE - room, this.height - 0.45 - room, -1.4), new Vector3(RAKE + room + 0.15, this.height + 0.45 + room, 1.4)); if (rake) return 'rake';
    return inside(inner, new Vector3(-size.x / 2, 0, -size.z / 2), new Vector3(size.x / 2, size.y + 0.1, size.z / 2)) ? 'body' : null;
  }

  private listen() {
    const { canvas } = this; const on = (target: EventTarget, type: string, run: (event: never) => void, options?: AddEventListenerOptions) => { target.addEventListener(type, run as EventListener, options); this.stops.push(() => target.removeEventListener(type, run as EventListener)); };
    on(canvas, 'touchstart', (event: TouchEvent) => { if (event.changedTouches[0] && this.under(event.changedTouches[0], true) === 'rake') event.preventDefault(); }, { passive: false });
    on(canvas, 'pointerdown', (event: PointerEvent) => { const what = this.under(event, event.pointerType !== 'mouse'); if (!what) return; this.held = what; this.point.set(event.clientX, event.clientY); canvas.setPointerCapture(event.pointerId); canvas.style.cursor = 'grabbing'; });
    on(canvas, 'pointermove', (event: PointerEvent) => {
      if (!this.held) { if (event.pointerType === 'mouse') { const what = this.under(event, false); canvas.style.cursor = what === 'body' ? 'grab' : what === 'rake' ? 'ns-resize' : ''; } return; }
      const dx = event.clientX - this.point.x; const dy = event.clientY - this.point.y; this.point.set(event.clientX, event.clientY);
      if (this.held === 'body') { this.spin = dx * 0.0085; this.wantYaw += this.spin; this.quiet = 6; } else this.lift(-dy * (8.6 / canvas.clientWidth));
    });
    const up = () => { if (!this.held) return; this.held = null; canvas.style.cursor = ''; this.nudge(); }; on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up);
    on(window, 'pointermove', (event: PointerEvent) => { if (event.pointerType === 'mouse') this.aim = [(event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1]; }, { passive: true });
  }

  // ---- The clock ----
  resize() {
    const { canvas, kit } = this; const rect = canvas.getBoundingClientRect(); if (!rect.width) return; const ratio = Math.min(window.devicePixelRatio || 1, 2) * this.sharp;
    const w = Math.round(rect.width * ratio); const h = Math.round(rect.height * ratio); if (this.samples && canvas.width === w && canvas.height === h) return; canvas.width = w; canvas.height = h;
    kit.drop(this.samples); kit.drop(this.depth); this.samples = kit.texture(w, h, this.gpu.format, GPUTextureUsage.RENDER_ATTACHMENT, SAMPLES); this.depth = kit.texture(w, h, DEPTH, GPUTextureUsage.RENDER_ATTACHMENT, SAMPLES);
  }
  private wake() { if (this.loop) return; this.last = 0; this.loop = requestAnimationFrame(this.tick); }
  private tick = (now: number) => {
    this.loop = 0; if (!this.live || document.hidden) return; this.loop = requestAnimationFrame(this.tick);
    const gap = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now;
    this.render(clamp(gap, 1 / 240, 1 / 20)); this.pace();
  };

  /**
   * Times the graphics chip itself, because a browser saving battery also draws fewer frames and that is no reason to look worse.
   * A device that cannot keep up first draws fewer pixels, then lets the air move more slowly.
   */
  private pace() {
    if (this.timing || this.time < 1) return; this.timing = true; const start = performance.now();
    void this.gpu.device.queue.onSubmittedWorkDone().then(() => {
      this.timing = false; const cost = performance.now() - start; this.slow = cost > 24 && cost < 400 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow < 25) return;
      this.slow = 0; if (this.sharp > 0.7) { this.sharp -= 0.15; this.resize(); } else this.effort = Math.max(0.35, this.effort - 0.2);
    }).catch(() => undefined);
  }

  /** Runs the air ahead of time without drawing it. */
  private settle(frames: number) { for (let i = 0; i < frames; i += 1) { const encoder = this.gpu.device.createCommandEncoder(); this.advance(encoder, 1 / 60); this.gpu.device.queue.submit([encoder.finish()]); } }

  private advance(encoder: GPUCommandEncoder, dt: number) {
    const { device } = this.gpu; this.time += dt; this.gust = Math.max(0, this.gust - dt); this.quiet = Math.max(0, this.quiet - dt);
    this.wind = damp(this.wind, this.gust > 0 ? 2.3 : 1, this.gust > 0 ? 2 : 1.1, dt);
    if (!this.held && !this.still && this.quiet === 0 && !this.next) { const home = this.home + Math.sin(this.time * 0.22) * 0.1; const gap = ((((home - this.wantYaw) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; this.wantYaw += gap * Math.min(1, dt * 0.5); }
    const before = this.yaw; this.yaw = damp(this.yaw, this.wantYaw, 9, dt); this.height = damp(this.height, this.wantHeight, 10, dt);
    const was = this.offset; if (this.next) { this.hop += dt; this.offset += this.hop * 26 * dt; if (this.offset > 10.5) { this.swap(); this.hop = 0; } } else this.offset = damp(this.offset, this.wantOffset, 3.2, dt);
    if (Math.abs(this.yaw - before) > 0.0004 || Math.abs(this.offset - was) > 0.0006) this.moved = true;

    const { body } = this.now; body.tick(dt, this.time, this.wind); body.root.rotation.y = this.yaw; body.root.position.set(this.offset, 0, 0); body.root.updateMatrixWorld(true);
    const inverse = body.root.matrixWorld.clone().invert(); this.flow.place(inverse.elements); this.viewData.set(inverse.elements, 32);
    this.flow.run(encoder, Math.min(8, Math.max(1, Math.round(dt * 330 * this.effort))), this.moved); this.moved = false;

    // Smoke leaves the rake at an even spacing whatever the frame rate.
    const speed = 3.1 * this.wind; this.due += dt * 130 * Math.sqrt(this.wind); const born = this.live || this.still ? Math.min(12, Math.floor(this.due)) : 0; this.due -= Math.floor(this.due); this.head = (this.head + born) % this.long; this.belt += speed * dt;
    const jets = this.jetData.slice(); for (let i = 0; i < this.count; i += 1) jets[i * 4 + 1] += this.height; device.queue.writeBuffer(this.jets, 0, jets);
    const { nx, cell, origin } = this.flow.grid; const right = origin[0] + nx * cell; this.lineData.set([this.count, this.long, this.head, 0.0135, dt, born, speed, this.time, right - 2.2, right - 0.3, 0, 0]); device.queue.writeBuffer(this.lines, 0, this.lineData);
    const pass = encoder.beginComputePass(); pass.setPipeline(this.carryPipe); pass.setBindGroup(0, this.carrySet); pass.dispatchWorkgroups(Math.ceil((this.count * this.long) / 64)); pass.end();
  }

  private look() {
    const { canvas, viewData } = this; const aspect = canvas.width / canvas.height; const slim = canvas.clientWidth < 700; const fov = (24 * Math.PI) / 180; const tan = Math.tan(fov / 2);
    const across = slim ? 5.9 : 8.6; const distance = Math.max(2.7 / 2 / tan, across / 2 / (tan * aspect)); const yaw = (slim ? -0.62 : -0.24) + this.sway[0] * 0.07; const pitch = 0.2 + this.sway[1] * 0.04;
    const target: Vec3 = slim ? [-0.5, 0.6, 0] : [0.02, 0.78, 0]; const eye: Vec3 = [target[0] + Math.sin(yaw) * Math.cos(pitch) * distance, target[1] + Math.sin(pitch) * distance, target[2] + Math.cos(yaw) * Math.cos(pitch) * distance]; this.eye = eye;
    const camera = times(perspective(fov, aspect, 0.5, 60), lookAt(eye, target)); this.camera.fromArray(camera); viewData.set(camera, 0);
    const from: Vec3 = [SUN[0] * 14, SUN[1] * 14, SUN[2] * 14]; viewData.set(times(ortho(-6.4, 7.4, -4.2, 4.2, 1, 30), lookAt(from, [0, 0, 0])), 16);
    const { nx, ny, nz, cell, origin } = this.flow.grid; const { voxels } = this.now.body; const l = Math.hypot(...SUN);
    viewData.set([...eye, 1, SUN[0] / l, SUN[1] / l, SUN[2] / l, 0, 21 / 255, 22 / 255, 28 / 255, 1, ...voxels.min, 0, ...voxels.size, 0, ...origin, 0, nx * cell, ny * cell, nz * cell, 0, this.pressure, 0, 0, Math.sin(this.time * 9) > 0 ? 1 : 0.15, this.belt % 1.2, BELT, 1, 0], 48);
  }

  render(dt: number) {
    const { device, context } = this.gpu; if (!this.samples || !this.depth) return; const encoder = device.createCommandEncoder();
    if (dt) { this.sway = [damp(this.sway[0], this.aim[0], 3, dt), damp(this.sway[1], this.aim[1], 3, dt)]; this.pressure = damp(this.pressure, this.showPressure ? 1 : 0, 5, dt); this.advance(encoder, dt); }
    this.look(); device.queue.writeBuffer(this.view, 0, this.viewData);
    this.rake.made.parts[1].position.y = this.height; this.rakeRoot.updateMatrixWorld(true);
    for (const one of [this.now, this.rake]) { const out = new Float32Array(one.made.parts.length * 16); one.made.parts.forEach((item, i) => out.set(item.matrixWorld.elements, i * 16)); device.queue.writeBuffer(one.parts, 0, out); }
    const segments = this.count * this.long; const things = [this.now, this.rake];

    const cast = encoder.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.shadow.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
    cast.setBindGroup(0, this.shadeSet); cast.setPipeline(this.pipes.castBody); for (const one of things) { cast.setBindGroup(1, one.set); cast.setVertexBuffer(0, one.buffer); cast.draw(one.count); }
    cast.setPipeline(this.pipes.castSilk); cast.setBindGroup(1, this.lineSet); cast.draw(4, segments); cast.end();

    const paper = { r: 21 / 255, g: 22 / 255, b: 28 / 255, a: 1 };
    const pass = encoder.beginRenderPass({ colorAttachments: [{ view: this.samples.createView(), resolveTarget: context.getCurrentTexture().createView(), clearValue: paper, loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: { view: this.depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
    pass.setBindGroup(0, this.viewSet);
    // First the car upside down, then the floor laid over it like dark glass, then everything standing on top.
    pass.setPipeline(this.pipes.mirrored); pass.setBindGroup(1, this.now.set); pass.setVertexBuffer(0, this.now.buffer); pass.draw(this.now.count);
    pass.setPipeline(this.pipes.floor); pass.draw(4);
    pass.setPipeline(this.pipes.solid); for (const one of things) { pass.setBindGroup(1, one.set); pass.setVertexBuffer(0, one.buffer); pass.draw(one.count); }
    pass.setPipeline(this.pipes.silk); pass.setBindGroup(1, this.lineSet); pass.draw(4, segments);
    pass.setPipeline(this.pipes.sign); pass.setBindGroup(1, this.now.set); if (this.pressure < 0.5) for (const one of this.now.signs) { pass.setBindGroup(2, one.set); pass.setVertexBuffer(0, one.buffer); pass.draw(one.count); }
    pass.end(); device.queue.submit([encoder.finish()]);
  }

  dispose() { this.live = false; cancelAnimationFrame(this.loop); this.stops.forEach((off) => off()); this.flow.dispose(); this.kit.dispose(); this.gpu.device.destroy(); }
}
