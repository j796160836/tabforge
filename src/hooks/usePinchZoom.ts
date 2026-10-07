import { useEffect, useRef, type RefObject } from "react";

export interface PinchHandlers {
  /** A pinch began; remember the sizes the factor applies to. */
  start: () => void;
  /** Total scale since start (1 = unchanged). */
  scale: (factor: number) => void;
  end: () => void;
}

/**
 * Two-finger pinch (touch) and trackpad pinch / Ctrl+wheel on `target`. The page itself never zooms;
 * instead the handlers resize the score, and `scroller` is adjusted so the content under the fingers
 * stays in place.
 */
export function usePinchZoom(target: RefObject<HTMLElement | null>, scroller: RefObject<HTMLElement | null>, handlers: PinchHandlers, enabled = true) {
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    const element = target.current;
    if (!enabled || !element) return;
    let startDistance = 0;
    let frame = 0;
    // Where the gesture is anchored: its offset in the scroller, and the scroll position and content height at start.
    let anchor = { offset: 0, scrollTop: 0, height: 1 };
    let wheelFactor = 1;
    let wheelTimer = 0;

    const begin = (clientY: number) => {
      const box = scroller.current;
      anchor = box
        ? { offset: clientY - box.getBoundingClientRect().top, scrollTop: box.scrollTop, height: box.scrollHeight || 1 }
        : { offset: 0, scrollTop: 0, height: 1 };
      latest.current.start();
    };
    const apply = (factor: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        latest.current.scale(factor);
        // Wait for the resized score to lay out, then keep the anchored content under the fingers.
        requestAnimationFrame(() => {
          const box = scroller.current;
          if (!box) return;
          box.scrollTop = (anchor.scrollTop + anchor.offset) * (box.scrollHeight / anchor.height) - anchor.offset;
        });
      });
    };
    const distance = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      startDistance = distance(event.touches);
      begin((event.touches[0].clientY + event.touches[1].clientY) / 2);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!startDistance || event.touches.length !== 2) return;
      event.preventDefault();
      apply(distance(event.touches) / startDistance);
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (!startDistance || event.touches.length >= 2) return;
      startDistance = 0;
      latest.current.end();
    };
    // Trackpad pinch arrives as wheel events with ctrlKey (also Ctrl+mouse wheel).
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      if (!wheelTimer) { wheelFactor = 1; begin(event.clientY); }
      wheelFactor *= Math.exp(-event.deltaY / 300);
      apply(wheelFactor);
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => { wheelTimer = 0; latest.current.end(); }, 250);
    };
    // Safari's own pinch-zoom of the page.
    const onGesture = (event: Event) => event.preventDefault();

    element.addEventListener("touchstart", onTouchStart, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    element.addEventListener("touchend", onTouchEnd);
    element.addEventListener("touchcancel", onTouchEnd);
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("gesturestart", onGesture);
    element.addEventListener("gesturechange", onGesture);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", onTouchEnd);
      element.removeEventListener("touchcancel", onTouchEnd);
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("gesturestart", onGesture);
      element.removeEventListener("gesturechange", onGesture);
    };
  }, [target, scroller, enabled]);
}
