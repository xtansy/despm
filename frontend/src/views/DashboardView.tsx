import { useAutoAnimate } from '@formkit/auto-animate/react';
import { type CSSProperties, useMemo } from 'react';

import { EventsPanel } from '../components/EventsPanel';
import { ProductPanel } from '../components/ProductPanel';
import { useUpdateTask, useWorkload } from '../lib/api';
import { formatDate, loadColor, plural, RISK_RANK } from '../lib/format';
import { useSession } from '../lib/session';
import { useProjectData } from '../lib/useProjectData';

const stagger = (n: number) => ({ '--i': n }) as CSSProperties;

const Kpis = () => {
  const { riskOf, tasks } = useProjectData();
  const done = tasks.filter((task) => task.status === 'done').length;
  const count = (level: string) =>
    tasks.filter((task) => riskOf(task).level === level).length;
  const unassigned = tasks.filter(
    (task) => task.assigneeId === null && task.status !== 'done',
  ).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="kpis">
      <div className="glass w" style={stagger(0)}>
        <div>
          <small>Завершено</small>
          <b>
            {done}
            <span className="of"> из {tasks.length}</span>
          </b>
        </div>
        <div
          className="ring"
          style={
            { '--p': `${percent}%`, '--pt': `"${percent}%"` } as CSSProperties
          }
        />
      </div>
      <div
        className="glass w"
        style={{ ...stagger(1), '--c': 'var(--red)' } as CSSProperties}
      >
        <div>
          <small>Критических</small>
          <b style={{ color: 'var(--red)' }}>{count('critical')}</b>
        </div>
        <div className="ico">!</div>
      </div>
      <div
        className="glass w"
        style={{ ...stagger(2), '--c': 'var(--orange)' } as CSSProperties}
      >
        <div>
          <small>Высокий риск</small>
          <b style={{ color: 'var(--orange)' }}>{count('high')}</b>
        </div>
        <div className="ico">▲</div>
      </div>
      <div
        className="glass w"
        style={{ ...stagger(3), '--c': 'var(--yellow)' } as CSSProperties}
      >
        <div>
          <small>Без исполнителя</small>
          <b>{unassigned}</b>
        </div>
        <div className="ico" style={{ color: '#3a2e00' }}>
          ?
        </div>
      </div>
    </div>
  );
};

const RiskPanel = () => {
  const { employeeId, openTask, role } = useSession();
  const { employeeById, riskOf, tasks } = useProjectData();
  const update = useUpdateTask();
  const [listRef] = useAutoAnimate();

  const risky = useMemo(
    () =>
      tasks
        .filter((task) => role === 'manager' || task.assigneeId === employeeId)
        .map((task) => ({ risk: riskOf(task), task }))
        .filter(({ risk }) => risk.level !== 'none')
        .sort((a, b) => RISK_RANK[b.risk.level] - RISK_RANK[a.risk.level]),
    [tasks, riskOf, role, employeeId],
  );

  return (
    <section className="glass panel risks" style={stagger(7)}>
      <h2>
        {role === 'manager' ? 'Требуют решения' : 'Мои риски'}{' '}
        <span>
          {risky.length} {plural(risky.length, ['задача', 'задачи', 'задач'])}
        </span>
      </h2>
      <div className="scroll">
        <div className="grp" ref={listRef}>
          {risky.length === 0 && (
            <div className="empty">Рисков не обнаружено</div>
          )}
          {risky.map(({ risk, task }) => {
            const tone =
              risk.level === 'critical'
                ? 'k1'
                : risk.level === 'high'
                  ? 'k2'
                  : 'k3';
            const assignee =
              task.assigneeId === null
                ? undefined
                : employeeById.get(task.assigneeId);
            return (
              <div className={`it ${tone}`} key={task.id}>
                <div className="dot" />
                <div>
                  <h3>{task.name}</h3>
                  <div className="m">
                    {assignee?.name ?? 'Не назначен'} · срок{' '}
                    {formatDate(task.dueDate)} · {task.estimateHours} ч
                  </div>
                  <div className="why">
                    {risk.findings
                      .filter((finding) => !finding.advice)
                      .map((finding) => (
                        <div key={finding.ruleId}>
                          <span>{finding.ruleId}</span>
                          {finding.message}
                        </div>
                      ))}
                  </div>
                  {risk.recommendation && role === 'manager' && (
                    <div className="rec">
                      {assignee ? 'Переназначить на' : 'Назначить'}{' '}
                      {risk.recommendation.name} (загрузка{' '}
                      {risk.recommendation.load}%)
                    </div>
                  )}
                </div>
                <div className="a">
                  {risk.recommendation && role === 'manager' && (
                    <button
                      className="pill acc"
                      disabled={update.isPending}
                      onClick={() =>
                        update.mutate({
                          assigneeId: risk.recommendation?.employeeId,
                          id: task.id,
                        })
                      }
                      type="button"
                    >
                      Применить
                    </button>
                  )}
                  <button
                    className="pill"
                    onClick={() => openTask(task.id)}
                    type="button"
                  >
                    Открыть
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const LoadPanel = ({ order }: { order: number }) => {
  const { data } = useWorkload();
  const rows = useMemo(
    () => [...(data?.employees ?? [])].sort((a, b) => b.load - a.load),
    [data],
  );

  return (
    <section className="glass panel loadp" style={stagger(order)}>
      <h2>
        Загрузка <span>2 недели</span>
      </h2>
      <div className="scroll">
        <div className="grp">
          {rows.map((row) => (
            <div
              className="ld"
              key={row.employeeId}
              style={{ '--c': loadColor(row.load) } as CSSProperties}
            >
              <span>{row.name}</span>
              <span>{row.load}%</span>
              <div className="tr">
                <i style={{ width: `${Math.min(row.load, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const DashboardView = ({
  onExpandEvents,
}: {
  onExpandEvents: () => void;
}) => {
  const { project } = useSession();
  const { tasks } = useProjectData();

  return (
    <div className="dash">
      <Kpis />
      <div className="col">
        <ProductPanel order={4} project={project} tasks={tasks} />
        <LoadPanel order={5} />
      </div>
      <div className="col">
        <EventsPanel onExpand={onExpandEvents} order={6} />
        <RiskPanel />
      </div>
    </div>
  );
};
