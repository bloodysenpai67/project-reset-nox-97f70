import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useApp } from '../../context/AppContext';
import {
  detectWebGLCapabilities,
  resolveParticleCount,
} from '../../utils/webglCapabilities';

export type ParticleMode =
  | 'startup'
  | 'dashboard'
  | 'nox-idle'
  | 'nox-processing'
  | 'nox-ready'
  | 'focus'
  | 'reset15';

interface ParticleEngineProps {
  mode: ParticleMode;
  interactive?: boolean;
  className?: string;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uTurbulence;
  uniform float uBreath;
  uniform float uAssembly;
  uniform float uIntensity;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  uniform float uSplash;

  attribute float aSeed;
  attribute float aColorMix;
  attribute vec3 aNormal;

  varying float vColorMix;
  varying float vAlpha;
  varying float vSplashGlow;

  // Lightweight GPU curl-like organic displacement
  vec3 organicField(vec3 p, float t, float seed) {
    float nx = sin(p.y * 2.1 + t * 0.9 + seed * 6.2831) * cos(p.z * 1.7 - t * 0.6);
    float ny = sin(p.z * 2.3 - t * 0.8 + seed * 4.12) * cos(p.x * 1.9 + t * 0.7);
    float nz = sin(p.x * 2.0 + t * 0.75 + seed * 5.41) * cos(p.y * 1.8 - t * 0.55);
    return vec3(nx, ny, nz);
  }

