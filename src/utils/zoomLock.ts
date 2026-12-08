/**
 * Locks browser zoom across mobile (pinch, double-tap, Safari gestures)
 * and desktop/laptop (Ctrl/Cmd + wheel, trackpad pinch, Ctrl/Cmd + +/-/0).
 */

type GestureEvent = Event & { scale?: number };

let isZoomLockInstalled = false;

const ZOOM_KEYS = new Set(['+', '=', '-', '_', '0']);
const ZOOM_CODES = new Set([
  'Equal',
  'Minus',
  'Digit0',
  'NumpadAdd',
  'NumpadSubtract',
  'Numpad0',
]);

export function installZoomLock(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || isZoomLockInstalled) {
    return () => {};
  }

  isZoomLockInstalled = true;

  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && (ZOOM_KEYS.has(e.key) || ZOOM_CODES.has(e.code))) {
      e.preventDefault();
    }
  };

  const handleWheel = (e: WheelEvent) => {
    // Trackpad pinch-to-zoom on Chrome/Firefox/Edge/macOS sets ctrlKey = true
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
    }
  };

  const handleGesture = (e: Event) => {
    e.preventDefault();
  };

  const handleTouch = (e: TouchEvent) => {
    const scale = (e as GestureEvent).scale;
    if (e.touches.length > 1 || (typeof scale === 'number' && scale !== 1)) {
      e.preventDefault();
    }
  };

  window.addEventListener('keydown', handleKeyDown, { capture: true });
  window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
  document.addEventListener('gesturestart', handleGesture, { passive: false, capture: true });
  document.addEventListener('gesturechange', handleGesture, { passive: false, capture: true });
  document.addEventListener('gestureend', handleGesture, { passive: false, capture: true });
  document.addEventListener('touchstart', handleTouch, { passive: false, capture: true });
  document.addEventListener('touchmove', handleTouch, { passive: false, capture: true });

  return () => {
    window.removeEventListener('keydown', handleKeyDown, { capture: true });
    window.removeEventListener('wheel', handleWheel, { capture: true });
    document.removeEventListener('gesturestart', handleGesture, { capture: true });
    document.removeEventListener('gesturechange', handleGesture, { capture: true });
    document.removeEventListener('gestureend', handleGesture, { capture: true });
    document.removeEventListener('touchstart', handleTouch, { capture: true });
    document.removeEventListener('touchmove', handleTouch, { capture: true });
    isZoomLockInstalled = false;
  };
}
