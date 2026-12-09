import { useEffect, useState } from 'react';

const read = (): number =>
  parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;

export const useRemScale = (): number => {
  const [scale, setScale] = useState(read);

  useEffect(() => {
    const update = () => setScale(read());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return scale;
};
