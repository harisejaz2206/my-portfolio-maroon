import {
  BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Raycaster, Scene, ShadowMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer, type Texture,
} from 'three';
import { clamp, damp } from './kit';

export type Mood = 'day' | 'noon' | 'plain' | 'sunset' | 'studio' | 'night';

type Look = {
  sky: string; floor: string; boxes: [string, number, [number, number, number], [number, number]][];
  env: number; sun: string; sunPower: number; from: [number, number, number]; hemi: number; shade: string; shadow: number; exposure: number;
};

const LOOKS: Record<Mood, Look> = {
  day: { sky: '#cfe0f7', floor: '#8fa9d4', boxes: [['#fff3d8', 5, [6, 9, 6], [7, 5]], ['#fff6e4', 3, [-8, 4, 9], [7, 7]]], env: 0.74, sun: '#ffeccb', sunPower: 2.9, from: [-10, 14, 16], hemi: 0.5, shade: '#0a2f78', shadow: 0.42, exposure: 1.02 },
  noon: { sky: '#f3f1ec', floor: '#e9c98c', boxes: [['#ffffff', 5, [4, 10, 5], [8, 5]], ['#ffffff', 2.6, [-9, 4, 5], [4, 8]]], env: 0.62, sun: '#fff6e4', sunPower: 2.8, from: [-8, 16, 10], hemi: 0.4, shade: '#8a4b00', shadow: 0.4, exposure: 1.0 },
  plain: { sky: '#f2f0ec', floor: '#d9b7a8', boxes: [['#ffffff', 5, [5, 9, 7], [8, 5]], ['#ffffff', 2.6, [-9, 4, 6], [5, 8]]], env: 0.66, sun: '#fffaf0', sunPower: 2.75, from: [-6, 13, 15], hemi: 0.35, shade: '#5a0b00', shadow: 0.42, exposure: 1.02 },
  sunset: { sky: '#f3efee', floor: '#e6b3a0', boxes: [['#fff6e6', 5, [9, 6, 6], [6, 6]], ['#ffffff', 2.6, [-8, 4, 8], [6, 7]]], env: 0.66, sun: '#ffefd8', sunPower: 2.75, from: [-10, 13, 12], hemi: 0.35, shade: '#7a1d10', shadow: 0.4, exposure: 1.03 },
  studio: { sky: '#3a4258', floor: '#14161f', boxes: [['#ffffff', 11, [0, 9, 0], [16, 1.6]], ['#ffffff', 7, [0, 7, 7], [18, 1]], ['#ffd9b0', 5, [-10, 3, 2], [2, 8]], ['#bcd6ff', 5, [10, 3, -2], [2, 8]]], env: 1, sun: '#ffffff', sunPower: 2.1, from: [-6, 14, 9], hemi: 0.25, shade: '#000000', shadow: 0.6, exposure: 1.05 },
  night: { sky: '#1b2c63', floor: '#0d1535', boxes: [['#86a8ff', 2.2, [-8, 9, 3], [5, 5]], ['#ffb56b', 1.1, [8, 2, 6], [6, 3]]], env: 0.62, sun: '#9db9ff', sunPower: 1.15, from: [-10, 16, 9], hemi: 0.3, shade: '#02051a', shadow: 0.6, exposure: 1.05 },
};

export type PointerInfo = { ndc: Vector2; ray: Raycaster; x: number; y: number; dx: number; dy: number; touch: boolean };

export interface World {
  mood: Mood;
  /** What the camera frames: a point, and how much of the world around it must stay in view. */
  view: { target: Vector3; width: number; /** The width to frame on a phone, where a close view reads better. */ slim?: number; height: number; yaw: number; pitch: number; fov?: number; sway?: number; shadow?: number };
  scene: Scene;
  update(dt: number, time: number): void;
  /** Return true when this press takes hold of something, so the page does not scroll. */
  down?(p: PointerInfo): boolean;
  move?(p: PointerInfo, held: boolean): void;
  up?(p: PointerInfo): void;
  hot?(p: PointerInfo): boolean;
  act?(name: string, value?: number): void;
  dispose?(): void;
}

let renderer: WebGLRenderer | null = null;
let pmrem: PMREMGenerator | null = null;
const environments = new Map<Mood, Texture>();
const stages = new Set<Stage>();
let frame = 0;
let last = 0;
let scale = 1;
let slow = 0;

export function supported() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

function getRenderer() {
  if (renderer) return renderer;
  renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  renderer.localClippingEnabled = true;
  pmrem = new PMREMGenerator(renderer);
  return renderer;
}

