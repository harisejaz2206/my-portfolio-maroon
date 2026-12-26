/// <reference types="@webgpu/types" />

/** One graphics device and the canvas it draws on. */
export type Gpu = { device: GPUDevice; context: GPUCanvasContext; format: GPUTextureFormat };

export async function openGpu(canvas: HTMLCanvasElement): Promise<Gpu | null> {
  if (!navigator.gpu) return null;
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  const context = canvas.getContext('webgpu');
  if (!context) return null;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });
  return { device, context, format };
}

/** Phones get a coarser grid of air, not fewer frames. */
export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 700 || window.matchMedia('(pointer: coarse)').matches;

/** Collects buffers and textures so that leaving gives all of their memory back. */
export class Kit {
  private owned: (GPUBuffer | GPUTexture)[] = [];
  constructor(readonly gpu: Gpu) {}

  storage(size: number, data?: ArrayBufferView, extra = 0) {
    const buffer = this.gpu.device.createBuffer({ size: Math.ceil(size / 4) * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC | extra });
    if (data) this.gpu.device.queue.writeBuffer(buffer, 0, data.buffer as ArrayBuffer, data.byteOffset, data.byteLength);
    this.owned.push(buffer);
    return buffer;
  }

  uniform(floats: number) {
    const buffer = this.gpu.device.createBuffer({ size: Math.ceil(floats / 4) * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.owned.push(buffer);
    return buffer;
  }

  texture(width: number, height: number, format: GPUTextureFormat, usage: number, sampleCount = 1) {
    const texture = this.gpu.device.createTexture({ size: [Math.max(1, width), Math.max(1, height)], format, usage, sampleCount });
    this.owned.push(texture);
    return texture;
  }

  drop(thing?: GPUBuffer | GPUTexture | null) {
    if (!thing) return;
    this.owned = this.owned.filter((one) => one !== thing);
    thing.destroy();
  }

  module(code: string) { return this.gpu.device.createShaderModule({ code }); }

  compute(module: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout | 'auto' = 'auto') {
    return this.gpu.device.createComputePipeline({ layout, compute: { module, entryPoint } });
  }

  bind(pipeline: GPUComputePipeline | GPURenderPipeline, things: (GPUBuffer | GPUTextureView | GPUSampler | null)[], group = 0) {
    const entries = things.flatMap((thing, binding) => (thing === null ? [] : [{ binding, resource: 'mapState' in thing ? { buffer: thing } : thing } as GPUBindGroupEntry]));
    return this.gpu.device.createBindGroup({ layout: pipeline.getBindGroupLayout(group), entries });
  }

  dispose() { this.owned.forEach((thing) => thing.destroy()); this.owned = []; }
}

// ---- Just enough matrix maths. Columns first, depth from 0 to 1, as WebGPU expects. ----
export type Vec3 = [number, number, number];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function times(a: Float32Array, b: Float32Array) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3 = [0, 1, 0]) {
  const z = unit(sub(eye, target)); const x = unit(cross(up, z)); const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

/** A view through a window: the four numbers are the window's edges, one unit in front of the eye. */
export function frustum(l: number, r: number, b: number, t: number, near: number, far: number) {
  return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), far / (near - far), -1, 0, 0, (near * far) / (near - far), 0]);
}

export function perspective(fov: number, aspect: number, near: number, far: number, shiftX = 0, shiftY = 0) {
  const t = Math.tan(fov / 2); const w = t * aspect;
  return frustum(-w + shiftX * w, w + shiftX * w, -t + shiftY * t, t + shiftY * t, near, far);
}

export function ortho(l: number, r: number, b: number, t: number, near: number, far: number) {
  return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, 1 / (near - far), 0, -(r + l) / (r - l), -(t + b) / (t - b), near / (near - far), 1]);
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
