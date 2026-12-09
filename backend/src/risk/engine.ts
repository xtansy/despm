import type { Employee, Task } from '../common/types.js';

import { diffDays } from '../common/dates.js';
import { employeeLoad, isOpen, slackRatio } from './metrics.js';
import {
  type Candidate,
  FREE_LOAD_LIMIT,
  RISK_RANK,
  type RiskLevel,
  RULES,
  type RuleContext,
} from './rules.js';

export interface Finding {
  advice: boolean;
  level: RiskLevel;
  message: string;
  name: string;
  ruleId: string;
}

export interface TaskRisk {
  findings: Finding[];
  level: RiskLevel;
  recommendation: null | { employeeId: number; load: number; name: string };
  taskId: number;
}

const maxLevel = (levels: RiskLevel[]): RiskLevel =>
  levels.reduce<RiskLevel>(
    (max, level) => (RISK_RANK[level] > RISK_RANK[max] ? level : max),
    'none',
  );

export const evaluateTasks = (
  tasks: Task[],
  employees: Employee[],
  today: string,
): TaskRisk[] => {
  const loads = new Map(
    employees.map((employee) => [
      employee.id,
      employeeLoad(employee, tasks, today),
    ]),
  );
  const byId = new Map(tasks.map((task) => [task.id, task]));

  return tasks.map((task) => {
    if (!isOpen(task)) {
      return {
        findings: [],
        level: 'none',
        recommendation: null,
        taskId: task.id,
      };
    }
    const assignee =
      employees.find((employee) => employee.id === task.assigneeId) ?? null;
    const candidates: Candidate[] = employees
      .filter(
        (employee) =>
          employee.id !== task.assigneeId &&
          employee.qualifications.includes(task.qualificationCode) &&
          (loads.get(employee.id) ?? 0) < FREE_LOAD_LIMIT,
      )
      .map((employee) => ({ employee, load: loads.get(employee.id) ?? 0 }))
      .sort((a, b) => a.load - b.load);

    const context: RuleContext = {
      assignee,
      baseLevel: 'none',
      candidates,
      daysSinceUpdate: diffDays(task.updatedAt, today),
      fired: [],
      load: assignee ? (loads.get(assignee.id) ?? 0) : null,
      predecessors: task.dependsOn
        .map((id) => byId.get(id))
        .filter((item): item is Task => item !== undefined),
      slackRatio: assignee ? slackRatio(task, assignee, today) : null,
      task,
      today,
    };

    const toFinding = (rule: (typeof RULES)[number]): Finding => ({
      advice: rule.advice,
      level: rule.level,
      message: rule.message(context),
      name: rule.name,
      ruleId: rule.id,
    });

    const risks = RULES.filter((rule) => !rule.advice && rule.applies(context));
    context.baseLevel = maxLevel(risks.map((rule) => rule.level));
    context.fired = risks.map((rule) => rule.id);
    const advice = RULES.filter((rule) => rule.advice && rule.applies(context));

    const best = candidates[0];
    return {
      findings: [...risks, ...advice].map(toFinding),
      level: context.baseLevel,
      recommendation:
        advice.length > 0 && best
          ? {
              employeeId: best.employee.id,
              load: best.load,
              name: best.employee.name,
            }
          : null,
      taskId: task.id,
    };
  });
};
