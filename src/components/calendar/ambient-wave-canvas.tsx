'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import type { AtelierTheme, TileColor } from '@/types/calendar';

const SHOCKWAVE_EVENT = 'pixelcal:shockwave';

interface ShockwaveDetail {
  color: TileColor;
}

interface ActiveShockwave {
  color: TileColor;
  startTime: number;
  originX: number;
  originY: number;
}

interface CloudPuffSpec {
  offsetNorm: number;
  yNorm: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  spriteIdx: number;
  bobPhase: number;
  bobAmp: number;
}

interface CloudStratum {
  periodSec: number;
  parallaxPx: number;
  yMinFrac: number;
  yMaxFrac: number;
  baseWidth: number;
  baseHeight: number;
  puffs: CloudPuffSpec[];
}

const SHOCKWAVE_RGB: Record<TileColor, [number, number, number]> = {
  red: [244, 63, 94], // Crimson Silk
  blue: [56, 189, 248], // Cerulean Mist
  green: [16, 185, 129], // Botanical Emerald
  violet: [168, 85, 247], // Royal Amethyst
};

export function emitColorShockwave(color: TileColor): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<ShockwaveDetail>(SHOCKWAVE_EVENT, {
      detail: { color },
    })
  );
}

function createVolumetricSprite(
  variant: number,
  palette: { primary: [number, number, number]; highlight: [number, number, number]; alpha: number }
): HTMLCanvasElement {
  const w = 360;
  const h = 180;
  const sprite = document.createElement('canvas');
  sprite.width = w;
  sprite.height = h;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;

  const [pr, pg, pb] = palette.primary;
  const [hr, hg, hb] = palette.highlight;

  const lobes =
    variant === 0
      ? [
          { cx: 0.28, cy: 0.58, r: 0.24, hi: 0.35 },
          { cx: 0.48, cy: 0.46, r: 0.31, hi: 0.65 },
          { cx: 0.68, cy: 0.56, r: 0.25, hi: 0.4 },
          { cx: 0.52, cy: 0.66, r: 0.28, hi: 0.2 },
        ]
      : variant === 1
        ? [
            { cx: 0.24, cy: 0.6, r: 0.22, hi: 0.3 },
            { cx: 0.42, cy: 0.5, r: 0.29, hi: 0.55 },
            { cx: 0.62, cy: 0.48, r: 0.28, hi: 0.6 },
            { cx: 0.77, cy: 0.6, r: 0.21, hi: 0.25 },
          ]
        : [
            { cx: 0.32, cy: 0.56, r: 0.28, hi: 0.45 },
            { cx: 0.54, cy: 0.52, r: 0.32, hi: 0.58 },
            { cx: 0.72, cy: 0.62, r: 0.22, hi: 0.28 },
          ];

  for (const lobe of lobes) {
    const x = lobe.cx * w;
    const y = lobe.cy * h;
    const rad = lobe.r * w;
    const grad = sctx.createRadialGradient(x, y - rad * 0.16, rad * 0.04, x, y, rad);
    const topR = Math.round(pr + (hr - pr) * lobe.hi);
    const topG = Math.round(pg + (hg - pg) * lobe.hi);
    const topB = Math.round(pb + (hb - pb) * lobe.hi);

    grad.addColorStop(0, `rgba(${topR}, ${topG}, ${topB}, ${palette.alpha})`);
    grad.addColorStop(0.42, `rgba(${pr}, ${pg}, ${pb}, ${palette.alpha * 0.58})`);
    grad.addColorStop(0.75, `rgba(${pr}, ${pg}, ${pb}, ${palette.alpha * 0.18})`);
    grad.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0)`);

    sctx.save();
    sctx.translate(x, y);
    sctx.scale(1.15, 0.68);
    sctx.translate(-x, -y);
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(x, y, rad, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();
  }

  return sprite;
}

function buildStrata(): CloudStratum[] {
  const makePuffs = (count: number, seedOffset: number, alphaBase: number): CloudPuffSpec[] => {
    const puffs: CloudPuffSpec[] = [];
    for (let i = 0; i < count; i++) {
      const s = Math.sin((i + 1 + seedOffset) * 12.9898) * 43758.5453;
      const frac = s - Math.floor(s);
      const s2 = Math.sin((i + 7 + seedOffset) * 78.233) * 19341.23;
      const frac2 = s2 - Math.floor(s2);

      puffs.push({
        offsetNorm: (i + frac * 0.55) / count,
        yNorm: frac2,
        scaleX: 0.9 + frac * 0.55,
        scaleY: 0.78 + frac2 * 0.45,
        alpha: alphaBase * (0.78 + frac * 0.38),
        spriteIdx: i % 3,
        bobPhase: frac * Math.PI * 2,
        bobAmp: 4 + frac2 * 8,
      });
    }
    return puffs;
  };

  return [
    // Horizon haze (82s, subtle parallax)
    {
      periodSec: 82,
      parallaxPx: 10,
      yMinFrac: 0.36,
      yMaxFrac: 0.64,
      baseWidth: 520,
      baseHeight: 230,
      puffs: makePuffs(8, 1, 0.55),
    },
    // Mid-ground billows (58s, ±18px parallax)
    {
      periodSec: 58,
      parallaxPx: 18,
      yMinFrac: 0.46,
      yMaxFrac: 0.84,
      baseWidth: 460,
      baseHeight: 220,
      puffs: makePuffs(10, 17, 0.68),
    },
    // Foreground wisps (36s, ±30px parallax)
    {
      periodSec: 36,
      parallaxPx: 30,
      yMinFrac: 0.62,
      yMaxFrac: 1.0,
      baseWidth: 540,
      baseHeight: 240,
      puffs: makePuffs(9, 43, 0.76),
    },
  ];
}

interface AmbientWaveCanvasProps {
  theme: AtelierTheme;
}

export function AmbientWaveCanvas({ theme }: AmbientWaveCanvasProps) {
  const planetLayerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<AtelierTheme>(theme);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, active: false });
  const shockwavesRef = useRef<ActiveShockwave[]>([]);
  const redrawStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    redrawStaticRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;

    // Pre-bake volumetric cloud puff sprites for both themes (6 tiny offscreen canvases total)
    const obsidianSprites = [0, 1, 2].map((v) =>
      createVolumetricSprite(v, {
        primary: v === 0 ? [190, 24, 93] : [124, 58, 237],
        highlight: v === 2 ? [253, 164, 175] : [192, 132, 252],
        alpha: 0.24,
      })
    );

    const alabasterSprites = [0, 1, 2].map((v) =>
      createVolumetricSprite(v, {
        primary: v === 1 ? [186, 230, 253] : [224, 242, 254],
        highlight: [255, 255, 255],
        alpha: 0.26,
      })
    );

    const strata = buildStrata();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const drawFrame = (nowMs: number, elapsedSec: number) => {
      const isObsidian = themeRef.current === 'obsidian';
      ctx.clearRect(0, 0, width, height);

      // Smooth cursor lerp (zero React state re-renders)
      const ptr = pointerRef.current;
      const lerpFactor = ptr.active ? 0.08 : 0.035;
      ptr.x += (ptr.targetX - ptr.x) * lerpFactor;
      ptr.y += (ptr.targetY - ptr.y) * lerpFactor;

      // Apply ±8px 3D depth parallax to background planet image layer
      if (planetLayerRef.current) {
        const px = (-ptr.x * 8).toFixed(2);
        const py = (-ptr.y * 8).toFixed(2);
        planetLayerRef.current.style.transform = `translate3d(${px}px, ${py}px, 0) scale(1.04)`;
      }

      // 1. Multi-plane drifting volumetric clouds across lower two-thirds
      const sprites = isObsidian ? obsidianSprites : alabasterSprites;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let sIdx = 0; sIdx < strata.length; sIdx++) {
        const layer = strata[sIdx];
        const parallaxX = -ptr.x * layer.parallaxPx;
        const parallaxY = -ptr.y * (layer.parallaxPx * 0.45);
        const spanW = width + layer.baseWidth * 1.8;
        const driftProgress = (elapsedSec / layer.periodSec) % 1;

        for (let pIdx = 0; pIdx < layer.puffs.length; pIdx++) {
          const puff = layer.puffs[pIdx];
          const w = layer.baseWidth * puff.scaleX;
          const h = layer.baseHeight * puff.scaleY;

          // Seamless horizontal wrap across spanW
          const rawNorm = (puff.offsetNorm + driftProgress) % 1;
          const x = rawNorm * spanW - layer.baseWidth * 0.9 + parallaxX;
          const baseY =
            height * (layer.yMinFrac + puff.yNorm * (layer.yMaxFrac - layer.yMinFrac));
          const bob = Math.sin(elapsedSec * 0.35 + puff.bobPhase) * puff.bobAmp;
          const y = baseY - h * 0.5 + bob + parallaxY;

          ctx.globalAlpha = puff.alpha;
          ctx.drawImage(sprites[puff.spriteIdx], x, y, w, h);
        }
      }

      // 2. Subtle lower horizon atmospheric glow tie-in
      ctx.globalAlpha = 1;
      const horizonGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      if (isObsidian) {
        horizonGrad.addColorStop(0, 'rgba(15, 10, 28, 0)');
        horizonGrad.addColorStop(0.5, 'rgba(190, 24, 93, 0.08)');
        horizonGrad.addColorStop(1, 'rgba(124, 58, 237, 0.12)');
      } else {
        horizonGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        horizonGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.14)');
        horizonGrad.addColorStop(1, 'rgba(255, 255, 255, 0.22)');
      }
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);

      // 3. Expanding Jewel Color Shockwave across the cloud layer
      const activeShocks = shockwavesRef.current.filter((sw) => nowMs - sw.startTime < 1500);
      shockwavesRef.current = activeShocks;

      for (let i = 0; i < activeShocks.length; i++) {
        const sw = activeShocks[i];
        const age = (nowMs - sw.startTime) / 1000;
        const progress = age / 1.5;
        const maxRad = Math.max(width, height) * 0.85;
        const radius = progress * maxRad;
        const ringWidth = Math.max(80, maxRad * 0.22);
        const fade = (1 - progress) * (1 - progress);
        const [sr, sg, sb] = SHOCKWAVE_RGB[sw.color];
        const sx = width * (0.5 + sw.originX * 0.5);
        const sy = height * (0.5 + sw.originY * 0.5);

        const innerR = Math.max(0, radius - ringWidth);
        const outerR = radius + ringWidth * 0.35;
        const swGrad = ctx.createRadialGradient(sx, sy, innerR, sx, sy, outerR);
        swGrad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0)`);
        swGrad.addColorStop(0.6, `rgba(${sr}, ${sg}, ${sb}, ${(0.34 * fade).toFixed(3)})`);
        swGrad.addColorStop(0.85, `rgba(255, 255, 255, ${(0.2 * fade).toFixed(3)})`);
        swGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);

        ctx.fillStyle = swGrad;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();
    };

    let rafId = 0;
    let startTimeMs = performance.now();
    let pausedAtMs = 0;

    const tick = (nowMs: number) => {
      const elapsedSec = (nowMs - startTimeMs) / 1000;
      drawFrame(nowMs, elapsedSec);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReducedMotion || document.hidden || rafId !== 0) return;
      if (pausedAtMs > 0) {
        startTimeMs += performance.now() - pausedAtMs;
        pausedAtMs = 0;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAtMs = performance.now();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        stopLoop();
        if (planetLayerRef.current) {
          planetLayerRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1.04)';
        }
        drawFrame(performance.now(), 0);
      } else {
        startLoop();
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerRef.current.targetX = (event.clientX / Math.max(1, width)) * 2 - 1;
      pointerRef.current.targetY = (event.clientY / Math.max(1, height)) * 2 - 1;
      pointerRef.current.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.targetX = 0;
      pointerRef.current.targetY = 0;
    };

    const handleShockwave = (event: Event) => {
      const customEvent = event as CustomEvent<ShockwaveDetail>;
      const color = customEvent.detail?.color;
      if (!color) return;
      shockwavesRef.current.push({
        color,
        startTime: performance.now(),
        originX: pointerRef.current.active ? pointerRef.current.x : 0,
        originY: pointerRef.current.active ? pointerRef.current.y : 0,
      });
      if (prefersReducedMotion) {
        drawFrame(performance.now(), 0);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionQuery.addEventListener('change', handleMotionChange);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener(SHOCKWAVE_EVENT, handleShockwave);

    redrawStaticRef.current = () => {
      if (prefersReducedMotion) {
        drawFrame(performance.now(), 0);
      }
    };

    if (prefersReducedMotion) {
      drawFrame(performance.now(), 0);
    } else {
      startLoop();
    }

    return () => {
      redrawStaticRef.current = null;
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener(SHOCKWAVE_EVENT, handleShockwave);
    };
  }, []);

  const isObsidian = theme === 'obsidian';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Full-bleed planetary backdrop with ±8px GPU depth parallax */}
      <div
        ref={planetLayerRef}
        style={{ transform: 'translate3d(0px, 0px, 0) scale(1.04)', willChange: 'transform' }}
        className="absolute inset-0"
      >
        <Image
          src="/backgrounds/dark-planet-clouds.png"
          alt=""
          fill
          unoptimized
          preload
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-500 ${
            isObsidian ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <Image
          src="/backgrounds/light-celestial-clouds.png"
          alt=""
          fill
          unoptimized
          preload
          sizes="100vw"
          className={`object-cover object-center transition-opacity duration-500 ${
            isObsidian ? 'opacity-0' : 'opacity-100'
          }`}
        />
      </div>

      {/* Real-time 60fps volumetric clouds & shockwave canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
