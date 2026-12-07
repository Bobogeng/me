"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface TopographyWaypoint {
  /** Waypoint X coordinate in container percentage [0..100]. */
  readonly x: number;
  /** Waypoint Y coordinate in container percentage [0..100]. */
  readonly y: number;
  /** Relative elevation mound strength (e.g. 0.14..0.34 matching ELV 120M..680M). */
  readonly elevationWeight: number;
}

interface TopographyCanvasProps {
  /** Whether the parent container is visible/open (pauses RAF cleanly when closed). */
  active: boolean;
  /** Stationary waypoint anchors — contours stay rock-solid inside their elevation radius. */
  waypoints: readonly TopographyWaypoint[];
  /** Locked COD waypoint position in percentage [0..100] for amber spotlight & sonar ping. */
  targetX: number;
  targetY: number;
  /** Incremented whenever a waypoint lock changes to emit an expanding radar contour ripple. */
  pulseTrigger: number;
  /** Number of elevation contour slices (default 18). */
  levels?: number;
  /** Organic drift speed multiplier for outer terrain outside waypoint radii (default 1). */
  speed?: number;
  className?: string;
}

const MAX_WAYPOINTS = 5;

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * GPU WebGL2 Procedural Topographic Isoline Shader with Pinned Waypoint Elevation Zones:
 * - Each waypoint anchors a 100% stationary elevation summit (`r <= 0.125` in aspect-UV)
 *   scaled by its actual elevation weight (ELV 120M -> 680M) so concentric elevation rings
 *   around every point remain rock-solid and clearly legible.
 * - Beyond the elevation radius (`0.125 -> 0.26`), the heightfield smoothly blends into
 *   living, organically drifting 4-octave Simplex terrain (`mix(hStatic, hDynamic, motionMask)`)
 *   with zero seam pinching over time.
 * - Cursor terrain lift operates cleanly outside the pinned waypoint cores, while the locked
 *   waypoint glows in luminous Amber (#FF6600) and emits an expanding sonar illumination wave.
 */
const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform float uLevels;
uniform vec2 uTarget;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform vec2 uPulseOrigin;
uniform float uPulseAge;
uniform vec3 uWaypoints[5]; // xy = UV [0..1], z = elevation mound strength

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.54;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p);
    p = rot * p * 1.92 + vec2(1.7, -1.3);
    amp *= 0.48;
  }
  return value;
}

