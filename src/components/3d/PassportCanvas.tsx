import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export interface PassportCanvasProps {
  className?: string;
  interactive?: boolean;
  priority?: boolean;
}

/**
 * Creates a rounded-right passport booklet 2D profile shape:
 * sharp 90° spine corners on the left (-w/2) and rounded outer corners on the right (+w/2).
 */
function createRoundedBookShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(r, hw * 0.4, hh * 0.4);
  const shape = new THREE.Shape();

  shape.moveTo(-hw, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.absarc(hw - radius, -hh + radius, radius, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hh - radius);
  shape.absarc(hw - radius, hh - radius, radius, 0, Math.PI / 2, false);
  shape.lineTo(-hw, hh);
  shape.closePath();

  return shape;
}

/**
 * Normalizes ExtrudeGeometry UVs into [0..1] across bookWidth x bookHeight
 * so front cover artwork and bump map align 1:1 with zero distortion.
 */
function normalizeBookUVs(geo: THREE.ExtrudeGeometry, w: number, h: number) {
  const pos = geo.attributes["position"];
  const uv = geo.attributes["uv"];
  if (!pos || !uv) return;
  const hw = w / 2;
  const hh = h / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + hw) / w, (y + hh) / h);
  }
  uv.needsUpdate = true;
}

/**
 * Draws a single 3-petal Ottoman stylized tulip (Lale) bud rotated along the vine curve.
 */
function drawTulipBud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale: number,
  strokeColor: string,
  fillColor?: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  // Outer cup & 3-pointed Ottoman tulip crown
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.bezierCurveTo(-24, 30, -34, 8, -28, -26);
  ctx.lineTo(-14, -12);
  ctx.lineTo(0, -36);
  ctx.lineTo(14, -12);
  ctx.lineTo(28, -26);
  ctx.bezierCurveTo(34, 8, 24, 30, 0, 34);
  ctx.closePath();

  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Inner concentric petal ribs
  ctx.beginPath();
  ctx.moveTo(0, 27);
  ctx.bezierCurveTo(-13, 21, -18, 4, -14, -12);
  ctx.moveTo(0, 27);
  ctx.bezierCurveTo(13, 21, 18, 4, 14, -12);
  ctx.moveTo(0, 27);
  ctx.lineTo(0, -28);
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the vertical blind-debossed double S-wave stem and alternating 3-petal Ottoman tulip
 * buds along the right cover margin matching the official biometric Republic of Türkiye passport.
 */
