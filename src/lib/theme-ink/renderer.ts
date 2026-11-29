import { farthestCornerDistance, type InkPoint } from "./params";
import type { PageSnapshot } from "./capture";

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p * 0.5;
  gl_Position = vec4(p - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform sampler2D uNoise;
uniform vec2 uViewport;
uniform vec2 uDocument;
uniform vec2 uClick;
uniform float uScrollY;
uniform float uScale;
uniform float uLinear;
uniform float uMaxDist;
uniform float uRef;
uniform float uDrift;
uniform float uTendril;
uniform float uNoiseScale;
uniform float uSoftness;
uniform float uSeed;
uniform float uRotation;
uniform float uFromViewport;
uniform vec3 uRimColour;

float hash(vec2 p) { return texture(uNoise, fract(p / 256.0)).r; }
float gnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 g00 = normalize(vec2(hash(i + vec2(13.1, 7.7)), hash(i + vec2(41.7, 3.9))) * 2.0 - 1.0);
  vec2 g10 = normalize(vec2(hash(i + vec2(13.1, 7.7) + vec2(1,0)), hash(i + vec2(41.7, 3.9) + vec2(1,0))) * 2.0 - 1.0);
  vec2 g01 = normalize(vec2(hash(i + vec2(13.1, 7.7) + vec2(0,1)), hash(i + vec2(41.7, 3.9) + vec2(0,1))) * 2.0 - 1.0);
  vec2 g11 = normalize(vec2(hash(i + vec2(13.1, 7.7) + vec2(1,1)), hash(i + vec2(41.7, 3.9) + vec2(1,1))) * 2.0 - 1.0);
  float n00 = dot(g00, f); float n10 = dot(g10, f - vec2(1,0));
  float n01 = dot(g01, f - vec2(0,1)); float n11 = dot(g11, f - vec2(1,1));
  return clamp(0.5 + 0.72 * mix(mix(n00,n10,u.x), mix(n01,n11,u.x),u.y), 0.0, 1.0);
}
float fbm(vec2 p, int octaves) {
  float sum = 0.0; float amplitude = 0.5; float norm = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= octaves) break;
    sum += gnoise(p) * amplitude; norm += amplitude;
    p = p * 2.03 + vec2(17.13, 9.21); amplitude *= 0.5;
  }
  return sum / max(norm, 0.001);
}
vec4 samplePage(sampler2D tex, vec2 css, float viewportOnly) {
  vec2 size = mix(uDocument, uViewport, viewportOnly);
  float y = css.y + mix(uScrollY, 0.0, viewportOnly);
  return texture(tex, vec2(clamp(css.x / size.x, 0.0, 1.0), 1.0 - clamp(y / size.y, 0.0, 1.0)));
}
void main() {
  vec2 css = vec2(gl_FragCoord.x / uScale, uViewport.y - gl_FragCoord.y / uScale);
  vec2 rel = css - uClick;
  float d = length(rel);
  float linear = clamp(uLinear, 0.0, 1.0);
  float progress = 1.0 - pow(1.0 - linear, 3.0);
  float R = progress * 0.7 * uMaxDist;
  float cleanup = uMaxDist * (0.4 * pow(max(0.0, (linear - 0.45) / 0.55), 2.0) + max(0.0, (linear - 0.97) / 0.03));
  float bandW = min(0.30 * R + 26.0, 260.0);
  vec4 fromColor = samplePage(uFrom, css, uFromViewport);
  vec4 toColor = samplePage(uTo, css, 0.0);
  float outerMargin = 1.8 + max(26.0, bandW) + 2.0 * uSoftness;
  if (d < R * 0.58 + cleanup - outerMargin) { outColor = toColor; return; }
  if (d > R * 1.42 * 1.24 + cleanup + 1.8 + max(18.0, bandW * 0.55) + 2.0 * uSoftness) { outColor = fromColor; return; }

  vec2 p = rel / uRef;
  float angle = uRotation;
  mat2 seedRot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  vec2 dir = seedRot * (rel / max(d, 0.001));
  float t = uLinear * 2.2 * uDrift;
  vec2 seed = vec2(uSeed, fract(uSeed * 0.6180339 + 0.43));
  vec2 q = p * 2.4 * uNoiseScale + seed;
  vec2 w = vec2(fbm(q + vec2(0.0, 0.31 * t), 3), fbm(q + vec2(5.2, 1.3) - vec2(0.27 * t, 0.0), 3));
  float blob = fbm(q + 2.3 * w + vec2(0.12 * t, -0.08 * t), 5);
  vec2 lq = dir * 0.9 + seed.yx * 0.37 + vec2(0.06 * t);
  float lobes = gnoise(lq) * 0.75 + gnoise(lq * 2.1 + 9.1) * 0.25;
  float reach = clamp(1.0 + 0.22 * 1.6 * lobes + 0.20 * 1.5 * blob, 0.58, 1.42);
  float f = d - R * reach;
  float gate = smoothstep(-0.35, 0.4, fbm(dir * 1.6 + seed * 0.61 + 3.7, 3));
  vec2 tq = dir * 2.2 * uNoiseScale + (d / uRef) * vec2(2.6, -1.9) * uNoiseScale + 1.2 * w + seed * 1.7 + vec2(0.0, 0.18 * t);
  float ridgePx = abs(fbm(tq, 4) - 0.5) * 2.0 * max(d, 24.0) / (4.0 * uNoiseScale);
  float tendril = uTendril * 0.24 * R * gate * (0.35 + 0.65 * (gnoise(dir * 3.1 + seed * 0.43 + vec2(0.1 * t)) * 0.5 + 0.5));
  float along = clamp(f / max(tendril, 1.0), 0.0, 1.0);
  float width = clamp(R * 0.022, 1.5, 9.0) * (1.0 - along * along) * gate;
  float ft = max(f - tendril, ridgePx - width);
  float h = clamp(0.5 + 0.5 * (ft - f) / 6.0, 0.0, 1.0);
  f = mix(ft, f, h) - 6.0 * h * (1.0 - h);
  float fibre = gnoise(css * 0.34 + seed * 13.0) * 0.65 + gnoise(seedRot * (css * 0.68 + seed * 13.0) + 5.3) * 0.35;
  f += 1.8 * fibre;
  f -= cleanup;
  float soft = max(uSoftness, 0.6);
  float inked = 1.0 - smoothstep(-soft, soft, f);
  float thinW = mix(3.0, 26.0, clamp(blob * 0.8 + 0.3, 0.0, 1.0));
  float cov = inked * mix(0.6, 1.0, smoothstep(0.0, thinW, -f));
  float hazeW = mix(4.0, 16.0, clamp(0.5 + 0.5 * blob, 0.0, 1.0));
  float haze = (1.0 - smoothstep(0.0, hazeW, f)) * smoothstep(-0.3, 0.6, 0.35 * fibre + w.x);
  cov = max(cov, haze * 0.24 * step(0.0, f));
  float dropletNoise = gnoise(css * 0.43 + seed * 7.7);
  float droplets = step(0.94, dropletNoise) * (1.0 - smoothstep(0.0, 18.0, f));
  cov = max(cov, droplets * 0.65);

  vec2 mq = p * 6.5 * uNoiseScale + seed * 0.83 + 2.1 * w;
  vec2 warp2 = vec2(fbm(mq * 0.8 + vec2(4.1, 0.3 * t), 3), fbm(mq * 0.8 + vec2(-2.7, -0.25 * t), 3));
  vec2 mq2 = mq + 2.6 * warp2;
  vec2 warp3 = vec2(fbm(mq2 * 0.6 + 7.7, 3), fbm(mq2 * 0.6 - 5.3, 3));
  float marble = fbm(mq2 + 1.4 * warp3 + vec2(0.1 * t), 5);
  float u = f / max(bandW, 1.0);
  float th = mix(-0.8, 0.8, smoothstep(-1.0, 0.55, u));
  float streak = smoothstep(th - 0.035, th + 0.035, marble);
  float veil = smoothstep(th - 0.30, th - 0.02, marble) * (1.0 - streak) * 0.3;
  float m = clamp(streak + veil, 0.0, 1.0);
  float bw = smoothstep(-1.0, -0.82, u) * (1.0 - smoothstep(0.37, 0.55, u));
  cov = mix(cov, m, bw);
  vec4 colour = mix(fromColor, toColor, clamp(cov, 0.0, 1.0));
  float rimX = (f + 1.1 * soft) / (1.4 * soft + 1.2);
  float rim = exp(-rimX * rimX) * inked;
  colour.rgb = mix(colour.rgb, uRimColour, rim * 0.3);
  outColor = colour;
}`;

type TextureHandle = WebGLTexture;
type UniformName =
  | "uFrom" | "uTo" | "uNoise" | "uViewport" | "uDocument" | "uClick" | "uScrollY"
  | "uScale" | "uLinear" | "uMaxDist" | "uRef" | "uDrift" | "uTendril"
  | "uNoiseScale" | "uSoftness" | "uSeed" | "uRotation" | "uFromViewport" | "uRimColour";

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create theme transition shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(shader) || "Unknown shader compile error.";
    gl.deleteShader(shader);
    throw new Error(error);
  }
  return shader;
}

function createNoiseTexture(gl: WebGL2RenderingContext) {
  const pixels = new Uint8Array(256 * 256 * 4);
  let seed = 0x6d2b79f5;
  for (let i = 0; i < pixels.length; i += 4) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const value = seed & 255;
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }
  const texture = gl.createTexture();
  if (!texture) throw new Error("Unable to create ink noise texture.");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}

export class InkRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly maxTextureSize: number;
  private readonly program: WebGLProgram;
  private readonly noise: TextureHandle;
  private fromTexture: TextureHandle | null = null;
  private toTexture: TextureHandle | null = null;
  private scale = 1;
  private fromViewport = false;
  private locations: Record<UniformName, WebGLUniformLocation | null> = {} as Record<UniformName, WebGLUniformLocation | null>;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is unavailable.");
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    if (!program) throw new Error("Unable to create theme transition program.");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const error = gl.getProgramInfoLog(program) || "Unknown shader link error.";
      gl.deleteProgram(program);
      throw new Error(error);
    }
    this.program = program;
    this.noise = createNoiseTexture(gl);
    this.locations = Object.fromEntries([
      "uFrom", "uTo", "uNoise", "uViewport", "uDocument", "uClick", "uScrollY", "uScale", "uLinear", "uMaxDist", "uRef", "uDrift", "uTendril", "uNoiseScale", "uSoftness", "uSeed", "uRotation", "uFromViewport", "uRimColour",
    ].map((key) => [key, gl.getUniformLocation(program, key)])) as Record<UniformName, WebGLUniformLocation | null>;
    canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
  }

  setSnapshots(from: PageSnapshot | HTMLCanvasElement, to: PageSnapshot, viewportOnly = false) {
    const gl = this.gl;
    if (this.fromTexture) gl.deleteTexture(this.fromTexture);
    if (this.toTexture) gl.deleteTexture(this.toTexture);
    this.fromTexture = this.textureFromCanvas("canvas" in from ? from.canvas : from);
    this.toTexture = this.textureFromCanvas(to.canvas);
    this.scale = "canvas" in from ? from.scale : to.scale;
    this.fromViewport = viewportOnly;
  }

  draw(options: { point: InkPoint; linear: number; scrollY: number; documentWidth: number; documentHeight: number; seed: number; rotation: number; rimColour: string }) {
    const gl = this.gl;
    if (!this.fromTexture || !this.toTexture || gl.isContextLost()) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.scale = Math.max(1, Math.min(pixelRatio, this.scale));
    this.canvas.width = Math.max(1, Math.round(width * this.scale));
    this.canvas.height = Math.max(1, Math.round(height * this.scale));
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fromTexture);
    gl.uniform1i(this.locations["uFrom"], 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.toTexture);
    gl.uniform1i(this.locations["uTo"], 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(this.locations["uNoise"], 2);
    gl.uniform2f(this.locations["uViewport"], width, height);
    gl.uniform2f(this.locations["uDocument"], options.documentWidth, options.documentHeight);
    gl.uniform2f(this.locations["uClick"], options.point.x, options.point.y);
    gl.uniform1f(this.locations["uScrollY"], options.scrollY);
    gl.uniform1f(this.locations["uScale"], this.scale);
    gl.uniform1f(this.locations["uLinear"], options.linear);
    gl.uniform1f(this.locations["uMaxDist"], farthestCornerDistance(options.point, width, height));
    gl.uniform1f(this.locations["uRef"], Math.max(width, height));
    gl.uniform1f(this.locations["uDrift"], 1.0);
    gl.uniform1f(this.locations["uTendril"], 1.0);
    gl.uniform1f(this.locations["uNoiseScale"], 1.0);
    gl.uniform1f(this.locations["uSoftness"], 1.4);
    gl.uniform1f(this.locations["uSeed"], options.seed);
    gl.uniform1f(this.locations["uRotation"], options.rotation);
    gl.uniform1f(this.locations["uFromViewport"], this.fromViewport ? 1 : 0);
    const colour = this.parseHex(options.rimColour);
    gl.uniform3f(this.locations["uRimColour"], colour[0], colour[1], colour[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  captureCurrentFrame() {
    const gl = this.gl;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const pixels = new Uint8ClampedArray(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const image = new ImageData(width, height);
    const rowSize = width * 4;
    for (let y = 0; y < height; y++) {
      image.data.set(pixels.subarray((height - y - 1) * rowSize, (height - y) * rowSize), y * rowSize);
    }
    const frame = document.createElement("canvas");
    frame.width = width;
    frame.height = height;
    frame.getContext("2d")?.putImageData(image, 0, 0);
    return frame;
  }

  destroy() {
    const gl = this.gl;
    if (this.fromTexture) gl.deleteTexture(this.fromTexture);
    if (this.toTexture) gl.deleteTexture(this.toTexture);
    gl.deleteTexture(this.noise);
    gl.deleteProgram(this.program);
  }

  private textureFromCanvas(canvas: HTMLCanvasElement): TextureHandle {
    const gl = this.gl;
    const texture = gl.createTexture();
    if (!texture) throw new Error("Unable to create page snapshot texture.");
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  private parseHex(hex: string): [number, number, number] {
    const value = hex.replace("#", "");
    const normalized = value.length === 3 ? value.split("").map((char) => char + char).join("") : value;
    return [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16) / 255) as [number, number, number];
  }
}
