import { Modal } from '@mantine/core';
import { useMemo, useState } from 'react';

import { useEvents } from '../lib/api';
import { formatStamp, plural } from '../lib/format';
import { useSession } from '../lib/session';
import { Segmented } from './Segmented';

type Filter = 'ALL' | 'CRIT' | 'INFO' | 'WARN';

const OPTIONS: { label: string; value: Filter }[] = [
  { label: 'Все', value: 'ALL' },
  { label: 'INFO', value: 'INFO' },
  { label: 'WARN', value: 'WARN' },
  { label: 'CRIT', value: 'CRIT' },
];

export const EventsSheet = ({
  onClose,
  opened,
}: {
  onClose: () => void;
  opened: boolean;
}) => {
  const { openTask, projectId } = useSession();
  const { data = [] } = useEvents(projectId, 200, opened);
  const [filter, setFilter] = useState<Filter>('ALL');
  const rows = useMemo(
    () => data.filter((event) => filter === 'ALL' || event.level === filter),
    [data, filter],
  );

  return (
    <Modal
      centered
      classNames={{
        content: 'glass-sheet',
        header: 'glass-sheet-header',
        overlay: 'glass-overlay',
        title: 'sheet-title',
      }}
      onClose={onClose}
      opened={opened}
      size="xl"
      title="Журнал событий"
      transitionProps={{ duration: 260, transition: 'pop' }}
    >
      <div className="sheet-bar">
        <Segmented<Filter>
          onChange={setFilter}
          options={OPTIONS}
          value={filter}
        />
        <span className="muted">
          {rows.length} {plural(rows.length, ['событие', 'события', 'событий'])}
        </span>
      </div>
      <div className="sheet-list">
        {rows.map((event) => (
          <button
            className="erow"
            key={event.id}
            onClick={() => {
              onClose();
              openTask(event.taskId);
            }}
            type="button"
          >
            <time>{formatStamp(event.at)}</time>
            <span className={`lv ${event.level}`}>{event.level}</span>
            <span className="etask">{event.taskName}</span>
            <span className="emsg">{event.message}</span>
          </button>
        ))}
        {rows.length === 0 && (
          <p className="muted">Нет событий с таким уровнем</p>
        )}
      </div>
    </Modal>
  );
};
