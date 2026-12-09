import { useComputedColorScheme } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  Gantt,
  type IColumnConfig,
  type IScaleConfig,
  type ITask,
  Willow,
  WillowDark,
} from '@svar-ui/react-gantt';
import '@svar-ui/react-gantt/all.css';
import dayjs from 'dayjs';
import { type CSSProperties, useMemo } from 'react';

import type { RiskLevel } from '../lib/types';

import { RISK_VAR } from '../lib/format';
import { useSession } from '../lib/session';
import { useProjectData } from '../lib/useProjectData';
import { useRemScale } from '../lib/useRemScale';

const HISTORY_DAYS = 10;

const scales: IScaleConfig[] = [
  {
    format: (date: Date) => dayjs(date).format('MMMM YYYY'),
    step: 1,
    unit: 'month',
  },
  { format: (date: Date) => dayjs(date).format('D'), step: 1, unit: 'day' },
];

const highlightDay = (date: Date, unit: string): string => {
  if (unit !== 'day') return '';
  if (dayjs(date).isSame(dayjs(), 'day')) return 'today-col';
  return [0, 6].includes(date.getDay()) ? 'weekend-col' : '';
};

const TaskBar = ({ data }: { data: ITask }) => (
  <div
    className="gbar"
    style={
      {
        '--c': RISK_VAR[(data.risk ?? 'none') as RiskLevel],
        opacity: data.status === 'done' ? 0.55 : 1,
      } as CSSProperties
    }
  >
    <i style={{ width: `${data.percent}%` }} />
    <span>{data.label}</span>
  </div>
);

export const GanttView = () => {
  const { openTask } = useSession();
  const { employeeById, riskOf, tasks } = useProjectData();
  const scheme = useComputedColorScheme('dark');
  const Theme = scheme === 'dark' ? WillowDark : Willow;
  const scale = useRemScale();
  const compact = useMediaQuery('(max-width: 1000px)') ?? false;
  const columns = useMemo<IColumnConfig[]>(
    () => [
      {
        ...(compact ? {} : { flexgrow: 1 }),
        header: 'Процедура',
        id: 'text',
        width: compact ? 118 : 210,
      },
    ],
    [compact],
  );

  const { end, items, links, start } = useMemo(() => {
    const assigneeOf = (task: { assigneeId: null | number }) =>
      task.assigneeId
        ? (employeeById.get(task.assigneeId)?.name.split(' ')[0] ?? '')
        : 'без исполнителя';
    const now = dayjs().startOf('day');
    const first = Math.min(
      +now,
      ...tasks.map((task) => +dayjs(task.startDate)),
    );
    const floor = +dayjs().subtract(HISTORY_DAYS, 'day').startOf('day');
    const last = Math.max(
      +now.add(14, 'day'),
      ...tasks.map((task) => +dayjs(task.dueDate)),
    );
    return {
      end: dayjs(last).add(3, 'day').toDate(),
      items: tasks.map<ITask>((task) => ({
        assignee: assigneeOf(task),
        end: dayjs(task.dueDate).add(1, 'day').toDate(),
        id: task.id,
        label: compact
          ? `${task.name} · ${task.progress}%`
          : `${task.progress}% · ${assigneeOf(task)}`,
        percent: task.progress,
        risk: riskOf(task).level,
        start: dayjs(task.startDate).toDate(),
        status: task.status,
        text: task.name,
        type: 'task',
      })),
      links: tasks.flatMap((task) =>
        task.dependsOn.map((id) => ({
          id: `${id}-${task.id}`,
          source: id,
          target: task.id,
          type: 'e2s' as const,
        })),
      ),
      start: new Date(Math.max(first, floor)),
    };
  }, [compact, employeeById, riskOf, tasks]);

  const markers = useMemo(() => [{ start: new Date(), text: 'Сегодня' }], []);

  return (
    <section className="glass panel full" style={{ '--i': 0 } as CSSProperties}>
      <h2>
        Диаграмма Ганта <span>колонка «Сегодня» подсвечена акцентом</span>
      </h2>
      <div className="gantt-wrap">
        {items.length > 0 && (
          <Theme>
            <Gantt
              autoScale={false}
              cellHeight={Math.round(40 * scale)}
              cellWidth={Math.round(30 * scale)}
              columns={columns}
              displayMode={compact ? 'chart' : 'all'}
              end={end}
              highlightTime={highlightDay}
              init={(api) =>
                api.on('select-task', ({ id }) => openTask(Number(id)))
              }
              links={links}
              markers={markers}
              readonly
              scales={scales}
              start={start}
              tasks={items}
              taskTemplate={TaskBar}
            />
          </Theme>
        )}
      </div>
    </section>
  );
};
