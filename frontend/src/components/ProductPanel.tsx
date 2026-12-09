import { type CSSProperties, useId, useMemo } from 'react';

import type { Project, Task } from '../lib/types';

type DoorState = 'done' | 'idle' | 'work';

const STATE_LABEL: Record<DoorState, string> = {
  done: 'готова',
  idle: 'не начата',
  work: 'в работе',
};
const STATE_COLOR: Record<DoorState, string> = {
  done: 'var(--green)',
  idle: 'var(--ter)',
  work: 'var(--acc)',
};

const BODY = { bottom: 188, left: 30, right: 270, top: 16 };
const SIDE = 6;
const OVERLAP = 8;

const doorState = (tasks: Task[]): DoorState => {
  if (tasks.length > 0 && tasks.every((task) => task.status === 'done'))
    return 'done';
  if (tasks.some((task) => task.progress > 0 || task.status !== 'todo'))
    return 'work';
  return 'idle';
};

const parseProduct = (project: Project | undefined) => {
  const size = /(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)/.exec(
    project?.product ?? '',
  );
  const doors = /(\d+)\s*дв/.exec(project?.product ?? '');
  return {
    depth: size?.[3] ?? '600',
    doors: Math.min(Math.max(Number(doors?.[1] ?? 3), 2), 4),
    height: size?.[2] ?? '2200',
    width: size?.[1] ?? '2400',
  };
};

export const ProductPanel = ({
  order,
  project,
  tasks,
}: {
  order: number;
  project?: Project;
  tasks: Task[];
}) => {
  const uid = useId().replace(/:/g, '');
  const product = useMemo(() => parseProduct(project), [project]);
  const states = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => a.id - b.id);
    const size = Math.ceil(sorted.length / product.doors) || 1;
    return Array.from({ length: product.doors }, (_, i) =>
      doorState(sorted.slice(i * size, (i + 1) * size)),
    );
  }, [tasks, product.doors]);

  const inner = BODY.right - BODY.left - SIDE * 2;
  const doorW = (inner + OVERLAP * (product.doors - 1)) / product.doors;
  const doorTop = BODY.top + 9;
  const doorH = BODY.bottom - BODY.top - 20;
  const order2 = [...states.keys()].sort((a, b) => (a % 2) - (b % 2));

  return (
    <section
      className="glass panel prod"
      style={{ '--i': order } as CSSProperties}
    >
      <h2>
        Шкаф-купе
        <span className="chip">
          {product.width}×{product.height}×{product.depth}
        </span>
      </h2>
      <svg
        className="wardrobe"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        stroke="currentColor"
        strokeWidth="1.2"
        viewBox="0 0 310 232"
      >
        <defs>
          {(Object.keys(STATE_COLOR) as DoorState[]).map((state) => (
            <linearGradient
              id={`${uid}-${state}`}
              key={state}
              x1="0"
              x2="1"
              y1="0"
              y2="1"
            >
              <stop
                offset="0"
                stopColor={STATE_COLOR[state]}
                stopOpacity={state === 'idle' ? 0.16 : 0.5}
              />
              <stop
                offset="1"
                stopColor={STATE_COLOR[state]}
                stopOpacity={state === 'idle' ? 0.05 : 0.16}
              />
            </linearGradient>
          ))}
          <linearGradient id={`${uid}-shine`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse
          cx="150"
          cy="196"
          fill="currentColor"
          fillOpacity=".08"
          rx="128"
          ry="5"
          stroke="none"
        />

        <rect
          height={BODY.bottom - BODY.top}
          rx="4"
          strokeOpacity=".7"
          width={BODY.right - BODY.left}
          x={BODY.left}
          y={BODY.top}
        />
        <rect
          fill="currentColor"
          fillOpacity=".05"
          height={BODY.bottom - BODY.top - 8}
          stroke="none"
          width={inner}
          x={BODY.left + SIDE}
          y={BODY.top + 4}
        />
        <path
          d={`M${BODY.left + SIDE} ${BODY.top + 8}h${inner}M${BODY.left + SIDE} ${BODY.bottom - 8}h${inner}`}
          strokeOpacity=".55"
          strokeWidth="2"
        />
        <rect
          fill="currentColor"
          fillOpacity=".18"
          height="6"
          rx="1.5"
          stroke="none"
          width={BODY.right - BODY.left - 8}
          x={BODY.left + 4}
          y={BODY.bottom}
        />

        {order2.map((i) => {
          const state = states[i];
          const x = BODY.left + SIDE + i * (doorW - OVERLAP);
          const front = i % 2 === 1;
          const handleX = i === states.length - 1 ? x + 7 : x + doorW - 9;
          return (
            <g key={i} transform={front ? 'translate(0 3)' : undefined}>
              <rect
                fill={`url(#${uid}-${state})`}
                height={doorH}
                rx="2.5"
                stroke={STATE_COLOR[state]}
                strokeDasharray={state === 'idle' ? '4 3' : undefined}
                strokeOpacity={state === 'idle' ? 0.55 : 0.95}
                width={doorW}
                x={x}
                y={doorTop}
              />
              <rect
                fill={`url(#${uid}-shine)`}
                height={doorH - 8}
                stroke="none"
                transform={`skewX(-8) translate(${x * 0.14} 0)`}
                width={doorW * 0.34}
                x={x + doorW * 0.18}
                y={doorTop + 4}
              />
              <path
                d={`M${x + 3} ${doorTop + 3}v${doorH - 6}M${x + doorW - 3} ${doorTop + 3}v${doorH - 6}`}
                stroke="currentColor"
                strokeOpacity=".4"
                strokeWidth="2"
              />
              <rect
                fill="currentColor"
                fillOpacity=".6"
                height="36"
                rx="1.5"
                stroke="none"
                width="2.6"
                x={handleX}
                y={doorTop + doorH / 2 - 18}
              />
              {front && (
                <path
                  d={`M${x} ${doorTop + doorH + 2}h${doorW}`}
                  stroke="#000"
                  strokeOpacity=".25"
                  strokeWidth="3"
                />
              )}
            </g>
          );
        })}

        <g stroke="var(--orange)">
          <path
            d={`M${BODY.left} 214h${BODY.right - BODY.left}M${BODY.left} 208v12M${BODY.right} 208v12`}
          />
          <path
            d={`M292 ${BODY.top}v${BODY.bottom - BODY.top}M286 ${BODY.top}h12M286 ${BODY.bottom}h12`}
          />
        </g>
        <text
          fill="var(--orange)"
          fontFamily="ui-monospace,monospace"
          fontSize="10"
          stroke="none"
          textAnchor="middle"
          x="150"
          y="228"
        >
          {product.width}
        </text>
        <text
          fill="var(--orange)"
          fontFamily="ui-monospace,monospace"
          fontSize="10"
          stroke="none"
          textAnchor="middle"
          transform="rotate(90 304 102)"
          x="304"
          y="102"
        >
          {product.height}
        </text>
      </svg>
      <div className="door-legend">
        {states.map((state, i) => (
          <span key={i} style={{ '--c': STATE_COLOR[state] } as CSSProperties}>
            <i />
            Дверь {i + 1}: {STATE_LABEL[state]}
          </span>
        ))}
      </div>
    </section>
  );
};
