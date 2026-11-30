import {
  AVRASYA_INK_DEEP,
  AVRASYA_INK_EMERALD,
  INK_SOFTNESS,
  farthestCornerDistance,
  type InkPoint,
} from "./params";
import type { PageSnapshot } from "./capture";

const VERTEX_SHADER = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform sampler2D uNoise;

uniform vec2 uViewport;
uniform vec2 uCanvasSize;
uniform vec2 uFromDocSize;
uniform vec2 uToDocSize;
uniform vec2 uClick;
uniform vec2 uScroll;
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
uniform vec3 uInkDeep;
uniform vec3 uInkEmerald;
uniform vec3 uRimColour;

vec2 gradAt(vec2 cell) {
  vec2 raw = texture(uNoise, fract((cell + 0.5) / 256.0)).rg * 2.0 - 1.0;
  float lenSq = dot(raw, raw);
  return lenSq > 0.0001 ? raw * inversesqrt(lenSq) : vec2(1.0, 0.0);
}

// Signed 2D Perlin-style gradient noise in [-1, 1] with zero mean
float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float n00 = dot(gradAt(i), f);
  float n10 = dot(gradAt(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float n01 = dot(gradAt(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float n11 = dot(gradAt(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));

  return clamp(1.4142 * mix(mix(n00, n10, u.x), mix(n01, n11, u.x), u.y), -1.0, 1.0);
}

// Signed 3..5 octave fractional Brownian motion in [-1, 1]
float fbm(vec2 p, int octaves) {
  float sum = 0.0;
  float amplitude = 0.5;
  float norm = 0.0;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    if (i >= octaves) break;
    sum += gnoise(p) * amplitude;
    norm += amplitude;
    p = (rot * p) * 2.03 + vec2(17.13, 9.21);
    amplitude *= 0.5;
  }
  return sum / max(norm, 0.001);
}

vec4 samplePage(sampler2D tex, vec2 docSize, vec2 css, float viewportOnly) {
  vec2 size = max(mix(docSize, uViewport, viewportOnly), vec2(1.0));
  vec2 pos = css + mix(uScroll, vec2(0.0), viewportOnly);
  vec2 uv = vec2(clamp(pos.x / size.x, 0.0, 1.0), 1.0 - clamp(pos.y / size.y, 0.0, 1.0));
  return texture(tex, uv);
}

void main() {
  // Exact CSS pixel coordinate mapped from backing canvas resolution
  vec2 fragNorm = gl_FragCoord.xy / max(uCanvasSize, vec2(1.0));
  vec2 css = vec2(fragNorm.x * uViewport.x, (1.0 - fragNorm.y) * uViewport.y);
  vec2 rel = css - uClick;
  float d = length(rel);

  float linear = clamp(uLinear, 0.0, 1.0);
  float progress = 1.0 - pow(1.0 - linear, 3.0);
  float R = progress * 0.7 * uMaxDist;
  float cleanup = uMaxDist * (0.4 * pow(max(0.0, (linear - 0.45) / 0.55), 2.0) + max(0.0, (linear - 0.97) / 0.03));
  float bandW = min(0.30 * R + 26.0, 260.0);

  vec4 fromColor = samplePage(uFrom, uFromDocSize, css, uFromViewport);
  vec4 toColor = samplePage(uTo, uToDocSize, css, 0.0);

  // Skip all noise work when pixel is cleanly inside or outside active front
  float insideCutoff = R * 0.58 + cleanup - 1.8 - max(26.0, bandW) - 2.0 * uSoftness;
  if (d < insideCutoff) {
    outColor = toColor;
    return;
  }
  float outsideCutoff = R * 1.42 * 1.24 + cleanup + 1.8 + max(18.0, bandW * 0.55) + 2.0 * uSoftness;
  if (d > outsideCutoff) {
    outColor = fromColor;
    return;
  }

  vec2 p = rel / max(uRef, 1.0);
  float c = cos(uRotation);
  float s = sin(uRotation);
  mat2 seedRot = mat2(c, -s, s, c);
  vec2 dir = seedRot * (rel / max(d, 0.001));
  float t = linear * 2.2 * uDrift;
  vec2 seed = vec2(uSeed * 19.37 + 1.7, fract(uSeed * 0.6180339 + 0.43) * 23.11 + 3.1);

  vec2 q = p * 2.4 * uNoiseScale + seed;
  vec2 w = vec2(
    fbm(q + vec2(0.0, 0.31 * t), 3),
    fbm(q + vec2(5.2, 1.3) - vec2(0.27 * t, 0.0), 3)
  );
  float blob = fbm(q + 2.3 * w + vec2(0.12 * t, -0.08 * t), 5);

  vec2 lq = dir * 0.9 + seed.yx * 0.37 + vec2(0.06 * t);
  float lobes = gnoise(lq) * 0.75 + gnoise(lq * 2.1 + 9.1) * 0.25;
  float reach = clamp(1.0 + 0.22 * 1.6 * lobes + 0.20 * 1.5 * blob, 0.58, 1.42);
  float f = d - R * reach;

  // Intermittent feathered tendrils smooth-unioned with the main front (k = 6)
  float gate = smoothstep(-0.35, 0.4, fbm(dir * 1.6 + seed * 0.61 + 3.7, 3));
  vec2 tq = dir * 2.2 * uNoiseScale + (d / max(uRef, 1.0)) * vec2(2.6, -1.9) * uNoiseScale + 1.2 * w + seed * 1.7 + vec2(0.0, 0.18 * t);
  float ridgePx = abs(fbm(tq, 4)) * max(d, 24.0) / (4.0 * uNoiseScale);
  float L = uTendril * 0.24 * R * gate * (0.35 + 0.65 * (gnoise(dir * 3.1 + seed * 0.43 + vec2(0.1 * t)) * 0.5 + 0.5));
  float along = clamp(f / max(L, 1.0), 0.0, 1.0);
  float width = clamp(R * 0.022, 1.5, 9.0) * (1.0 - along * along) * gate;
  float ft = max(f - L, ridgePx - width);
  float h = clamp(0.5 + 0.5 * (ft - f) / 6.0, 0.0, 1.0);
  f = mix(ft, f, h) - 6.0 * h * (1.0 - h);

  // Paper fibres, static in screen space (rotated 2x octave)
  vec2 fq = css * 0.34 + seed * 13.0;
  mat2 fibreRot = mat2(0.8, -0.6, 0.6, 0.8);
  float fibre = gnoise(fq) * 0.65 + gnoise((fibreRot * (fq * 2.0)) + 5.3) * 0.35;
  f += 1.8 * fibre;
  f -= cleanup;

  float soft = max(uSoftness, 0.6);
  float inked = 1.0 - smoothstep(-soft, soft, f);
  float thinW = mix(3.0, 26.0, clamp(blob * 0.8 + 0.3, 0.0, 1.0));
  float cov = inked * mix(0.6, 1.0, smoothstep(0.0, thinW, -f));

  // Soft diffusion haze & scattered droplets ahead of the advancing front
  float hazeW = mix(4.0, 16.0, clamp(0.5 + 0.5 * blob, 0.0, 1.0));
  float haze = (1.0 - smoothstep(0.0, hazeW, f)) * smoothstep(-0.3, 0.6, 0.35 * fibre + w.x);
  cov = max(cov, haze * 0.24 * step(0.0, f));

  float dropletNoise = gnoise(css * 0.38 + seed * 7.7) * 0.6 + gnoise(css * 0.79 - seed * 3.1) * 0.4;
  float droplets = smoothstep(0.68, 0.84, dropletNoise) * (1.0 - smoothstep(0.0, 18.0, f)) * step(0.0, f);
  cov = max(cov, droplets * 0.72);

  // Wide marbled swirling band curling along the ink edge
  float u = f / max(bandW, 1.0);
  float marble = 0.0;
  float veil = 0.0;
  float m = 0.0;
  float bw = 0.0;
  if (u > -1.0 && u < 0.55) {
    vec2 mq = p * 6.5 * uNoiseScale + seed * 0.83 + 2.1 * w;
    vec2 warp2 = vec2(
      fbm(mq * 0.8 + vec2(4.1, 0.3 * t), 3),
      fbm(mq * 0.8 + vec2(-2.7, -0.25 * t), 3)
    );
    vec2 mq2 = mq + 2.6 * warp2;
    vec2 warp3 = vec2(
      fbm(mq2 * 0.6 + 7.7, 3),
      fbm(mq2 * 0.6 - 5.3, 3)
    );
    marble = fbm(mq2 + 1.4 * warp3 + vec2(0.1 * t), 5);
    float th = mix(-0.8, 0.8, smoothstep(-1.0, 0.55, u));
    float streak = smoothstep(th - 0.035, th + 0.035, marble);
    veil = smoothstep(th - 0.30, th - 0.02, marble) * (1.0 - streak) * 0.3;
    m = clamp(streak + veil, 0.0, 1.0);
    bw = smoothstep(-1.0, -0.82, u) * (1.0 - smoothstep(0.37, 0.55, u));
    cov = mix(cov, m, bw);
  }

  vec3 baseRgb = mix(fromColor.rgb, toColor.rgb, clamp(cov, 0.0, 1.0));

  // Avrasya primary green marbled ink streaks, soft veils, droplets & leading rim
  vec3 inkPigment = mix(uInkDeep, uInkEmerald, clamp(marble * 0.5 + 0.5, 0.0, 1.0));
  float edgeRibbon = bw * smoothstep(0.03, 0.36, m) * (1.0 - smoothstep(0.68, 0.99, m));
  float veilTint = bw * veil * 2.4;
  float pigmentAmt = clamp(
    edgeRibbon * 0.88 + veilTint * 0.82 + droplets * 0.78 + haze * 0.34 * step(0.0, f),
    0.0,
    0.92
  );
  vec3 colourRgb = mix(baseRgb, inkPigment, pigmentAmt);

  float rimX = (f + 1.1 * soft) / (1.4 * soft + 1.2);
  float rim = exp(-rimX * rimX) * inked;
  colourRgb = mix(colourRgb, uRimColour, rim * 0.55);

  outColor = vec4(colourRgb, 1.0);
}`;

type TextureHandle = WebGLTexture;
type UniformName =
  | "uFrom"
  | "uTo"
  | "uNoise"
  | "uViewport"
  | "uCanvasSize"
  | "uFromDocSize"
  | "uToDocSize"
  | "uClick"
  | "uScroll"
  | "uLinear"
  | "uMaxDist"
  | "uRef"
  | "uDrift"
  | "uTendril"
  | "uNoiseScale"
  | "uSoftness"
  | "uSeed"
  | "uRotation"
  | "uFromViewport"
  | "uInkDeep"
  | "uInkEmerald"
  | "uRimColour";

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
  let seedR = 0x6d2b79f5;
  let seedG = 0x9e3779b9;
  for (let i = 0; i < pixels.length; i += 4) {
    seedR ^= seedR << 13;
    seedR ^= seedR >>> 17;
    seedR ^= seedR << 5;
    seedG ^= seedG << 7;
    seedG ^= seedG >>> 9;
    seedG ^= seedG << 11;
    pixels[i] = seedR & 255;
    pixels[i + 1] = seedG & 255;
    pixels[i + 2] = ((seedR ^ seedG) >>> 4) & 255;
    pixels[i + 3] = 255;
  }
  const texture = gl.createTexture();
  if (!texture) throw new Error("Unable to create ink noise texture.");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}

export class InkRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly maxTextureSize: number;
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject | null;
  private readonly noise: TextureHandle;
  private fromTexture: TextureHandle | null = null;
  private toTexture: TextureHandle | null = null;
  private fromDocWidth = 1;
  private fromDocHeight = 1;
  private toDocWidth = 1;
  private toDocHeight = 1;
  private fromViewport = false;
  private locations: Record<UniformName, WebGLUniformLocation | null> = {} as Record<
    UniformName,
    WebGLUniformLocation | null
  >;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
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
    this.vao = gl.createVertexArray();
    this.noise = createNoiseTexture(gl);
    this.locations = Object.fromEntries(
      [
        "uFrom",
        "uTo",
        "uNoise",
        "uViewport",
        "uCanvasSize",
        "uFromDocSize",
        "uToDocSize",
        "uClick",
        "uScroll",
        "uLinear",
        "uMaxDist",
        "uRef",
        "uDrift",
        "uTendril",
        "uNoiseScale",
        "uSoftness",
        "uSeed",
        "uRotation",
        "uFromViewport",
        "uInkDeep",
        "uInkEmerald",
        "uRimColour",
      ].map((key) => [key, gl.getUniformLocation(program, key)]),
    ) as Record<UniformName, WebGLUniformLocation | null>;
    canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
  }

  setSnapshots(from: PageSnapshot | HTMLCanvasElement, to: PageSnapshot, viewportOnly = false) {
    const gl = this.gl;
    if (this.fromTexture) gl.deleteTexture(this.fromTexture);
    if (this.toTexture) gl.deleteTexture(this.toTexture);

    const fromCanvas = "canvas" in from ? from.canvas : from;
    this.fromDocWidth = "canvas" in from ? from.width : window.innerWidth;
    this.fromDocHeight = "canvas" in from ? from.height : window.innerHeight;
    this.toDocWidth = to.width;
    this.toDocHeight = to.height;

    this.fromTexture = this.textureFromCanvas(fromCanvas);
    this.toTexture = this.textureFromCanvas(to.canvas);
    this.fromViewport = viewportOnly;
  }

  draw(options: {
    point: InkPoint;
    linear: number;
    scrollX: number;
    scrollY: number;
    seed: number;
    rotation: number;
    rimColour: string;
  }) {
    const gl = this.gl;
    if (!this.fromTexture || !this.toTexture || gl.isContextLost()) return;
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const renderScale = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2);
    const backingW = Math.max(1, Math.round(width * renderScale));
    const backingH = Math.max(1, Math.round(height * renderScale));

    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
    }

    gl.viewport(0, 0, backingW, backingH);
    gl.useProgram(this.program);
    if (this.vao) gl.bindVertexArray(this.vao);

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
    gl.uniform2f(this.locations["uCanvasSize"], backingW, backingH);
    gl.uniform2f(this.locations["uFromDocSize"], this.fromDocWidth, this.fromDocHeight);
    gl.uniform2f(this.locations["uToDocSize"], this.toDocWidth, this.toDocHeight);
    gl.uniform2f(this.locations["uClick"], options.point.x, options.point.y);
    gl.uniform2f(this.locations["uScroll"], options.scrollX, options.scrollY);
    gl.uniform1f(this.locations["uLinear"], options.linear);
    gl.uniform1f(this.locations["uMaxDist"], farthestCornerDistance(options.point, width, height));
    gl.uniform1f(this.locations["uRef"], Math.max(width, height));
    gl.uniform1f(this.locations["uDrift"], 1.0);
    gl.uniform1f(this.locations["uTendril"], 1.0);
    gl.uniform1f(this.locations["uNoiseScale"], 1.0);
    gl.uniform1f(this.locations["uSoftness"], INK_SOFTNESS);
    gl.uniform1f(this.locations["uSeed"], options.seed);
    gl.uniform1f(this.locations["uRotation"], options.rotation);
    gl.uniform1f(this.locations["uFromViewport"], this.fromViewport ? 1 : 0);

    const deep = this.parseHex(AVRASYA_INK_DEEP);
    const emerald = this.parseHex(AVRASYA_INK_EMERALD);
    const rim = this.parseHex(options.rimColour);
    gl.uniform3f(this.locations["uInkDeep"], deep[0], deep[1], deep[2]);
    gl.uniform3f(this.locations["uInkEmerald"], emerald[0], emerald[1], emerald[2]);
    gl.uniform3f(this.locations["uRimColour"], rim[0], rim[1], rim[2]);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.vao) gl.bindVertexArray(null);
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
    if (this.vao) gl.deleteVertexArray(this.vao);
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
    const normalized =
      value.length === 3
        ? value
            .split("")
            .map((char) => char + char)
            .join("")
        : value;
    return [0, 2, 4].map((offset) => parseInt(normalized.slice(offset, offset + 2), 16) / 255) as [
      number,
      number,
      number,
    ];
  }
}