function drawTulipVineOrnament(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: "diffuse" | "bump",
) {
  // Parametric smooth S-wave x(y) along the right margin (x ≈ 810..955 on 1024px canvas)
  const sampleX = (y: number) => {
    const t = y / height;
    return width * 0.862 + Math.sin(t * Math.PI * 3.15 + 0.35) * 66;
  };

  const drawDoubleStem = (offsetX: number, strokeStyle: string, lineWidth: number) => {
    for (const dx of [-5.5, 5.5]) {
      ctx.beginPath();
      const steps = 140;
      for (let i = 0; i <= steps; i++) {
        const y = (i / steps) * height;
        const x = sampleX(y) + dx + offsetX;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  };

  const buds: Array<{ t: number; dx: number; angle: number; scale: number }> = [
    { t: 0.215, dx: -58, angle: -0.68, scale: 1.18 },
    { t: 0.375, dx: 56, angle: 0.56, scale: 1.16 },
    { t: 0.705, dx: 54, angle: 0.54, scale: 1.16 },
    { t: 0.895, dx: -58, angle: -0.72, scale: 1.18 },
  ];

  if (mode === "diffuse") {
    // Subtle lower-right highlight lip simulating blind-deboss depth on grained leatherette
    drawDoubleStem(1.8, "rgba(180, 50, 80, 0.24)", 3.3);
    // Deep recessed crimson-burgundy groove (never gold)
    drawDoubleStem(0, "rgba(28, 0, 8, 0.84)", 3.3);

    for (const bud of buds) {
      const y = bud.t * height;
      const x = sampleX(y) + bud.dx;
      drawTulipBud(
        ctx,
        x + 1.6,
        y + 1.6,
        bud.angle,
        bud.scale,
        "rgba(180, 50, 80, 0.24)",
      );
      drawTulipBud(
        ctx,
        x,
        y,
        bud.angle,
        bud.scale,
        "rgba(28, 0, 8, 0.84)",
        "rgba(34, 0, 10, 0.28)",
      );
    }
  } else {
    drawDoubleStem(0, "#303030", 3.8);
    for (const bud of buds) {
      const y = bud.t * height;
      const x = sampleX(y) + bud.dx;
      drawTulipBud(ctx, x, y, bud.angle, bud.scale, "#303030", "#484848");
    }
  }
}

/**
 * Renders an uppercase string with tall word-initial capitals (except small connector words like "OF")
 * and smaller uppercase letters ("small-caps" look matching TÜRKİYE CUMHURİYETİ / REPUBLIC OF TÜRKİYE).
 */
function drawSmallCapsLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  largePx: number,
  smallPx: number,
  letterGap: number,
  fontStack: string,
  fillStyle: string | CanvasGradient,
) {
  const words = text.split(" ");
  const items: Array<{ char: string; px: number; isSpace: boolean }> = [];

  words.forEach((word, wIdx) => {
    const isSmallWord = word.toUpperCase() === "OF";
    const chars = Array.from(word);
    chars.forEach((ch, cIdx) => {
      items.push({
        char: ch,
        px: cIdx === 0 && !isSmallWord ? largePx : smallPx,
        isSpace: false,
      });
    });
    if (wIdx < words.length - 1) {
      items.push({ char: " ", px: smallPx, isSpace: true });
    }
  });

  // Measure total width
  let totalWidth = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) continue;
    ctx.font = `700 ${item.px}px ${fontStack}`;
    const w = item.isSpace ? largePx * 0.36 : ctx.measureText(item.char).width;
    totalWidth += w + (i < items.length - 1 && !item.isSpace ? letterGap : 0);
  }

  let cursorX = centerX - totalWidth / 2;
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = fillStyle;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) continue;
    ctx.font = `700 ${item.px}px ${fontStack}`;
    if (item.isSpace) {
      cursorX += largePx * 0.36;
    } else {
      ctx.fillText(item.char, cursorX, y);
      cursorX += ctx.measureText(item.char).width + letterGap;
    }
  }

  ctx.restore();
}

/**
 * Draws the centered gold-foil insignia, typography, and biometric emblem onto diffuse or bump map.
 */
