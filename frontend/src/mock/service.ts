import type { Task, TaskStatus } from '../../../backend/src/common/types';

import { isIsoDate, todayIso } from '../../../backend/src/common/dates';
import { TASK_STATUSES } from '../../../backend/src/common/types';
import { evaluateTasks } from '../../../backend/src/risk/engine';
import {
  RISK_LABEL_RU,
  RISK_RANK,
  type RiskLevel,
  RULE_CONDITIONS,
  RULES,
} from '../../../backend/src/risk/rules';
import { buildWorkload } from '../../../backend/src/workload/workload';
import { type Decision, type EventLevel, getState, persist } from './store';

export interface UpdateTaskDto {
  assigneeId?: null | number;
  dueDate?: string;
  progress?: number;
  status?: TaskStatus;
}

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const STATUS_RU: Record<TaskStatus, string> = {
  done: 'Готово',
  in_progress: 'В работе',
  review: 'На проверке',
  todo: 'Не начато',
};

const shortDate = (date: string): string =>
  `${date.slice(8, 10)}.${date.slice(5, 7)}`;

const nextId = (items: { id: number }[]): number =>
  Math.max(0, ...items.map((item) => item.id)) + 1;

const checkDate = (value: string | undefined): void => {
  if (value !== undefined && !isIsoDate(value)) {
    throw new HttpError(400, 'Дата должна быть в формате ГГГГ-ММ-ДД');
  }
};

export const employees = () => getState().employees;

export const projects = () => getState().projects;

export const tasks = (projectId?: number): Task[] =>
  getState()
    .tasks.filter(
      (task) => projectId === undefined || task.projectId === projectId,
    )
    .sort((a, b) => a.id - b.id);

export const task = (id: number): Task => {
  const found = getState().tasks.find((item) => item.id === id);
  if (!found) throw new HttpError(404, `Задача ${id} не найдена`);
  return found;
};

export const decisions = (taskId: number): Decision[] => {
  task(taskId);
  return getState()
    .decisions.filter((item) => item.taskId === taskId)
    .sort((a, b) => a.id - b.id);
};

export const taskLog = (taskId: number) => {
  task(taskId);
  return getState()
    .log.filter((item) => item.taskId === taskId)
    .sort((a, b) => b.id - a.id)
    .map(({ action, at, details, id, level }) => ({
      action,
      at,
      details,
      id,
      level,
    }));
};

const logEvent = (
  taskId: number,
  action: string,
  message: string,
  level: EventLevel = 'INFO',
): void => {
  const state = getState();
  state.log.push({
    action,
    at: new Date().toISOString(),
    details: message,
    id: nextId(state.log),
    level,
    taskId,
  });
};

export const addDecision = (
  taskId: number,
  text: unknown,
  authorId: unknown,
): Decision => {
  task(taskId);
  if (typeof text !== 'string' || text.trim() === '') {
    throw new HttpError(400, 'Текст решения обязателен');
  }
  const state = getState();
  const decision: Decision = {
    authorId: typeof authorId === 'number' ? authorId : null,
    id: nextId(state.decisions),
    madeAt: todayIso(),
    taskId,
    text: text.trim(),
  };
  state.decisions.push(decision);
  logEvent(taskId, 'decision', `Решение: ${decision.text.slice(0, 140)}`);
  persist();
  return decision;
};

const employeeName = (id: null | number): string => {
  if (id === null) return 'не назначен';
  return getState().employees.find((item) => item.id === id)?.name ?? `#${id}`;
};

const logChanges = (prev: Task, next: Task): void => {
  const id = prev.id;
  if (prev.status !== next.status) {
    logEvent(
      id,
      'status',
      `Статус: ${STATUS_RU[prev.status]} → ${STATUS_RU[next.status]}`,
    );
  }
  if (next.returnCount > prev.returnCount) {
    logEvent(
      id,
      'returned',
      `Возврат на доработку (${next.returnCount})`,
      'WARN',
    );
  }
  if (prev.progress !== next.progress) {
    logEvent(id, 'progress', `Прогресс: ${prev.progress}% → ${next.progress}%`);
  }
  if (prev.dueDate !== next.dueDate) {
    logEvent(
      id,
      'reschedule',
      `Срок: ${shortDate(prev.dueDate)} → ${shortDate(next.dueDate)}`,
      'WARN',
    );
  }
  if (prev.assigneeId !== next.assigneeId) {
    logEvent(
      id,
      'assign',
      `Исполнитель: ${employeeName(prev.assigneeId)} → ${employeeName(next.assigneeId)}`,
    );
  }
};

