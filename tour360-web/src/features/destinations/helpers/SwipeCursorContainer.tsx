'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function SwipeCursorContainer({
  children,
  onSwipeLeft,
  onSwipeRight,
}: {
  children: React.ReactNode;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerStartRef = useRef<{ id: number; x: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false });
  const threshold = 65;

  const updateCursor = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setCursor({
      x: Math.min(Math.max(8, bounds.width - 210), event.clientX - bounds.left + 14),
      y: Math.min(Math.max(8, bounds.height - 40), event.clientY - bounds.top + 14),
      visible: true,
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('button, a, input, select, textarea, [role="button"], [data-no-swipe="true"]')) return;
    pointerStartRef.current = { id: event.pointerId, x: event.clientX };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragX(0);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    updateCursor(event);
    const start = pointerStartRef.current;
    if (start?.id === event.pointerId) setDragX(event.clientX - start.x);
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (start?.id !== event.pointerId) return;
    const delta = event.clientX - start.x;
    pointerStartRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragX(0);
    if (delta <= -threshold) onSwipeLeft();
    else if (delta >= threshold) onSwipeRight();
  };

  const cancelPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartRef.current?.id !== event.pointerId) return;
    pointerStartRef.current = null;
    setDragX(0);
  };

  const cursorLabel = dragX <= -threshold ? 'Next →' : dragX >= threshold ? '← Previous' : '← Previous  ·  Swipe  ·  Next →';

  return (
    <div
      ref={containerRef}
      className="relative touch-pan-y"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={cancelPointer}
      onPointerLeave={() => { if (!pointerStartRef.current) setCursor((c) => ({ ...c, visible: false })); }}
    >
      <div className="relative">
        {children}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 bg-gradient-to-r from-primary/10 to-transparent transition-opacity duration-100" style={{ opacity: dragX > 0 ? Math.min(dragX / threshold, 0.3) : 0 }} aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-primary/10 to-transparent transition-opacity duration-100" style={{ opacity: dragX < 0 ? Math.min(-dragX / threshold, 0.3) : 0 }} aria-hidden="true" />
      </div>
      <AnimatePresence>
        {cursor.visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1, x: cursor.x, y: cursor.y }}
            exit={{ opacity: 0, scale: 0.86 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-none absolute left-0 top-0 z-30 hidden whitespace-nowrap rounded-full border border-white/20 bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold text-white shadow-lg backdrop-blur-md md:block"
            aria-hidden="true"
          >
            {cursorLabel}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
