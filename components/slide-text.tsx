"use client";
import { useEffect, useRef, useState } from "react";

/** One line that never wraps: a text too long for its place slides to the end and back. */
export function SlideText({ children }: { children: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState(0);
  useEffect(() => {
    const el = box.current!;
    const measure = () => setOver(Math.max(0, el.scrollWidth - el.clientWidth));
    const watch = new ResizeObserver(measure); // also runs once at the start
    watch.observe(el);
    document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [children]);
  return (
    <span ref={box} className="block min-w-0 flex-1 overflow-hidden">
      <span
        className={over ? "slide slide-on" : "slide"}
        // about 25px a second, plus the pause at both ends
        style={{ "--shift": `-${over}px`, "--time": `${2.5 + over / 25}s` } as React.CSSProperties}
      >
        {children}
      </span>
    </span>
  );
}
