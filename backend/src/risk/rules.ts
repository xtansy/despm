import type { Employee, Task } from '../common/types.js';

import { diffDays } from '../common/dates.js';

export type RiskLevel = 'critical' | 'high' | 'low' | 'medium' | 'none';

export const RISK_LABEL_RU: Record<RiskLevel, string> = {
  critical: 'Критический',
  high: 'Высокий',
  low: 'Низкий',
  medium: 'Средний',
  none: 'Нет риска',
};

export const RISK_RANK: Record<RiskLevel, number> = {
  critical: 4,
  high: 3,
  low: 1,
  medium: 2,
  none: 0,
};

export interface Candidate {
  employee: Employee;
  load: number;
}

export interface RuleContext {
  assignee: Employee | null;
  baseLevel: RiskLevel;
  candidates: Candidate[];
  daysSinceUpdate: number;
  fired: string[];
  load: null | number;
  predecessors: Task[];
  slackRatio: null | number;
  task: Task;
  today: string;
}

export interface Rule {
  advice: boolean;
  applies: (ctx: RuleContext) => boolean;
  id: string;
  level: RiskLevel;
  message: (ctx: RuleContext) => string;
  name: string;
}

const isOverdue = (task: Task, today: string): boolean =>
  task.status !== 'done' && task.dueDate < today;

const REASSIGNABLE_RULES = ['R1', 'R2', 'R3', 'R6'];
const STAGNATION_DAYS = 3;
const FREE_LOAD_LIMIT = 60;

export const RULES: Rule[] = [
  {
    advice: false,
    applies: ({ task, today }) => isOverdue(task, today),
    id: 'R1',
    level: 'critical',
    message: ({ task, today }) =>
      `Срок истёк ${diffDays(task.dueDate, today)} дн. назад, работа не завершена`,
    name: 'Просрочка',
  },
  {
    advice: false,
    applies: ({ load }) => load !== null && load > 100,
    id: 'R2',
    level: 'high',
    message: ({ assignee, load }) =>
      `${assignee?.name} перегружен: ${load}% ёмкости на ближайшие 2 недели`,
    name: 'Перегрузка исполнителя',
  },
  {
    advice: false,
    applies: ({ load, slackRatio }) =>
      load !== null && load > 85 && slackRatio !== null && slackRatio < 0.2,
    id: 'R3',
    level: 'high',
    message: ({ load, slackRatio }) =>
      `Высокая загрузка (${load}%) и запас времени всего ${Math.round(Math.max(slackRatio ?? 0, 0) * 100)}%`,
    name: 'Высокая загрузка при малом запасе',
  },
  {
    advice: false,
    applies: ({ predecessors, today }) =>
      predecessors.some((task) => isOverdue(task, today)),
    id: 'R4',
    level: 'high',
    message: ({ predecessors, today }) =>
      `Предшественник просрочен: ${predecessors
        .filter((task) => isOverdue(task, today))
        .map((task) => task.name)
        .join(', ')}`,
    name: 'Каскадный риск',
  },
  {
    advice: false,
    applies: ({ assignee, task, today }) =>
      assignee === null &&
      task.status === 'todo' &&
      diffDays(today, task.startDate) <= 3,
    id: 'R5',
    level: 'medium',
    message: ({ task, today }) =>
      `Исполнитель не назначен, старт через ${Math.max(diffDays(today, task.startDate), 0)} дн.`,
    name: 'Нет исполнителя перед стартом',
  },
  {
    advice: false,
    applies: ({ assignee, task }) =>
      assignee !== null &&
      !assignee.qualifications.includes(task.qualificationCode),
    id: 'R6',
    level: 'high',
    message: ({ assignee, task }) =>
      `У ${assignee?.name} нет квалификации ${task.qualificationCode}`,
    name: 'Несоответствие квалификации',
  },
  {
    advice: false,
    applies: ({ task }) => task.returnCount >= 2,
    id: 'R7',
    level: 'high',
    message: ({ task }) =>
      `Работа возвращалась на доработку ${task.returnCount} раза, нужна эскалация руководителю`,
    name: 'Повторные возвраты',
  },
  {
    advice: true,
    applies: ({ assignee, baseLevel, candidates, fired }) =>
      candidates.length > 0 &&
      (assignee === null
        ? RISK_RANK[baseLevel] >= RISK_RANK.medium
        : fired.some((id) => REASSIGNABLE_RULES.includes(id))),
    id: 'R8',
    level: 'low',
    message: ({ assignee, candidates }) =>
      `${assignee ? 'Переназначить' : 'Назначить'}: ${candidates[0]?.employee.name} (загрузка ${candidates[0]?.load}%)`,
    name: 'Рекомендация по назначению',
  },
  {
    advice: false,
    applies: ({ daysSinceUpdate, task }) =>
      task.status === 'in_progress' && daysSinceUpdate > STAGNATION_DAYS,
    id: 'R9',
    level: 'medium',
    message: ({ daysSinceUpdate }) =>
      `Нет обновлений ${daysSinceUpdate} дн. при статусе «в работе»`,
    name: 'Застой',
  },
  {
    advice: false,
    applies: ({ task }) => task.rescheduleCount > 2,
    id: 'R10',
    level: 'medium',
    message: ({ task }) => `Срок переносился ${task.rescheduleCount} раза`,
    name: 'Частые переносы срока',
  },
];

export const RULE_CONDITIONS: Record<string, string> = {
  R1: 'срок задачи прошёл И статус ≠ «готово»',
  R10: 'срок задачи переносился более 2 раз',
  R2: 'загрузка исполнителя за 2 недели > 100 %',
  R3: 'загрузка исполнителя > 85 % И запас времени до срока < 20 %',
  R4: 'хотя бы один предшественник задачи просрочен',
  R5: 'исполнитель не назначен И до старта ≤ 3 дней',
  R6: 'у исполнителя нет квалификации, требуемой для процедуры',
  R7: 'задача возвращалась на доработку ≥ 2 раз',
  R8: 'есть риск по R1, R2, R3 или R6 (либо нет исполнителя) И есть коллега с нужной квалификацией и загрузкой < 60 %',
  R9: 'статус «в работе» И нет обновлений более 3 дней',
};

export { FREE_LOAD_LIMIT };
