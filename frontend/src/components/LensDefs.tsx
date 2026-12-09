import { useEffect, useState } from 'react';

import { lensMapUrl } from '../lib/lensMap';

const FALLBACK = { h: 62, w: 104 };

export const LensDefs = () => {
  const [size, setSize] = useState(FALLBACK);

  useEffect(() => {
    const measure = () => {
      const item = document.querySelector<HTMLElement>('.tabbar [data-item]');
      if (!item) return;
      const next = {
        h: Math.round(item.offsetHeight),
        w: Math.round(item.offsetWidth),
      };
      setSize((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
    };
    measure();
    const bar = document.querySelector('.tabbar');
    const observer = new ResizeObserver(measure);
    if (bar) observer.observe(bar);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <svg aria-hidden height={0} style={{ position: 'absolute' }} width={0}>
      <filter
        colorInterpolationFilters="sRGB"
        filterUnits="userSpaceOnUse"
        height={size.h}
        id="lensfx"
        primitiveUnits="userSpaceOnUse"
        width={size.w}
        x={0}
        y={0}
      >
        <feGaussianBlur in="SourceGraphic" result="b" stdDeviation={0.5} />
        <feImage
          height={size.h}
          href={lensMapUrl(size.w, size.h)}
          preserveAspectRatio="none"
          result="map"
          width={size.w}
          x={0}
          y={0}
        />
        <feDisplacementMap
          in="b"
          in2="map"
          scale={46}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  );
};
