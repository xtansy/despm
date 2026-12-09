import { type CSSProperties, useLayoutEffect, useMemo, useRef } from 'react';

import { useEvents } from '../lib/api';
import { formatTime } from '../lib/format';
import { useSession } from '../lib/session';
import { ExpandIcon } from './Icons';

const STICK_PX = 24;

export const EventsPanel = ({
  onExpand,
  order,
}: {
  onExpand: () => void;
  order: number;
}) => {
  const { openTask, projectId } = useSession();
  const { data = [] } = useEvents(projectId, 80);
  const lines = useMemo(() => [...data].reverse(), [data]);
  const screen = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useLayoutEffect(() => {
    const el = screen.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [lines]);

  return (
    <section
      className="glass panel events"
      style={{ '--i': order } as CSSProperties}
    >
      <h2>
        Журнал событий
        <span className="live-wrap">
          <span className="live">
            <i />
            СППР онлайн
          </span>
          <button
            aria-label="Открыть журнал"
            className="icon-btn"
            onClick={onExpand}
            type="button"
          >
            <ExpandIcon />
          </button>
        </span>
      </h2>
      <div
        className="screen"
        onScroll={(event) => {
          const el = event.currentTarget;
          stick.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < STICK_PX;
        }}
        ref={screen}
      >
        {lines.length === 0 && <span className="muted">Событий пока нет</span>}
        {lines.map((event) => (
          <button
            className="ln"
            key={event.id}
            onClick={() => openTask(event.taskId)}
            title="Открыть задачу"
            type="button"
          >
            <time>{formatTime(event.at)}</time>
            <span className={`lv ${event.level}`}>{event.level}</span>
            <span>
              «{event.taskName}» {event.message}
            </span>
          </button>
        ))}
        <div>
          <span className="prompt">despm@sppr</span>{' '}
          <span style={{ opacity: 0.5 }}>~</span> <span className="cur" />
        </div>
      </div>
    </section>
  );
};