function environment(mood: Mood) {
  const known = environments.get(mood);
  if (known) return known;
  getRenderer();
  const look = LOOKS[mood];
  const room = new Scene();
  room.background = new Color(look.sky);
  const dome = new Mesh(new SphereGeometry(30, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new MeshBasicMaterial({ color: look.floor, side: BackSide }));
  room.add(dome);
  for (const [color, power, position, size] of look.boxes) {
    const lamp = new Mesh(new PlaneGeometry(size[0], size[1]), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }));
    lamp.position.set(...position);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  }
  const texture = pmrem!.fromScene(room, 0.03).texture;
  environments.set(mood, texture);
  return texture;
}

function tick(now: number) {
  frame = 0;
  const dt = Math.min((now - last) / 1000, 0.05);
  const visible = [...stages].filter((stage) => stage.live);
  if (!visible.length || document.hidden) return;
  // Drop resolution a step when a device cannot keep up, instead of dropping frames.
  if (now - last > 27 && now - last < 200) slow += 1; else slow = Math.max(0, slow - 0.5);
  if (slow > 60 && scale > 0.8) { scale -= 0.1; slow = 0; stages.forEach((stage) => stage.resize()); }
  last = now;
  for (const stage of visible) stage.render(dt);
  wake();
}

function wake() {
  if (frame || document.hidden) return;
  if (![...stages].some((stage) => stage.live)) return;
  frame = requestAnimationFrame(tick);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
}

