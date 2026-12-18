import React, { useEffect } from 'react';

/** Drifting colour orbs behind the glass. */
export const Backdrop: React.FC = () => (
  <div aria-hidden="true" className="backdrop">
    <span className="orb orb-a" />
    <span className="orb orb-b" />
    <span className="orb orb-c" />
  </div>
);

/** Feeds scroll position (parallax) and pointer position (card glare) to CSS. */
export function useEffects(): void {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => root.style.setProperty('--scroll', `${window.scrollY}`));
    };
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element).closest?.<HTMLElement>('.glare');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - box.left}px`);
      card.style.setProperty('--my', `${e.clientY - box.top}px`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
}
