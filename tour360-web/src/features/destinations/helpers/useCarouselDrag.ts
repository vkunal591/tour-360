'use client';

import { useRef, useState } from 'react';

export function useCarouselDrag() {
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const carouselTrackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; offsetX: number; moved: boolean } | null>(null);
  const wheelTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);

  const getOffset = (track: HTMLDivElement) => {
    const transform = window.getComputedStyle(track).transform;
    return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41;
  };

  const resumeAtOffset = (track: HTMLDivElement, offset: number) => {
    const loopWidth = track.getBoundingClientRect().width / 2;
    const durationMs = Number.parseFloat(window.getComputedStyle(track).animationDuration) * 1000;
    if (loopWidth > 0 && durationMs > 0) {
      const progress = (((-offset % loopWidth) + loopWidth) % loopWidth) / loopWidth;
      track.style.animationDelay = `${-progress * durationMs}ms`;
    }
    track.style.transform = '';
    track.style.animationName = '';
    track.style.animationPlayState = 'paused';
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea')) return;
    const track = carouselTrackRef.current;
    if (!track) return;
    const offsetX = getOffset(track);
    track.style.animationPlayState = 'paused';
    track.style.animationName = 'none';
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, offsetX, moved: false };
    setIsCarouselPaused(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const track = carouselTrackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 5 && !drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    track.style.transform = `translate3d(${drag.offsetX + delta}px, 0, 0)`;
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const track = carouselTrackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;
    const offsetX = drag.offsetX + event.clientX - drag.startX;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    resumeAtOffset(track, offsetX);
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => { suppressClickRef.current = false; }, 0);
    }
  };

  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const track = carouselTrackRef.current;
    if (!track) return;
    event.preventDefault();
    const nextOffset = getOffset(track) - event.deltaX;
    track.style.animationPlayState = 'paused';
    track.style.animationName = 'none';
    track.style.transform = `translate3d(${nextOffset}px, 0, 0)`;
    setIsCarouselPaused(true);
    if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = window.setTimeout(() => {
      resumeAtOffset(track, nextOffset);
      wheelTimerRef.current = null;
    }, 180);
  };

  return { isCarouselPaused, setIsCarouselPaused, carouselTrackRef, suppressClickRef, onPointerDown, onPointerMove, finishPointer, onWheel };
}