function drawFrontCoverEmblems(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fillStyle: string | CanvasGradient,
  channelCutColor: string,
  shadowColor: string | null,
) {
  const sansStack = "'Montserrat', 'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
  const cx = width * 0.475;

  ctx.save();
  if (shadowColor) {
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
  }

  // 1. Upper-Center Turkish Crescent & Star (Ay-Yıldız) — exact 2-arc crescent path with clear star gap
  const crestY = height * 0.305;
  const outerCenterX = cx - 44;
  const outerR = 146;
  const innerOffsetX = 42;
  const innerCenterX = outerCenterX + innerOffsetX;
  const innerR = 128;

  const ixRel =
    (outerR * outerR - innerR * innerR + innerOffsetX * innerOffsetX) / (2 * innerOffsetX);
  const iy = Math.sqrt(Math.max(1, outerR * outerR - ixRel * ixRel));
  const aOuter = Math.atan2(iy, ixRel);
  const aInner = Math.atan2(iy, ixRel - innerOffsetX);

  ctx.beginPath();
  ctx.arc(outerCenterX, crestY, outerR, aOuter, Math.PI * 2 - aOuter, false);
  ctx.arc(innerCenterX, crestY, innerR, -aInner, aInner, true);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();

  // 5-Pointed Star positioned cleanly outside the crescent opening
  const starX = cx + 144;
  const starY = crestY;
  const starOuterR = 64;
  const starInnerR = 25.5;
  const starRot = Math.PI + 0.08;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const aOuter = starRot + (i * 2 * Math.PI) / 5;
    const aInner = aOuter + Math.PI / 5;
    const x1 = starX + Math.cos(aOuter) * starOuterR;
    const y1 = starY + Math.sin(aOuter) * starOuterR;
    const x2 = starX + Math.cos(aInner) * starInnerR;
    const y2 = starY + Math.sin(aInner) * starInnerR;
    if (i === 0) ctx.moveTo(x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();

  // 2. Middle Small-Caps Bold Sans-Serif Titles
  drawSmallCapsLine(
    ctx,
    "TÜRKİYE CUMHURİYETİ",
    cx,
    height * 0.502,
    62,
    49,
    1.6,
    sansStack,
    fillStyle,
  );
  drawSmallCapsLine(
    ctx,
    "REPUBLIC OF TÜRKİYE",
    cx,
    height * 0.565,
    50,
    39,
    1.4,
    sansStack,
    fillStyle,
  );

  // 3. Lower Stacked Labels: PASAPORT / PASSPORT
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fillStyle;
  ctx.letterSpacing = "2px";
  ctx.font = `700 40px ${sansStack}`;
  ctx.fillText("PASAPORT", cx, height * 0.785);
  ctx.font = `600 34px ${sansStack}`;
  ctx.fillText("PASSPORT", cx, height * 0.827);
  ctx.letterSpacing = "0px";

  // 4. Bottom-Center Solid Gold ICAO Biometric e-Passport Symbol
  const chipW = 112;
  const chipH = 66;
  const chipX = cx - chipW / 2;
  const chipY = height * 0.901 - chipH / 2;
  const chipCenterY = height * 0.901;

  // Solid gold body rectangle
  ctx.beginPath();
  ctx.roundRect(chipX, chipY, chipW, chipH, 4);
  ctx.fillStyle = fillStyle;
  ctx.fill();

  // Dark horizontal channel & center cutout ring + outer subtle frame notches
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = channelCutColor;
  ctx.fillRect(chipX, chipCenterY - 4.5, chipW, 9);

  // Inner dark ring
  ctx.beginPath();
  ctx.arc(cx, chipCenterY, 21, 0, Math.PI * 2);
  ctx.fillStyle = channelCutColor;
  ctx.fill();

  // Inner concentric gold ring & core circle
  ctx.beginPath();
  ctx.arc(cx, chipCenterY, 15, 0, Math.PI * 2);
  ctx.fillStyle = fillStyle;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, chipCenterY, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = channelCutColor;
  ctx.fill();

  // Corner frame notches matching official Turkish biometric emblem
  const notchW = 12;
  const notchH = 8;
  ctx.fillStyle = channelCutColor;
  ctx.fillRect(chipX + 18, chipY + 8, notchW, notchH);
  ctx.fillRect(chipX + chipW - 18 - notchW, chipY + 8, notchW, notchH);
  ctx.fillRect(chipX + 18, chipY + chipH - 8 - notchH, notchW, notchH);
  ctx.fillRect(chipX + chipW - 18 - notchW, chipY + chipH - 8 - notchH, notchW, notchH);

  ctx.restore();
}

/**
 * Procedural Turkish Passport front cover canvas texture generator.
 * Produces rich crimson-burgundy pebbled leatherette background, right-margin blind-debossed
 * Ottoman tulip S-vine ornament, hot-stamped gold foil Crescent & Star, small-caps typography,
 * stacked PASAPORT / PASSPORT labels, and solid gold biometric e-Passport symbol.
 */
function createPassportCoverTexture(): {
  diffuseTexture: THREE.CanvasTexture;
  bumpTexture: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 1454; // 1.0 : 1.42 aspect ratio
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx) {
    // 1. Crimson-Burgundy Leatherette Base Gradient (matches official Turkish biometric passport)
    const bgGrad = ctx.createRadialGradient(
      width * 0.48,
      height * 0.36,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      width * 0.9,
    );
    bgGrad.addColorStop(0, "#961434");
    bgGrad.addColorStop(0.55, "#780d28");
    bgGrad.addColorStop(1, "#59051a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Fine Pebbled Leatherette Grain (2-pass deterministic pseudo-random grain)
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const pebble = Math.sin(x * 0.78 + Math.cos(y * 0.65)) * 4.5 + nextRand() * 14;
        const d0 = data[i] ?? 0;
        const d1 = data[i + 1] ?? 0;
        const d2 = data[i + 2] ?? 0;
        data[i] = Math.max(0, Math.min(255, d0 + pebble));
        data[i + 1] = Math.max(0, Math.min(255, d1 + pebble * 0.42));
        data[i + 2] = Math.max(0, Math.min(255, d2 + pebble * 0.58));
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // 3. Left Spine Hinge Crease Groove
    const creaseGrad = ctx.createLinearGradient(0, 0, 44, 0);
    creaseGrad.addColorStop(0, "rgba(24, 0, 6, 0.55)");
    creaseGrad.addColorStop(0.32, "rgba(24, 0, 6, 0.25)");
    creaseGrad.addColorStop(0.52, "rgba(185, 65, 92, 0.16)");
    creaseGrad.addColorStop(0.7, "rgba(24, 0, 6, 0.28)");
    creaseGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = creaseGrad;
    ctx.fillRect(0, 0, 44, height);

    // 4. Right-Margin Blind-Debossed Ottoman Tulip S-Vine
    drawTulipVineOrnament(ctx, width, height, "diffuse");

    // 5. Hot-Stamped Metallic Gold Foil Insignia, Typography & Biometric Symbol
    const goldGrad = ctx.createLinearGradient(width * 0.18, height * 0.2, width * 0.82, height * 0.92);
    goldGrad.addColorStop(0, "#fae58c");
    goldGrad.addColorStop(0.32, "#e8be4a");
    goldGrad.addColorStop(0.66, "#f7dc76");
    goldGrad.addColorStop(1, "#d9aa38");

    drawFrontCoverEmblems(ctx, width, height, goldGrad, "#5E0016", "rgba(28, 0, 8, 0.52)");
  }

  // Synchronized 1:1 1024x1454 Bump Texture (leather grain + recessed tulip vine + raised gold foil)
  if (bCtx) {
    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, width, height);
    const bImg = bCtx.getImageData(0, 0, width, height);
    const bData = bImg.data;
    let seed = 4242;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const n = Math.sin(x * 0.78 + Math.cos(y * 0.65)) * 14 + nextRand() * 26;
        const v = Math.max(0, Math.min(255, 128 + n));
        bData[i] = v;
        bData[i + 1] = v;
        bData[i + 2] = v;
      }
    }
    bCtx.putImageData(bImg, 0, 0);

    // Spine groove in bump map
    const bCrease = bCtx.createLinearGradient(16, 0, 34, 0);
    bCrease.addColorStop(0, "rgba(60, 60, 60, 0)");
    bCrease.addColorStop(0.5, "rgba(40, 40, 40, 0.85)");
    bCrease.addColorStop(1, "rgba(60, 60, 60, 0)");
    bCtx.fillStyle = bCrease;
    bCtx.fillRect(16, 0, 18, height);

    drawTulipVineOrnament(bCtx, width, height, "bump");
    drawFrontCoverEmblems(bCtx, width, height, "#d8d8d8", "#707070", null);
  }

  const diffuseTexture = new THREE.CanvasTexture(canvas);
  diffuseTexture.colorSpace = THREE.SRGBColorSpace;
  diffuseTexture.wrapS = THREE.ClampToEdgeWrapping;
  diffuseTexture.wrapT = THREE.ClampToEdgeWrapping;
  diffuseTexture.generateMipmaps = true;
  diffuseTexture.minFilter = THREE.LinearMipmapLinearFilter;

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.wrapS = THREE.ClampToEdgeWrapping;
  bumpTexture.wrapT = THREE.ClampToEdgeWrapping;
  bumpTexture.repeat.set(1, 1);

  return { diffuseTexture, bumpTexture };
}

