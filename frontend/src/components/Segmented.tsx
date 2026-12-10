import { useRef } from 'react';

import { useLens } from '../lib/useLens';

interface SegmentedProps<T extends string> {
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}

export const Segmented = <T extends string>({
  onChange,
  options,
  value,
}: SegmentedProps<T>) => {
  const ref = useRef<HTMLDivElement>(null);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  useLens(ref, {
    count: options.length,
    index,
    onSelect: (i) => onChange(options[i].value),
    press: 1.1,
  });

  return (
    <div className="seg" ref={ref} role="tablist">
      {options.map((option, i) => (
        <button
          aria-selected={i === index}
          className={i === index ? 'on' : undefined}
          data-item
          key={option.value}
          role="tab"
          tabIndex={i === index ? 0 : -1}
          type="button"
        >
          {option.label}
        </button>
      ))}
      <div className="lens" />
    </div>
  );
};
