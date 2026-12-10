import { type ReactNode, useRef } from 'react';

import { useLens } from '../lib/useLens';

export interface TabItem {
  icon: ReactNode;
  id: string;
  label: string;
}

interface TabBarProps {
  items: TabItem[];
  onChange: (id: string) => void;
  value: string;
}

export const TabBar = ({ items, onChange, value }: TabBarProps) => {
  const ref = useRef<HTMLElement>(null);
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );

  useLens(ref, {
    count: items.length,
    index,
    onSelect: (i) => onChange(items[i].id),
    press: 1.22,
  });

  return (
    <nav aria-label="Разделы" className="glass tabbar" ref={ref} role="tablist">
      {items.map((item, i) => (
        <button
          aria-selected={i === index}
          className={i === index ? 'on' : undefined}
          data-item
          key={item.id}
          role="tab"
          tabIndex={i === index ? 0 : -1}
          type="button"
        >
          {item.icon}
          {item.label}
        </button>
      ))}
      <div className="lens" />
    </nav>
  );
};
