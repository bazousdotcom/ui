import { useEffect, useState } from "react";

const CHANGED = "bz-motion";
const choice = () => typeof document === "undefined" ? undefined : document.documentElement.dataset.bzMotion;

/**
 * Whether scenes move. The system's « reduce motion » setting decides until the person presses a scene's play
 * or pause button. That choice is `data-bz-motion` ("on" or "off") on the page and holds for every scene; the kit
 * stores nothing: an application that wants to keep it listens to the window's `bz-motion` event and sets the
 * attribute again on the next visit.
 */
export function useMotion(): [boolean, (moving: boolean) => void] {
  const query = () => typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const read = () => { const said = choice(); return said ? said === "on" : !(query()?.matches ?? false); };
  const [moving, setMoving] = useState(read);
  useEffect(() => {
    const q = query();
    const change = () => setMoving(read());
    q?.addEventListener?.("change", change);
    window.addEventListener(CHANGED, change);
    return () => { q?.removeEventListener?.("change", change); window.removeEventListener(CHANGED, change); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [moving, (next) => {
    document.documentElement.dataset.bzMotion = next ? "on" : "off";
    window.dispatchEvent(new Event(CHANGED));
  }];
}

export function MotionIcon({ moving, size = 19 }: { moving: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={moving ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} />
    </svg>
  );
}
