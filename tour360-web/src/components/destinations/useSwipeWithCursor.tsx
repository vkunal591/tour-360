'use client';

import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { AppIcon } from '@/components/ui/AppIcon';

interface SwipeCursorWrapperProps {
  onSwipeLeft: () => void;   // Dragging finger/mouse left -> Next item
  onSwipeRight: () => void;  // Dragging finger/mouse right -> Prev item
  prevLabel?: string;
  nextLabel?: string;
  children: React.ReactNode;
  className?: string;
}

export function SwipeCursorContainer({
  onSwipeLeft,
  onSwipeRight,
  prevLabel = 'Prev',
  nextLabel = 'Next',
  children,
  className = '',
}: SwipeCursorWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);

  // Smooth spring-driven cursor coordinates
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const springX = useSpring(cursorX, { stiffness: 500, damping: 35 });
  const springY = useSpring(cursorY, { stiffness: 500, damping: 35 });

  const SWIPE_THRESHOLD = 65; // px required to trigger destination switch

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
    }
    if (startXRef.current !== null) {
      setDragDelta(e.clientX - startXRef.current);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore drags starting on buttons, links, or the mini-panorama
    const target = e.target as HTMLElement;
    if (target.closest('button, a, [data-no-swipe="true"]')) return;

    startXRef.current = e.clientX;
    setDragDelta(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null) return;
    const delta = e.clientX - startXRef.current;

    if (delta <= -SWIPE_THRESHOLD) {
      onSwipeLeft();  // Swiped left -> Go Next
    } else if (delta >= SWIPE_THRESHOLD) {
      onSwipeRight(); // Swiped right -> Go Previous
    }

    startXRef.current = null;
    setDragDelta(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const isDragging = startXRef.current !== null;
  const willTriggerRight = dragDelta >= SWIPE_THRESHOLD;
  const willTriggerLeft = dragDelta <= -SWIPE_THRESHOLD;

  return (
    <div
      ref={containerRef}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
        startXRef.current = null;
        setDragDelta(0);
      }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`relative select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${className}`}
    >
      {/* Floating Custom Mouse Cursor Pill */}
      {isHovered && (
        <motion.div
          style={{
            left: springX,
            top: springY,
            x: '-50%',
            y: '-135%',
          }}
          animate={{
            scale: isDragging ? 1.12 : 1,
            backgroundColor:
              willTriggerLeft || willTriggerRight
                ? 'var(--color-primary, #2563eb)'
                : 'rgba(15, 23, 42, 0.88)',
          }}
          transition={{ duration: 0.15 }}
          className="pointer-events-none fixed z-50 hidden items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-bold text-white shadow-xl backdrop-blur-md md:flex"
        >
          {dragDelta > 12 ? (
            <>
              <AppIcon name="chevronLeft" size={13} />
              <span>{willTriggerRight ? `Release: ${prevLabel}` : prevLabel}</span>
            </>
          ) : dragDelta < -12 ? (
            <>
              <span>{willTriggerLeft ? `Release: ${nextLabel}` : nextLabel}</span>
              <AppIcon name="chevronRight" size={13} />
            </>
          ) : (
            <>
              <AppIcon name="chevronLeft" size={12} className="opacity-70" />
              <span>Swipe</span>
              <AppIcon name="chevronRight" size={12} className="opacity-70" />
            </>
          )}
        </motion.div>
      )}

      {/* Subtle horizontal drag feedback */}
      <motion.div
        animate={{ x: isDragging ? Math.max(-40, Math.min(40, dragDelta * 0.25)) : 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        {children}
      </motion.div>
    </div>
  );
}