/**
 * Three.js Turkish Passport 3D Model with PBR Burgundy Leather and Gold Foil (Milestone 3).
 * Features:
 * - Authentic biometric passport proportions with sharp left spine & rounded right outer corners
 * - Sinusoidal floating levitation drift
 * - Interactive 360° click-and-drag rotation
 * - Cursor perspective tracking tilt with dynamic gold glint shimmer point light
 * - Clamped device pixel ratio (max 1.75)
 * - IntersectionObserver pausing when off-screen
 * - Clean unmount disposal of all WebGL resources
 */
export function PassportCanvas({ className = "", interactive = true }: PassportCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Guard for SSR and JSDOM environments
    if (
      typeof window === "undefined" ||
      (typeof navigator !== "undefined" && navigator.userAgent.includes("jsdom"))
    ) {
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return; // WebGL context unavailable
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText =
      "display:block;width:100%;height:100%;outline:none;touch-action:pan-y;";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0, 5.8);

    // Root Group for overall transforms
    const passportRoot = new THREE.Group();
    scene.add(passportRoot);

    // Dimensions: 1.0 : 1.42 aspect ratio booklet (2.1 x 2.98 x 0.12)
    const bookWidth = 2.1;
    const bookHeight = 2.98;
    const bookThickness = 0.12;
    const cornerRadius = 0.12;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // Create Cover Textures
    const { diffuseTexture, bumpTexture } = createPassportCoverTexture();
    textures.push(diffuseTexture, bumpTexture);

    // PBR Leather Cover Material (color 0xffffff preserves full sRGB gold foil #F5D061 & burgundy #5E0016 in diffuseTexture)
    const coverMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: diffuseTexture,
      bumpMap: bumpTexture,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.45,
    });
    materials.push(coverMaterial);

    // Plain Burgundy Back & Spine Material
    const burgundyMaterial = new THREE.MeshStandardMaterial({
      color: 0x5e0016,
      bumpMap: bumpTexture,
      bumpScale: 0.012,
      roughness: 0.65,
      metalness: 0.03,
    });
    materials.push(burgundyMaterial);

    // Inner Paper Block Material (Stratified Ivory)
    const paperMaterial = new THREE.MeshStandardMaterial({
      color: 0xfdfbf7,
      roughness: 0.88,
      metalness: 0.02,
    });
    materials.push(paperMaterial);

    // Extruded cover & inner page block shapes (sharp left spine, rounded right outer corners)
    const coverShape = createRoundedBookShape(bookWidth, bookHeight, cornerRadius);
    const paperShape = createRoundedBookShape(
      bookWidth * 0.972,
      bookHeight * 0.978,
      cornerRadius * 0.82,
    );

    // 1. Front Cover Mesh (Facing user)
    const frontCoverGeo = new THREE.ExtrudeGeometry(coverShape, {
      depth: 0.014,
      bevelEnabled: false,
      curveSegments: 24,
    });
    frontCoverGeo.translate(0, 0, -0.007);
    normalizeBookUVs(frontCoverGeo, bookWidth, bookHeight);
    geometries.push(frontCoverGeo);
    // ExtrudeGeometry groups: 0 = front/back caps, 1 = side walls
    const frontMeshMaterials = [coverMaterial, burgundyMaterial];
    const frontCover = new THREE.Mesh(frontCoverGeo, frontMeshMaterials);
    frontCover.position.set(0, 0, bookThickness / 2);
    frontCover.castShadow = true;
    passportRoot.add(frontCover);

    // 2. Inner Ivory Paper Block Core
    const paperCoreGeo = new THREE.ExtrudeGeometry(paperShape, {
      depth: bookThickness * 0.9,
      bevelEnabled: false,
      curveSegments: 20,
    });
    paperCoreGeo.translate(0, 0, -(bookThickness * 0.9) / 2);
    geometries.push(paperCoreGeo);
    const paperCore = new THREE.Mesh(paperCoreGeo, paperMaterial);
    paperCore.position.set(bookWidth * 0.008, 0, 0);
    passportRoot.add(paperCore);

    // 3. Back Cover Mesh
    const backCoverGeo = new THREE.ExtrudeGeometry(coverShape, {
      depth: 0.014,
      bevelEnabled: false,
      curveSegments: 24,
    });
    backCoverGeo.translate(0, 0, -0.007);
    geometries.push(backCoverGeo);
    const backCover = new THREE.Mesh(backCoverGeo, burgundyMaterial);
    backCover.position.set(0, 0, -bookThickness / 2);
    backCover.receiveShadow = true;
    passportRoot.add(backCover);

    // 4. Rounded Spine Curl on left side
    const spineGeo = new THREE.CylinderGeometry(
      bookThickness / 2,
      bookThickness / 2,
      bookHeight,
      16,
      1,
      false,
      Math.PI / 2,
      Math.PI,
    );
    geometries.push(spineGeo);
    const spine = new THREE.Mesh(spineGeo, burgundyMaterial);
    spine.position.set(-bookWidth / 2, 0, 0);
    passportRoot.add(spine);

    // 5. Lighting Setup
    const keyLight = new THREE.DirectionalLight(0xfffaed, 2.2);
    keyLight.position.set(3, 4, 4);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-4, -2, -2);
    scene.add(rimLight);

    const goldAccentLight = new THREE.DirectionalLight(0xf5d061, 1.15);
    goldAccentLight.position.set(2, -3, 2);
    scene.add(goldAccentLight);

    const ambientLight = new THREE.AmbientLight(0x3b1822, 0.85);
    scene.add(ambientLight);

    // Dynamic Cursor Glint Point Light: Moves with pointer to create specular shimmer on gold foil
    const cursorGlintLight = new THREE.PointLight(0xffe8a3, 1.4, 6);
    cursorGlintLight.position.set(0, 0, 2);
    scene.add(cursorGlintLight);

    // Resize Handler (adapts camera distance on mobile viewports so floating passport never clips)
    const handleResize = () => {
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 340;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w < 380 ? 6.4 : w < 640 ? 6.05 : 5.8;
      camera.updateProjectionMatrix();
    };
    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Visibility Observer to pause rendering when offscreen
    let isVisible = true;
    let animFrameId = 0;
    const clock = new THREE.Clock();

    const startLoop = () => {
      if (!animFrameId && isVisible && !document.hidden) {
        animFrameId = requestAnimationFrame(renderLoop);
      }
    };

    const stopLoop = () => {
      if (animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
      }
    };

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = !!entry?.isIntersecting;
      if (isVisible) startLoop();
      else stopLoop();
    });
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Interactivity: Drag & Perspective Tilt (Mouse + Mobile Touch)
    let isDragging = false;
    let prevPointerX = 0;
    let prevPointerY = 0;
    const targetRotation = { x: 0.04, y: -0.1 };
    const currentRotation = { x: 0.04, y: -0.1 };
    const pointerNorm = { x: 0, y: 0, tx: 0, ty: 0 };

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      container.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const normY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        pointerNorm.tx = Math.max(-1, Math.min(1, normX));
        pointerNorm.ty = Math.max(-1, Math.min(1, normY));
      }

      if (isDragging && interactive) {
        const deltaX = e.clientX - prevPointerX;
        const deltaY = e.clientY - prevPointerY;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        targetRotation.y += deltaX * 0.014;
        targetRotation.x = Math.max(-0.55, Math.min(0.55, targetRotation.x + deltaY * 0.012));
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      container.style.cursor = interactive ? "grab" : "default";
    };

    container.style.cursor = interactive ? "grab" : "default";
    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const renderLoop = () => {
      if (!isVisible || document.hidden) {
        animFrameId = 0;
        return;
      }

      const elapsedTime = clock.getElapsedTime();

      // Smooth pointer lerp
      pointerNorm.x += (pointerNorm.tx - pointerNorm.x) * 0.08;
      pointerNorm.y += (pointerNorm.ty - pointerNorm.y) * 0.08;

      // Cursor Glint Point Light follows pointer + organic shimmer across passport face
      cursorGlintLight.position.x = pointerNorm.x * 1.5 + Math.sin(elapsedTime * 1.3) * 0.45;
      cursorGlintLight.position.y = -pointerNorm.y * 1.8 + Math.cos(elapsedTime * 0.9) * 0.35;
      cursorGlintLight.position.z = 1.4 + Math.sin(elapsedTime * 2) * 0.2;

      // Natural Sinusoidal Floating Levitation Drift + Autonomous 3D Sway (active on mobile & desktop)
      const levitationY = Math.sin(elapsedTime * 1.6) * 0.08;
      const levitationTilt = Math.sin(elapsedTime * 0.95) * 0.22;
      const levitationPitch = Math.cos(elapsedTime * 0.75) * 0.05;
      passportRoot.position.y = levitationY;

      if (!isDragging) {
        // Perspective tilt tracking: ±18° yaw, ±12° pitch
        const perspectiveYaw = pointerNorm.x * 0.32;
        const perspectivePitch = -pointerNorm.y * 0.22;
        currentRotation.y +=
          (targetRotation.y + perspectiveYaw + levitationTilt - currentRotation.y) * 0.06;
        currentRotation.x +=
          (targetRotation.x + perspectivePitch + levitationPitch - currentRotation.x) * 0.06;
      } else {
        currentRotation.x += (targetRotation.x - currentRotation.x) * 0.15;
        currentRotation.y += (targetRotation.y - currentRotation.y) * 0.15;
      }

      passportRoot.rotation.x = currentRotation.x;
      passportRoot.rotation.y = currentRotation.y;

      renderer.render(scene, camera);
      animFrameId = requestAnimationFrame(renderLoop);
    };

    renderer.render(scene, camera);
    startLoop();

    // Comprehensive Unmount Teardown
    return () => {
      stopLoop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());

      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement) {
        renderer.domElement.remove();
      }
    };
  }, [interactive]);

  return (
    <div
      ref={mountRef}
      style={{ touchAction: "pan-y" }}
      className={`relative w-full h-[300px] sm:h-[380px] select-none ${className}`}
      data-testid="passport-canvas-container"
      aria-label="Turkish Passport 3D WebGL Interactive Showcase"
    />
  );
}

export default PassportCanvas;
