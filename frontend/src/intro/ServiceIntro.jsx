import React, { useEffect, useRef } from 'react';

// A small 3D car service story that crosses the bottom of the login page once
// each time the website is opened or refreshed. On phones and tablets a
// smaller car uses the empty space above the form, so it never covers any words,
// and it waits until that space is on the screen. It is only decoration: clicks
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
    let seen;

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
      timer = setTimeout(() => {
        import('./serviceStop').catch(() => {}); // ready before the space is reached
        seen = new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            seen.disconnect();
            start();
          },
          { threshold: 0.9 },
        );
        seen.observe(host.current);
      }, 600);
    };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });

    return () => {
      stopped = true;
      clearTimeout(timer);
      seen?.disconnect();
      window.removeEventListener('load', later);
      stopScene?.();
    };
  }, []);

  return (
    <div
      ref={host}
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-[88px] lg:fixed lg:top-auto lg:bottom-0 lg:z-40 lg:h-[225px] pointer-events-none overflow-hidden print:hidden"
    />
  );
}
