"use client";

import { useEffect, useState } from "react";

// Anything that moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2).
// This sets data-motion="off" on the page. The canvas, ticker and word effect all listen for it.
// It is not saved anywhere, so it asks nothing of the visitor's browser storage.
export function MotionToggle({ className = "" }: { className?: string }): React.JSX.Element {
  const [off, setOff] = useState(false);

  useEffect(() => {
    const sync = (): void => setOff(document.documentElement.dataset.motion === "off");
    sync();
    addEventListener("motionchange", sync);
    return () => removeEventListener("motionchange", sync);
  }, []);

  function toggle(): void {
    const now = document.documentElement.dataset.motion === "off";
    if (now) delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = "off";
    dispatchEvent(new Event("motionchange"));
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={off} className={`motion-toggle ${className}`}>
      {off ? "Play animations" : "Pause animations"}
    </button>
  );
}
