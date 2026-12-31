import React, { useEffect, useRef } from 'react';

// A small 3D car service story that crosses the bottom of the login page once
// each time the website is opened or refreshed. It is only decoration: clicks
// go through it, and if anything goes wrong the website works without it.
let played = false; // signing out does not play it a second time

export default function ServiceIntro() {
  const host = useRef(null);

  useEffect(() => {
    if (played) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (navigator.connection?.saveData) return undefined;

    let stopped = false;
    let stopScene;
    let timer;

    const start = async () => {
      try {
        const { playServiceStop } = await import('./serviceStop');
        if (stopped) return;
        played = true;
        stopScene = playServiceStop(host.current);
      } catch (err) {
        console.warn('The opening animation was skipped:', err?.message);
      }
    };
    // The page itself comes first, then the animation is downloaded
    const later = () => {
      timer = setTimeout(start, 600);
    };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('load', later);
      stopScene?.();
    };
  }, []);

  return (
    <div
      ref={host}
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-40 h-[155px] sm:h-[225px] pointer-events-none overflow-hidden print:hidden"
    />
  );
}