void main() {
  // Convert WebGL bottom-left UV to top-left screen UV so coordinates match DOM percentages
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = uv * aspect;

  // Evaluate nearest waypoint distance + build permanent static elevation peaks at each waypoint
  float minWpDist = 10.0;
  float wpMounds = 0.0;
  for (int i = 0; i < 5; i++) {
    vec3 wp = uWaypoints[i];
    if (wp.z > 0.0) {
      float d = length((uv - wp.xy) * aspect);
      minWpDist = min(minWpDist, d);
      // Crisp radial elevation hill anchored permanently to each waypoint (taller for higher ELV)
      wpMounds += wp.z * exp(-d * d * 42.0);
    }
  }

  // Rock-solid stationary zone inside radius 0.125 around every waypoint; smoothly animates outside
  float motionMask = smoothstep(0.125, 0.265, minWpDist);

  // 1) Permanent stationary terrain field (frozen elevation ridges around all 5 waypoints)
  vec2 staticWarp = vec2(
    fbm(p * 1.12 + vec2(3.1, 1.4)),
    fbm(p * 1.12 + vec2(-2.2, 4.6))
  );
  float hStatic = fbm(p * 1.46 + staticWarp * 0.24) * 0.48 + 0.44;

  // 2) Living outer terrain field drifting organically outside waypoint radii
  vec2 drift = vec2(uTime * 0.028, -uTime * 0.020);
  vec2 dynWarp = vec2(
    fbm(p * 1.12 + drift * 0.75 + vec2(3.1, 1.4)),
    fbm(p * 1.12 - drift * 0.55 + vec2(-2.2, 4.6))
  );
  float hDynamic = fbm(p * 1.46 + dynWarp * 0.26 + drift) * 0.48 + 0.44;

  // Seamless heightfield blend (0% drift inside waypoint radius, 100% living drift outside)
  float h = mix(hStatic, hDynamic, motionMask) + wpMounds;

  // Interactive cursor lift applies smoothly outside the pinned waypoint elevation cores
  float dMouse = length((uv - uMouse) * aspect);
  float mouseMound = uMouseActive * motionMask * exp(-dMouse * dMouse * 18.0);
  h += 0.20 * mouseMound;

  // Expanding sonar ripple wave emitted on waypoint lock switch or map click
  // Illuminates all contours as it passes; bends terrain gently only in the living outer zone
  float pulseGlow = 0.0;
  if (uPulseAge >= 0.0 && uPulseAge < 2.2) {
    float dPulse = length((uv - uPulseOrigin) * aspect);
    float radius = uPulseAge * 0.72;
    float ring = dPulse - radius;
    float fade = 1.0 - smoothstep(0.0, 2.2, uPulseAge);
    float env = exp(-ring * ring * 64.0) * fade;
    h += sin(ring * 26.0) * 0.042 * env * motionMask;
    pulseGlow = env;
  }

  // Screen-space anti-aliased elevation isolines (minor + every-5th index contours)
  float scaled = h * uLevels;
  float fw = max(fwidth(scaled), 0.0006);
  float dMinor = abs(fract(scaled - 0.5) - 0.5) / fw;
  float minorLine = 1.0 - smoothstep(0.45, 1.35, dMinor);

  float majorScaled = scaled / 5.0;
  float fwMajor = max(fwidth(majorScaled), 0.0006);
  float dMajor = abs(fract(majorScaled - 0.5) - 0.5) / fwMajor;
  float majorLine = 1.0 - smoothstep(0.75, 1.75, dMajor);

  // Warm Obsidian / Amber CRT Workstation color grading
  vec3 parchment = vec3(0.82, 0.78, 0.72);
  vec3 creamBright = vec3(0.96, 0.94, 0.90);
  vec3 amber = vec3(1.0, 0.40, 0.0);
  vec3 amberHot = vec3(1.0, 0.65, 0.30);

  // Amber illumination focused on the locked waypoint elevation summit, cursor, and sonar ring
  float dTarget = length((uv - uTarget) * aspect);
  float targetGlow = exp(-dTarget * dTarget * 10.0);
  float mouseGlow = uMouseActive * motionMask * exp(-dMouse * dMouse * 14.0);
  float heat = clamp(targetGlow * 0.92 + mouseGlow * 0.62 + pulseGlow * 1.1, 0.0, 1.0);

  // Subtle warm tint on stationary waypoint elevation summits so peaks read immediately
  float staticPeakTint = (1.0 - motionMask) * smoothstep(0.55, 0.95, h) * 0.42;
  float amberMix = clamp(heat + staticPeakTint, 0.0, 1.0);

  vec3 minorCol = mix(parchment, amber, amberMix);
  vec3 majorCol = mix(creamBright, amberHot, clamp(amberMix * 1.05, 0.0, 1.0));

  // Slightly crisper line contrast inside stationary waypoint elevation zones
  float zoneBoost = (1.0 - motionMask) * 0.09;
  float minorAlpha = minorLine * (0.14 + zoneBoost + heat * 0.36);
  float majorAlpha = majorLine * (0.30 + zoneBoost * 1.3 + heat * 0.48);

  float alpha = max(minorAlpha, majorAlpha);
  vec3 col = mix(minorCol, majorCol, smoothstep(0.1, 0.85, majorLine));

  // Subtle dashed elevation-lock perimeter ring marking the static radius around the locked target
  float perimeterDist = abs(dTarget - 0.135);
  float angle = atan(uv.y - uTarget.y, uv.x - uTarget.x);
  float dash = step(0.0, sin(angle * 24.0));
  float perimeterRing = (1.0 - smoothstep(0.001, 0.0045, perimeterDist)) * dash * 0.24;

  // Subtle phosphor surface haze under active sonar pulse & target summit
  float fillAlpha = (targetGlow * 0.045 + mouseGlow * 0.025 + pulseGlow * 0.085);
  vec3 outCol = col * alpha + amber * (fillAlpha + perimeterRing);
  float outAlpha = clamp(alpha + fillAlpha + perimeterRing, 0.0, 1.0);

  // Soft perimeter fade so contours dissolve gracefully into panel borders
  float edgeX = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x);
  float edgeY = smoothstep(0.0, 0.05, uv.y) * smoothstep(1.0, 0.95, uv.y);
  float edgeMask = 0.55 + 0.45 * edgeX * edgeY;

  fragColor = vec4(outCol * edgeMask, outAlpha * edgeMask);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function packWaypoints(waypoints: readonly TopographyWaypoint[]): Float32Array {
  const packed = new Float32Array(MAX_WAYPOINTS * 3);
  for (let i = 0; i < Math.min(MAX_WAYPOINTS, waypoints.length); i++) {
    packed[i * 3] = waypoints[i].x / 100;
    packed[i * 3 + 1] = waypoints[i].y / 100;
    packed[i * 3 + 2] = waypoints[i].elevationWeight;
  }
  return packed;
}

