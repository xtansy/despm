import type { CSSProperties } from 'react';

import { useRules } from '../lib/api';
import { RISK_LABEL, RISK_VAR } from '../lib/format';

export const RulesView = () => {
  const { data = [] } = useRules();

  return (
    <section className="glass panel full" style={{ '--i': 0 } as CSSProperties}>
      <h2>
        Правила СППР <span>{data.length} продукционных правил</span>
      </h2>
      <div className="scroll">
        <table className="r">
          <thead>
            <tr>
              <th>№</th>
              <th>Правило</th>
              <th>ЕСЛИ</th>
              <th>ТО</th>
            </tr>
          </thead>
          <tbody>
            {data.map((rule) => (
              <tr key={rule.id}>
                <td>{rule.id}</td>
                <td>{rule.name}</td>
                <td>{rule.condition}</td>
                <td>
                  <span
                    className="tag"
                    style={
                      {
                        '--c': rule.advice
                          ? 'var(--teal)'
                          : RISK_VAR[rule.level],
                      } as CSSProperties
                    }
                  >
                    {rule.advice ? 'Совет' : RISK_LABEL[rule.level]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
