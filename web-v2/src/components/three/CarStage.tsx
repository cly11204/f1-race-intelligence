'use client';
import dynamic from 'next/dynamic';
import type { MotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { SceneControl } from './CarScene';
import { CarFallback } from './CarFallback';

const CarScene = dynamic(() => import('./CarScene'), { ssr: false, loading: () => null });

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function useSceneControl() {
  return useRef<SceneControl>({
    introStart: null,
    skipped: false,
    autoRotate: true,
    yaw: 0,
    yawTarget: 0,
    dragging: false,
    heroShift: 1,
  });
}

/**
 * Lazy-loads the WebGL scene, owns drag-to-rotate, and falls back to a static
 * illustration when WebGL is unavailable.
 */
export function CarStage({
  progress,
  control,
  onReady,
  onUnavailable,
  interactive = true,
}: {
  progress?: MotionValue<number>;
  control: React.RefObject<SceneControl>;
  onReady?: () => void;
  onUnavailable?: () => void;
  interactive?: boolean;
}) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [active, setActive] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const last = useRef(0);

  useEffect(() => {
    const ok = hasWebGL();
    setWebgl(ok);
    if (!ok) onUnavailable?.();
  }, [onUnavailable]);

  // Pause rendering when off-screen
  useEffect(() => {
    if (!wrap.current) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [webgl]);

  if (webgl === false) return <CarFallback />;
  if (webgl === null) return null;

  return (
    <div
      ref={wrap}
      className={`absolute inset-0 ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        if (!interactive || !control.current) return;
        control.current.dragging = true;
        last.current = e.clientX;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const c = control.current;
        if (!c?.dragging) return;
        c.yawTarget += (e.clientX - last.current) * 0.008;
        last.current = e.clientX;
      }}
      onPointerUp={() => control.current && (control.current.dragging = false)}
      onPointerCancel={() => control.current && (control.current.dragging = false)}
      aria-hidden
    >
      <CarScene progress={progress} control={control} onReady={onReady} active={active} />
    </div>
  );
}