/** Deterministic 2D value-noise helper for 2D Canvas Marching-Squares fallback. */
function hash2d(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2d(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2d(x: number, y: number): number {
  let v = 0;
  let amp = 0.54;
  let px = x;
  let py = y;
  for (let i = 0; i < 3; i++) {
    v += amp * smoothNoise2d(px, py);
    const nx = px * 1.92 - py * 0.85 + 2.3;
    const ny = px * 0.85 + py * 1.92 - 1.7;
    px = nx;
    py = ny;
    amp *= 0.48;
  }
  return v;
}

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Interactive WebGL2 GPU Procedural Topographic Contour Canvas with stationary elevation
 * zones anchored around each COD waypoint (moving contours live outside each point's radius),
 * plus automatic 2D Canvas Marching-Squares fallback.
 */
export function TopographyCanvas({
  active,
  waypoints,
  targetX,
  targetY,
  pulseTrigger,
  levels = 18,
  speed = 1,
  className,
}: TopographyCanvasProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packedWaypointsRef = useRef<Float32Array>(packWaypoints(waypoints));

  const stateRef = useRef({
    goalTargetX: targetX / 100,
    goalTargetY: targetY / 100,
    curTargetX: targetX / 100,
    curTargetY: targetY / 100,
    goalMouseX: targetX / 100,
    goalMouseY: targetY / 100,
    curMouseX: targetX / 100,
    curMouseY: targetY / 100,
    goalMouseActive: 0,
    curMouseActive: 0,
    pulseOriginX: targetX / 100,
    pulseOriginY: targetY / 100,
    pulseStartMs: -10000,
    elapsed: 0,
  });

  useEffect(() => {
    packedWaypointsRef.current = packWaypoints(waypoints);
  }, [waypoints]);

  /* Sync target coordinates & emit expanding sonar ripple when locked waypoint changes */
  useEffect(() => {
    const s = stateRef.current;
    s.goalTargetX = targetX / 100;
    s.goalTargetY = targetY / 100;
    s.pulseOriginX = targetX / 100;
    s.pulseOriginY = targetY / 100;
    s.pulseStartMs = performance.now();
  }, [targetX, targetY, pulseTrigger]);

  /* Pointer interaction bound to parent map container (tracks cursor lift + click sonar wave) */
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!parent) return;

    const toUv = (clientX: number, clientY: number): [number, number] => {
      const rect = parent.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
      return [x, y];
    };

    const onPointerMove = (e: PointerEvent): void => {
      const [x, y] = toUv(e.clientX, e.clientY);
      stateRef.current.goalMouseX = x;
      stateRef.current.goalMouseY = y;
      stateRef.current.goalMouseActive = 1;
    };

    const onPointerLeave = (): void => {
      stateRef.current.goalMouseActive = 0;
    };

    const onPointerDown = (e: PointerEvent): void => {
      const [x, y] = toUv(e.clientX, e.clientY);
      stateRef.current.pulseOriginX = x;
      stateRef.current.pulseOriginY = y;
      stateRef.current.pulseStartMs = performance.now();
    };

    parent.addEventListener("pointermove", onPointerMove, { passive: true });
    parent.addEventListener("pointerleave", onPointerLeave, { passive: true });
    parent.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      parent.removeEventListener("pointermove", onPointerMove);
      parent.removeEventListener("pointerleave", onPointerLeave);
      parent.removeEventListener("pointerdown", onPointerDown);
    };
  }, [active]);

  /* GPU WebGL2 render loop (with automatic 2D Canvas Marching-Squares fallback) */
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let lastNow = performance.now();
    let docHidden = document.hidden;

    const onVisibility = (): void => {
      docHidden = document.hidden;
      if (!docHidden) lastNow = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const resize = (): { w: number; h: number } => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { w, h };
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    resize();

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      const program = vs && fs ? gl.createProgram() : null;

      if (vs && fs && program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          const vao = gl.createVertexArray();
          const vbo = gl.createBuffer();
          gl.bindVertexArray(vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );
          const posLoc = gl.getAttribLocation(program, "aPos");
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const uRes = gl.getUniformLocation(program, "uResolution");
          const uTime = gl.getUniformLocation(program, "uTime");
          const uLevels = gl.getUniformLocation(program, "uLevels");
          const uTarget = gl.getUniformLocation(program, "uTarget");
          const uMouse = gl.getUniformLocation(program, "uMouse");
          const uMouseActive = gl.getUniformLocation(program, "uMouseActive");
          const uPulseOrigin = gl.getUniformLocation(program, "uPulseOrigin");
          const uPulseAge = gl.getUniformLocation(program, "uPulseAge");
          const uWaypoints = gl.getUniformLocation(program, "uWaypoints[0]");

          gl.useProgram(program);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

          const renderWebGl = (now: number): void => {
            if (!docHidden) {
              const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
              lastNow = now;
              const s = stateRef.current;
              s.elapsed += dt * speed;

              const targetLerp = 1 - Math.exp(-dt * 9.5);
              s.curTargetX += (s.goalTargetX - s.curTargetX) * targetLerp;
              s.curTargetY += (s.goalTargetY - s.curTargetY) * targetLerp;

              const mouseLerp = 1 - Math.exp(-dt * 12);
              s.curMouseX += (s.goalMouseX - s.curMouseX) * mouseLerp;
              s.curMouseY += (s.goalMouseY - s.curMouseY) * mouseLerp;
              s.curMouseActive += (s.goalMouseActive - s.curMouseActive) * (1 - Math.exp(-dt * 6));

              const pulseAge = (now - s.pulseStartMs) / 1000;

              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);

              gl.uniform2f(uRes, canvas.width, canvas.height);
              gl.uniform1f(uTime, s.elapsed);
              gl.uniform1f(uLevels, levels);
              gl.uniform2f(uTarget, s.curTargetX, s.curTargetY);
              gl.uniform2f(uMouse, s.curMouseX, s.curMouseY);
              gl.uniform1f(uMouseActive, s.curMouseActive);
              gl.uniform2f(uPulseOrigin, s.pulseOriginX, s.pulseOriginY);
              gl.uniform1f(uPulseAge, pulseAge);
              gl.uniform3fv(uWaypoints, packedWaypointsRef.current);

              gl.bindVertexArray(vao);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }
            rafId = window.requestAnimationFrame(renderWebGl);
          };

          rafId = window.requestAnimationFrame(renderWebGl);

          return () => {
            window.cancelAnimationFrame(rafId);
            document.removeEventListener("visibilitychange", onVisibility);
            ro.disconnect();
            gl.deleteBuffer(vbo);
            gl.deleteVertexArray(vao);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        }

        gl.deleteProgram(program);
      }
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
    }

    /* Graceful 2D Canvas Marching-Squares fallback honoring the same pinned waypoint radii */
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        ro.disconnect();
      };
    }

    const COLS = 64;
    const ROWS = 42;
    const field = new Float32Array((COLS + 1) * (ROWS + 1));

    const renderFallback = (now: number): void => {
      if (!docHidden) {
        const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
        lastNow = now;
        const s = stateRef.current;
        s.elapsed += dt * speed;
        const packed = packedWaypointsRef.current;

        const w = canvas.width;
        const h = canvas.height;
        const aspectX = w / Math.max(1, h);
        ctx.clearRect(0, 0, w, h);

        for (let r = 0; r <= ROWS; r++) {
          const uy = r / ROWS;
          for (let c = 0; c <= COLS; c++) {
            const ux = c / COLS;
            let minD = 10;
            let mounds = 0;
            for (let i = 0; i < MAX_WAYPOINTS; i++) {
              const wx = packed[i * 3];
              const wy = packed[i * 3 + 1];
              const wz = packed[i * 3 + 2];
              if (wz > 0) {
                const dx = (ux - wx) * aspectX;
                const dy = uy - wy;
                const d = Math.hypot(dx, dy);
                if (d < minD) minD = d;
                mounds += wz * Math.exp(-d * d * 42);
              }
            }
            const motionMask = smoothstepJS(0.125, 0.265, minD);
            const hStat = fbm2d(ux * 3.0, uy * 2.2);
            const hDyn = fbm2d(ux * 3.0 + s.elapsed * 0.04, uy * 2.2 - s.elapsed * 0.03);
            field[r * (COLS + 1) + c] = hStat + (hDyn - hStat) * motionMask + mounds;
          }
        }

        const cw = w / COLS;
        const ch = h / ROWS;
        const stepCount = Math.max(10, Math.round(levels * 0.85));

        for (let lvl = 1; lvl < stepCount; lvl++) {
          const iso = (lvl / stepCount) * 1.25;
          const isMajor = lvl % 5 === 0;
          ctx.beginPath();
          ctx.strokeStyle = isMajor ? "rgba(255, 130, 51, 0.36)" : "rgba(245, 240, 230, 0.14)";
          ctx.lineWidth = isMajor ? 1.5 : 0.9;

          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const i0 = r * (COLS + 1) + c;
              const v0 = field[i0];
              const v1 = field[i0 + 1];
              const v2 = field[i0 + COLS + 2];
              const v3 = field[i0 + COLS + 1];

              const pts: Array<[number, number]> = [];
              if (v0 < iso !== v1 < iso) {
                pts.push([(c + (iso - v0) / (v1 - v0)) * cw, r * ch]);
              }
              if (v1 < iso !== v2 < iso) {
                pts.push([(c + 1) * cw, (r + (iso - v1) / (v2 - v1)) * ch]);
              }
              if (v2 < iso !== v3 < iso) {
                pts.push([(c + (iso - v3) / (v2 - v3)) * cw, (r + 1) * ch]);
              }
              if (v3 < iso !== v0 < iso) {
                pts.push([c * cw, (r + (iso - v0) / (v3 - v0)) * ch]);
              }

              if (pts.length >= 2) {
                ctx.moveTo(pts[0][0], pts[0][1]);
                ctx.lineTo(pts[1][0], pts[1][1]);
              }
            }
          }
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(renderFallback);
    };

    rafId = window.requestAnimationFrame(renderFallback);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
    };
  }, [active, levels, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-topography-canvas=""
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
    />
  );
}
