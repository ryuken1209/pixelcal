'use client';

import { useCallback, useEffect, useRef } from 'react';

interface GlassTiltHandlers<T extends HTMLElement> {
  tiltRef: React.RefObject<T | null>;
  onPointerMove: (event: React.PointerEvent<T>) => void;
  onPointerLeave: () => void;
}

export function useGlassTilt<T extends HTMLElement>(maxTiltDeg = 6): GlassTiltHandlers<T> {
  const tiltRef = useRef<T | null>(null);
  const rafRef = useRef<number>(0);
  const pendingRef = useRef<{ rx: number; ry: number; gx: number; gy: number } | null>(null);

  const flushTilt = useCallback(() => {
    rafRef.current = 0;
    const el = tiltRef.current;
    const next = pendingRef.current;
    if (!el || !next) return;

    el.style.setProperty('--rx', `${next.rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${next.ry.toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${next.gx.toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${next.gy.toFixed(1)}%`);
  }, []);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<T>) => {
      const el = tiltRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

      pendingRef.current = {
        rx: (0.5 - py) * maxTiltDeg * 2,
        ry: (px - 0.5) * maxTiltDeg * 2,
        gx: px * 100,
        gy: py * 100,
      };

      if (rafRef.current === 0) {
        rafRef.current = window.requestAnimationFrame(flushTilt);
      }
    },
    [flushTilt, maxTiltDeg]
  );

  const onPointerLeave = useCallback(() => {
    pendingRef.current = { rx: 0, ry: 0, gx: 18, gy: 14 };
    if (rafRef.current === 0) {
      rafRef.current = window.requestAnimationFrame(flushTilt);
    }
  }, [flushTilt]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== 0) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return { tiltRef, onPointerMove, onPointerLeave };
}