  void main() {
    vColorMix = aColorMix;

    // 1. Startup emergence from dispersed cloud into sculpted twisted ring
    float disperse = (1.0 - uAssembly);
    vec3 scattered = position * (1.0 + disperse * 2.4) + aNormal * (disperse * 1.8 * sin(aSeed * 12.0 + uTime));
    vec3 pos = mix(position, scattered, disperse);

    // 2. Gentle organic turbulence + surface attraction
    vec3 turb = organicField(pos, uTime, aSeed) * uTurbulence;
    pos += turb;

    // 3. Breathing-inspired radial expansion (RESET-15)
    pos += aNormal * (uBreath * 0.16);

    // 4. Cursor / touch fluid splash interaction
    vec3 pointer3D = vec3(uPointer.x * 2.35, uPointer.y * 1.65, 0.25);
    vec3 toParticle = pos - pointer3D;
    float dist = length(toParticle);
    float influence = exp(-dist * 1.35) * uSplash;
    vec3 swirl = normalize(vec3(-toParticle.y, toParticle.x, toParticle.z * 0.4) + vec3(0.0001));
    pos += (normalize(toParticle + vec3(0.0001)) * 0.48 + swirl * 0.34) * influence;

    vSplashGlow = clamp(influence * 1.4, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseSize = mix(2.2, 4.4, aSeed);
    float depthScale = 4.2 / max(1.2, -mvPosition.z);
    gl_PointSize = clamp(baseSize * depthScale * uPixelRatio, 1.2, 11.0);

    // Soft depth & intensity attenuation
    vAlpha = clamp((0.35 + 0.65 * uAssembly) * uIntensity * (0.65 + 0.35 * sin(uTime + aSeed * 6.28)), 0.05, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vColorMix;
  varying float vAlpha;
  varying float vSplashGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float soft = smoothstep(0.5, 0.04, d);
    soft = pow(soft, 1.45);

    vec3 softGrey = vec3(0.58, 0.63, 0.71);
    vec3 crispWhite = vec3(0.96, 0.97, 0.98);
    vec3 lavender = vec3(0.667, 0.533, 1.0); // #AA88FF

    // White & soft-grey base with sparse lavender highlights (~14%)
    vec3 baseCol = mix(softGrey, crispWhite, smoothstep(0.15, 0.85, vColorMix));
    float isLavender = smoothstep(0.84, 0.96, vColorMix);
    vec3 finalCol = mix(baseCol, lavender, max(isLavender, vSplashGlow * 0.75));

    gl_FragColor = vec4(finalCol, soft * vAlpha);
  }
`;

function createSculptedRingGeometry(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const colorMix = new Float32Array(count);

  const majorR = 1.62;
  const minorR = 0.46;

  // Deterministic pseudo-random helper for consistent sculpture
  let s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const u = rand() * Math.PI * 2;
    const v = rand() * Math.PI * 2;

    // Organic twist & hollow shell thickness
    const twist = 0.16 * Math.sin(3 * u + 2 * v) + 0.08 * Math.cos(5 * u - v);
    const shellOffset = (rand() - 0.5) * 0.13;
    const r = minorR + twist + shellOffset;

    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const cosV = Math.cos(v);
    const sinV = Math.sin(v);

    // Twisted figure-eight / organic ring warp
    const warpZ = 0.28 * Math.sin(2 * u);
    const x = (majorR + r * cosV) * cosU;
    const y = (majorR + r * cosV) * sinU * 0.78 + 0.12 * Math.sin(3 * u);
    const z = r * sinV + warpZ;

    const idx = i * 3;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;

    // Outward tube normal
    const nx = cosV * cosU;
    const ny = cosV * sinU;
    const nz = sinV;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals[idx] = nx / nLen;
    normals[idx + 1] = ny / nLen;
    normals[idx + 2] = nz / nLen;

    seeds[i] = rand();
    colorMix[i] = rand();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aNormal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));
  return geometry;
}

export const ParticleEngine: React.FC<ParticleEngineProps> = ({
  mode,
  interactive = true,
  className = '',
}) => {
  const { data } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const capabilities = useMemo(() => detectWebGLCapabilities(), []);
  const particleCount = useMemo(
    () => resolveParticleCount(data.settings.particleQuality, capabilities),
    [data.settings.particleQuality, capabilities]
  );

  // Live mode ref so animation loop adapts without recreating WebGL context
  const modeRef = useRef<ParticleMode>(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || particleCount <= 0 || contextLost) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let points: THREE.Points | null = null;
    let rafId = 0;
    let isHidden = document.hidden;

    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);
    let splashStrength = 0;
    let assemblyProgress = modeRef.current === 'startup' ? 0 : 1;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || 300, container.clientHeight || 200);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || 300) / Math.max(1, container.clientHeight || 200),
      0.1,
      50
    );
    camera.position.set(0, 0, 5.1);

    geometry = createSculptedRingGeometry(particleCount);
    material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uTurbulence: { value: 0.08 },
        uBreath: { value: 0 },
        uAssembly: { value: assemblyProgress },
        uIntensity: { value: 0.85 },
        uPixelRatio: { value: dpr },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uSplash: { value: 0 },
      },
    });

    points = new THREE.Points(geometry, material);
    scene.add(points);

    // ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        if (renderer && camera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Pointer & touch interaction
    const updatePointer = (clientX: number, clientY: number) => {
      if (!interactive || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerTarget.set(nx, ny);
      splashStrength = Math.min(1.4, splashStrength + 0.55);
    };

    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    };

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
    }

    const onVisibilityChange = () => {
      isHidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (isHidden || !renderer || !scene || !camera || !material || !points) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curMode = modeRef.current;

      // Mode-specific speed, turbulence, breathing & intensity
      let speed = 0.55;
      let targetTurbulence = 0.08;
      let targetIntensity = 0.85;
      let breathValue = 0;

      if (curMode === 'startup') {
        speed = 0.75;
        targetTurbulence = 0.11;
        targetIntensity = 0.95;
        assemblyProgress = Math.min(1, assemblyProgress + dt * 0.42);
      } else if (curMode === 'focus') {
        speed = 0.18;
        targetTurbulence = 0.03;
        targetIntensity = 0.38;
        assemblyProgress = 1;
      } else if (curMode === 'reset15') {
        speed = 0.25;
        targetTurbulence = 0.035;
        targetIntensity = 0.65;
        breathValue = Math.sin((elapsed * Math.PI * 2) / 8.0); // 8s calm breathing cycle
        assemblyProgress = 1;
      } else if (curMode === 'nox-idle') {
        speed = 0.35;
        targetTurbulence = 0.05;
        targetIntensity = 0.62;
        assemblyProgress = 1;
      } else if (curMode === 'nox-processing') {
        speed = 1.25;
        targetTurbulence = 0.16;
        targetIntensity = 0.95;
        assemblyProgress = 1;
      } else if (curMode === 'nox-ready') {
        speed = 0.65;
        targetTurbulence = 0.09;
        targetIntensity = 1.0;
        breathValue = 0.35;
        assemblyProgress = 1;
      }

      elapsed += dt * speed;

      // Smooth pointer & splash decay (particles gradually settle back into original shape)
      pointerCurrent.lerp(pointerTarget, 0.08);
      splashStrength = Math.max(0, splashStrength - dt * 1.45);

      // Subtle camera parallax following cursor
      if (interactive) {
        camera.position.x += (pointerCurrent.x * 0.28 - camera.position.x) * 0.05;
        camera.position.y += (pointerCurrent.y * 0.2 - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);
      }

      // Gentle sculpture rotation
      points.rotation.y = elapsed * 0.32;
      points.rotation.x = Math.sin(elapsed * 0.25) * 0.22;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uTurbulence.value +=
        (targetTurbulence - material.uniforms.uTurbulence.value) * 0.08;
      material.uniforms.uBreath.value +=
        (breathValue - material.uniforms.uBreath.value) * 0.08;
      material.uniforms.uAssembly.value = assemblyProgress;
      material.uniforms.uIntensity.value +=
        (targetIntensity - material.uniforms.uIntensity.value) * 0.08;
      material.uniforms.uPointer.value.copy(pointerCurrent);
      material.uniforms.uSplash.value = splashStrength;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('touchmove', onTouchMove);
      }
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      if (geometry) geometry.dispose();
      if (material) material.dispose();
      if (renderer) {
        renderer.dispose();
        if (canvasEl.parentNode === container) {
          container.removeChild(canvasEl);
        }
      }
    };
  }, [particleCount, interactive, contextLost]);

  // Graceful CSS / static fallback when WebGL is unavailable, context lost, or reduced-motion is enabled
  if (particleCount === 0 || contextLost) {
    return (
      <div
        className={`pointer-events-none relative overflow-hidden ${className}`}
        data-particle-engine="fallback"
        data-particle-count="0"
        data-particle-mode={mode}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(170,136,255,0.14),rgba(178,13,45,0.08)_45%,transparent_72%)]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none relative overflow-hidden ${className}`}
      data-particle-engine="webgl"
      data-particle-count={particleCount}
      data-particle-mode={mode}
      aria-hidden="true"
    />
  );
};
