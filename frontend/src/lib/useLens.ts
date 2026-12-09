import { type RefObject, useEffect, useRef } from 'react';

import { createLens, type LensController } from './lens';

interface UseLensOptions {
  count: number;
  index: number;
  onSelect: (index: number) => void;
  press: number;
}

export const useLens = (
  ref: RefObject<HTMLElement | null>,
  { count, index, onSelect, press }: UseLensOptions,
) => {
  const controller = useRef<LensController | null>(null);
  const handler = useRef(onSelect);
  const latest = useRef(index);

  useEffect(() => {
    handler.current = onSelect;
    latest.current = index;
  });

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const lens = createLens(box, {
      initial: latest.current,
      onSelect: (i) => handler.current(i),
      press,
    });
    controller.current = lens;
    return () => {
      lens.destroy();
      controller.current = null;
    };
  }, [ref, press]);

  useEffect(() => {
    controller.current?.setIndex(index);
  }, [index, count]);
};
