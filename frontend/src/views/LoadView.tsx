import dayjs from 'dayjs';
import { type CSSProperties, useMemo } from 'react';

import { useWorkload } from '../lib/api';
import { loadColor } from '../lib/format';

const cellClass = (percent: number) =>
  percent > 100 ? 'l3' : percent > 55 ? 'l2' : percent > 0 ? 'l1' : '';

export const LoadView = () => {
  const { data } = useWorkload();
  const rows = useMemo(
    () => [...(data?.employees ?? [])].sort((a, b) => b.load - a.load),
    [data],
  );

  return (
    <div className="cols2">
      <section className="glass panel" style={{ '--i': 0 } as CSSProperties}>
        <h2>
          Загрузка по неделям <span>% от ёмкости</span>
        </h2>
        <div className="scroll">
          <table className="t">
            <thead>
              <tr>
                <th />
                {data?.weeks.map((week) => (
                  <th key={week}>{dayjs(week).format('DD.MM')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.employees.map((employee) => (
                <tr key={employee.employeeId}>
                  <td>{employee.name}</td>
                  {employee.hours.map((hours, i) => {
                    const percent = Math.round(
                      (hours / employee.capacity) * 100,
                    );
                    return (
                      <td className={cellClass(percent)} key={data.weeks[i]}>
                        {percent}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="glass panel" style={{ '--i': 1 } as CSSProperties}>
        <h2>
          Ближайшие 2 недели <span>норма 100%</span>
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
    </div>
  );
};