const riskLevels = (): Map<number, RiskLevel> =>
  new Map(
    evaluateTasks(tasks(), employees(), todayIso()).map((risk) => [
      risk.taskId,
      risk.level,
    ]),
  );

export const updateTask = (id: number, dto: UpdateTaskDto): Task => {
  const current = task(id);
  const prev = { ...current };
  const before = riskLevels();
  const patch: Partial<Task> = {};

  if (dto.status !== undefined) {
    if (!TASK_STATUSES.includes(dto.status))
      throw new HttpError(400, 'Недопустимый статус');
    patch.status = dto.status;
    if (dto.status === 'done') patch.progress = 100;
    if (dto.status === 'review' && current.status === 'in_progress') {
      patch.progress = Math.max(current.progress, 90);
    }
    if (dto.status === 'in_progress' && current.status === 'review') {
      patch.returnCount = current.returnCount + 1;
    }
  }

  if (dto.progress !== undefined) {
    if (
      !Number.isInteger(dto.progress) ||
      dto.progress < 0 ||
      dto.progress > 100
    ) {
      throw new HttpError(400, 'Прогресс должен быть целым от 0 до 100');
    }
    patch.progress = dto.progress;
  }

  if (dto.dueDate !== undefined) {
    if (!isIsoDate(dto.dueDate))
      throw new HttpError(400, 'Срок должен быть в формате ГГГГ-ММ-ДД');
    if (dto.dueDate !== current.dueDate) {
      patch.dueDate = dto.dueDate;
      patch.rescheduleCount = current.rescheduleCount + 1;
    }
  }

  if (dto.assigneeId !== undefined) {
    if (dto.assigneeId !== null) {
      const worker = employees().find((item) => item.id === dto.assigneeId);
      if (!worker?.qualifications.includes(current.qualificationCode)) {
        throw new HttpError(
          422,
          `У исполнителя нет квалификации ${current.qualificationCode}`,
        );
      }
    }
    patch.assigneeId = dto.assigneeId;
  }

  if (Object.keys(patch).length > 0)
    Object.assign(current, patch, { updatedAt: todayIso() });
  logChanges(prev, current);

  for (const [taskId, level] of riskLevels()) {
    const was = before.get(taskId);
    if (was === undefined || was === level) continue;
    logEvent(
      taskId,
      'risk',
      `Риск: ${RISK_LABEL_RU[was]} → ${RISK_LABEL_RU[level]}`,
      level === 'critical'
        ? 'CRIT'
        : RISK_RANK[level] > RISK_RANK[was]
          ? 'WARN'
          : 'INFO',
    );
  }
  persist();
  return current;
};

export const events = (projectId?: number, limit?: string) => {
  const state = getState();
  const size = Math.min(Math.max(Number(limit ?? 60) || 60, 1), 300);
  return state.log
    .flatMap((item) => {
      const owner = state.tasks.find(
        (candidate) => candidate.id === item.taskId,
      );
      if (!owner || (projectId !== undefined && owner.projectId !== projectId))
        return [];
      return [
        {
          action: item.action,
          at: item.at,
          id: item.id,
          level: item.level,
          message: item.details,
          projectId: owner.projectId,
          taskId: item.taskId,
          taskName: owner.name,
        },
      ];
    })
    .sort((a, b) => (a.at === b.at ? b.id - a.id : a.at < b.at ? 1 : -1))
    .slice(0, size);
};

export const risks = (projectId?: number, today?: string) => {
  checkDate(today);
  const result = evaluateTasks(tasks(), employees(), today ?? todayIso());
  if (projectId === undefined) return result;
  const scope = new Set(tasks(projectId).map((item) => item.id));
  return result.filter((risk) => scope.has(risk.taskId));
};

export const rules = () =>
  RULES.map(({ advice, id, level, name }) => ({
    advice,
    condition: RULE_CONDITIONS[id],
    id,
    level,
    name,
  }));

export const workload = (weeks?: string, today?: string) => {
  checkDate(today);
  const count = Math.min(Math.max(Number(weeks ?? 6) || 6, 1), 12);
  return buildWorkload(tasks(), employees(), today ?? todayIso(), count);
};