export class Stage {
  live = false;
  time = 0;
  private context: CanvasRenderingContext2D;
  private camera: PerspectiveCamera;
  private sun: DirectionalLight;
  private width = 0;
  private height = 0;
  private focus = { x: 0, y: 0, w: 1, h: 1 };
  private look: Look;
  private aim = new Vector2();
  private sway = new Vector2();
  private held = false;
  private lastPoint = new Vector2();
  private ray = new Raycaster();
  private stop: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, public world: World, private focusOn: HTMLElement | null, private still: boolean) {
    this.context = canvas.getContext('2d')!;
    this.look = LOOKS[world.mood];
    const { scene, view } = world;
    scene.environment = environment(world.mood);
    scene.environmentIntensity = this.look.env;
    scene.add(new HemisphereLight(this.look.sky, this.look.floor, this.look.hemi));
    this.sun = new DirectionalLight(this.look.sun, this.look.sunPower);
    const reach = view.shadow ?? Math.max(view.width, view.height) * 0.75;
    this.sun.castShadow = true;
    const map = window.innerWidth < 760 ? 1536 : 3072;
    this.sun.shadow.mapSize.set(map, map);
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 90 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 3.2;
    this.sun.shadow.intensity = 0.92;
    scene.add(this.sun, this.sun.target);
    const floor = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ color: this.look.shade, opacity: this.look.shadow }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    this.camera = new PerspectiveCamera(view.fov ?? 26, 1, 0.5, 400);

    const sized = new ResizeObserver(() => { this.resize(); this.draw(); });
    sized.observe(canvas);
    if (focusOn) sized.observe(focusOn);
    const seen = new IntersectionObserver(([entry]) => {
      this.live = entry.isIntersecting && !this.still;
      if (this.live) { last = performance.now(); wake(); } else if (entry.isIntersecting) this.draw();
    }, { rootMargin: '80px' });
    seen.observe(canvas);
    this.stop.push(() => sized.disconnect(), () => seen.disconnect());
    this.listen();
    this.resize();
    if (still) this.skip(9); else world.update(1 / 60, 0);
    stages.add(this);
  }

  private info(event: PointerEvent | Touch, touch: boolean): PointerInfo {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const ndc = new Vector2((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const info = { ndc, ray: this.ray, x, y, dx: x - this.lastPoint.x, dy: y - this.lastPoint.y, touch };
    this.lastPoint.set(x, y);
    return info;
  }

  private listen() {
    const { canvas, world } = this;
    const on = <K extends keyof HTMLElementEventMap>(type: K, handler: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
      canvas.addEventListener(type, handler as EventListener, options);
      this.stop.push(() => canvas.removeEventListener(type, handler as EventListener));
    };
    on('touchstart', (event) => {
      const touch = event.changedTouches[0];
      if (touch && world.hot?.(this.info(touch, true))) event.preventDefault();
    }, { passive: false });
    on('pointerdown', (event) => {
      const p = this.info(event, event.pointerType !== 'mouse');
      this.held = Boolean(world.down?.(p));
      if (this.held) canvas.setPointerCapture(event.pointerId);
      if (this.still) this.skip(5);
    });
    on('pointermove', (event) => {
      const p = this.info(event, event.pointerType !== 'mouse');
      world.move?.(p, this.held);
      if (event.pointerType === 'mouse') canvas.style.cursor = this.held ? 'grabbing' : world.hot?.(p) ? 'grab' : '';
      if (this.still && this.held) this.skip(0.4);
    });
    const release = (event: PointerEvent) => { if (this.held) { this.held = false; world.up?.(this.info(event, event.pointerType !== 'mouse')); if (this.still) this.skip(5); } };
    on('pointerup', release);
    on('pointercancel', release);
    const drift = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      this.aim.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', drift, { passive: true });
    this.stop.push(() => window.removeEventListener('pointermove', drift));
  }

  act(name: string, value?: number) {
    this.world.act?.(name, value);
    if (this.still) this.skip(name === 'at' ? 3 : 9);
  }

  /** Reduced motion: run the clock without drawing, then show the result as one still picture. */
  private skip(seconds: number) {
    for (let i = 0; i < seconds * 30; i += 1) { this.time += 1 / 30; this.world.update(1 / 30, this.time); }
    this.draw();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = clamp(window.devicePixelRatio || 1, 1, 2) * scale;
    // Never more than about five million pixels, whatever the screen.
    const budget = Math.min(1, Math.sqrt(5.2e6 / (rect.width * rect.height * ratio * ratio)));
    this.width = Math.round(rect.width * ratio * budget);
    this.height = Math.round(rect.height * ratio * budget);
    if (this.canvas.width !== this.width) this.canvas.width = this.width;
    if (this.canvas.height !== this.height) this.canvas.height = this.height;
    const box = this.focusOn?.getBoundingClientRect() ?? rect;
    const k = this.width / rect.width;
    this.focus = { x: (box.left - rect.left) * k, y: (box.top - rect.top) * k, w: Math.max(40, box.width * k), h: Math.max(40, box.height * k) };
  }

  private place() {
    const { view } = this.world;
    const { camera, focus } = this;
    camera.aspect = focus.w / focus.h;
    camera.fov = view.fov ?? 26;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const across = view.slim && this.canvas.clientWidth < 700 ? view.slim : view.width;
    const distance = Math.max(view.height / 2 / tan, across / 2 / (tan * camera.aspect));
    const amount = view.sway ?? 1;
    const yaw = view.yaw + this.sway.x * 0.1 * amount;
    const pitch = clamp(view.pitch + this.sway.y * 0.05 * amount, 0.02, 1.4);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(view.target);
    camera.lookAt(view.target);
    camera.setViewOffset(focus.w, focus.h, -focus.x, -focus.y, this.width, this.height);
    camera.updateMatrixWorld();
    this.sun.target.position.copy(view.target).setY(0);
    this.sun.position.set(...this.look.from).normalize().multiplyScalar(42).add(this.sun.target.position);
  }

  render(dt: number) {
    this.time += dt;
    this.sway.set(damp(this.sway.x, this.aim.x, 3, dt), damp(this.sway.y, this.aim.y, 3, dt));
    this.world.update(dt, this.time);
    this.draw();
  }

  draw() {
    if (!this.width || !this.height) return;
    this.place();
    const r = getRenderer();
    const size = r.getSize(new Vector2());
    if (size.x < this.width || size.y < this.height) r.setSize(Math.max(size.x, this.width), Math.max(size.y, this.height), false);
    r.toneMappingExposure = this.look.exposure;
    r.setViewport(0, 0, this.width, this.height);
    r.setScissor(0, 0, this.width, this.height);
    r.clear();
    r.render(this.world.scene, this.camera);
    const tall = r.domElement.height;
    this.context.clearRect(0, 0, this.width, this.height);
    this.context.drawImage(r.domElement, 0, tall - this.height, this.width, this.height, 0, 0, this.width, this.height);
  }

  /** Where a point of the world falls on the canvas, in CSS pixels. */
  project(point: Vector3) {
    const p = point.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((p.x + 1) / 2) * rect.width, y: ((1 - p.y) / 2) * rect.height };
  }

  dispose() {
    stages.delete(this);
    this.live = false;
    this.stop.forEach((off) => off());
    this.world.dispose?.();
    this.sun.shadow.map?.dispose();
  }
}
