import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import type { Task, TaskStatus } from '../common/types.js';

import { isIsoDate, todayIso } from '../common/dates.js';
import { TASK_STATUSES } from '../common/types.js';
import { DatabaseService } from '../database/database.service.js';

export interface UpdateTaskDto {
  assigneeId?: null | number;
  dueDate?: string;
  progress?: number;
  status?: TaskStatus;
}

export interface Decision {
  authorId: null | number;
  id: number;
  madeAt: string;
  taskId: number;
  text: string;
}

type TaskRow = Omit<Task, 'dependsOn'>;

const STATUS_RU: Record<TaskStatus, string> = {
  done: 'Готово',
  in_progress: 'В работе',
  review: 'На проверке',
  todo: 'Не начато',
};

const shortDate = (date: string): string =>
  `${date.slice(8, 10)}.${date.slice(5, 7)}`;

const TASK_SELECT = `
  SELECT t.id, t.project_id AS projectId, t.template_id AS templateId, t.name,
         t.qualification_id AS qualificationId, q.code AS qualificationCode,
         t.assignee_id AS assigneeId, t.status,
         t.estimate_hours AS estimateHours, t.progress,
         t.start_date AS startDate, t.due_date AS dueDate,
         t.updated_at AS updatedAt, t.return_count AS returnCount,
         t.reschedule_count AS rescheduleCount
  FROM tasks t
  JOIN qualifications q ON q.id = t.qualification_id`;

@Injectable()
export class TasksService {
  constructor(private readonly database: DatabaseService) {}

  addDecision(taskId: number, text: unknown, authorId: unknown): Decision {
    this.findOne(taskId);
    if (typeof text !== 'string' || text.trim() === '') {
      throw new BadRequestException('Текст решения обязателен');
    }
    const author = typeof authorId === 'number' ? authorId : null;
    const madeAt = todayIso();
    const result = this.database.db
      .prepare(
        'INSERT INTO decisions (task_id, text, author_id, made_at) VALUES (?, ?, ?, ?)',
      )
      .run(taskId, text.trim(), author, madeAt);
    this.logEvent(taskId, 'decision', 'Решение: ' + text.trim().slice(0, 140));
    return {
      authorId: author,
      id: Number(result.lastInsertRowid),
      madeAt,
      taskId,
      text: text.trim(),
    };
  }

  findAll(projectId?: number): Task[] {
    const rows = (
      projectId === undefined
        ? this.database.db.prepare(`${TASK_SELECT} ORDER BY t.id`).all()
        : this.database.db
            .prepare(`${TASK_SELECT} WHERE t.project_id = ? ORDER BY t.id`)
            .all(projectId)
    ) as TaskRow[];
    const dependencies = this.database.db
      .prepare(
        'SELECT task_id AS taskId, depends_on_id AS dependsOnId FROM task_dependencies',
      )
      .all() as { dependsOnId: number; taskId: number }[];
    return rows.map((row) => ({
      ...row,
      dependsOn: dependencies
        .filter((dependency) => dependency.taskId === row.id)
        .map((dependency) => dependency.dependsOnId),
    }));
  }

  findDecisions(taskId: number): Decision[] {
    this.findOne(taskId);
    return this.database.db
      .prepare(
        `SELECT id, task_id AS taskId, text, author_id AS authorId, made_at AS madeAt
         FROM decisions WHERE task_id = ? ORDER BY id`,
      )
      .all(taskId) as Decision[];
  }

  findLog(taskId: number) {
    this.findOne(taskId);
    return this.database.db
      .prepare(
        'SELECT id, action, details, level, at FROM audit_log WHERE task_id = ? ORDER BY id DESC',
      )
      .all(taskId);
  }

  findOne(id: number): Task {
    const task = this.findAll().find((item) => item.id === id);
    if (!task) throw new NotFoundException(`Задача ${id} не найдена`);
    return task;
  }

  update(id: number, dto: UpdateTaskDto): Task {
    const task = this.findOne(id);
    const changes: Record<string, number | string | null> = {};

    if (dto.status !== undefined) {
      if (!TASK_STATUSES.includes(dto.status)) {
        throw new BadRequestException('Недопустимый статус');
      }
      changes.status = dto.status;
      if (dto.status === 'done') changes.progress = 100;
      if (dto.status === 'review' && task.status === 'in_progress') {
        changes.progress = Math.max(task.progress, 90);
      }
      if (dto.status === 'in_progress' && task.status === 'review') {
        changes.return_count = task.returnCount + 1;
      }
    }

    if (dto.progress !== undefined) {
      if (
        !Number.isInteger(dto.progress) ||
        dto.progress < 0 ||
        dto.progress > 100
      ) {
        throw new BadRequestException('Прогресс должен быть целым от 0 до 100');
      }
      changes.progress = dto.progress;
    }

    if (dto.dueDate !== undefined) {
      if (!isIsoDate(dto.dueDate)) {
        throw new BadRequestException('Срок должен быть в формате ГГГГ-ММ-ДД');
      }
      if (dto.dueDate !== task.dueDate) {
        changes.due_date = dto.dueDate;
        changes.reschedule_count = task.rescheduleCount + 1;
      }
    }

    if (dto.assigneeId !== undefined) {
      this.checkAssignee(task, dto.assigneeId);
      changes.assignee_id = dto.assigneeId;
    }

    const columns = Object.keys(changes);
    if (columns.length > 0) {
      const today = todayIso();
      this.database.db
        .prepare(
          `UPDATE tasks SET ${columns.map((column) => `${column} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
        )
        .run(...Object.values(changes), today, id);
    }
    const next = this.findOne(id);
    this.logChanges(task, next);
    return next;
  }

  private checkAssignee(task: Task, assigneeId: null | number): void {
    if (assigneeId === null) return;
    const qualified = this.database.db
      .prepare(
        `SELECT 1 FROM employee_qualifications
         WHERE employee_id = ? AND qualification_id = ?`,
      )
      .get(assigneeId, task.qualificationId);
    if (!qualified) {
      throw new UnprocessableEntityException(
        `У исполнителя нет квалификации ${task.qualificationCode}`,
      );
    }
  }

  logEvent(
    taskId: number,
    action: string,
    message: string,
    level: 'CRIT' | 'INFO' | 'WARN' = 'INFO',
  ): void {
    this.database.db
      .prepare(
        'INSERT INTO audit_log (task_id, action, details, level, at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(taskId, action, message, level, new Date().toISOString());
  }

  private employeeName(id: null | number): string {
    if (id === null) return 'не назначен';
    const row = this.database.db
      .prepare('SELECT name FROM employees WHERE id = ?')
      .get(id) as undefined | { name: string };
    return row?.name ?? `#${id}`;
  }

  private logChanges(prev: Task, next: Task): void {
    const id = prev.id;
    if (prev.status !== next.status) {
      this.logEvent(
        id,
        'status',
        `Статус: ${STATUS_RU[prev.status]} → ${STATUS_RU[next.status]}`,
      );
    }
    if (next.returnCount > prev.returnCount) {
      this.logEvent(
        id,
        'returned',
        `Возврат на доработку (${next.returnCount})`,
        'WARN',
      );
    }
    if (prev.progress !== next.progress) {
      this.logEvent(
        id,
        'progress',
        `Прогресс: ${prev.progress}% → ${next.progress}%`,
      );
    }
    if (prev.dueDate !== next.dueDate) {
      this.logEvent(
        id,
        'reschedule',
        `Срок: ${shortDate(prev.dueDate)} → ${shortDate(next.dueDate)}`,
        'WARN',
      );
    }
    if (prev.assigneeId !== next.assigneeId) {
      this.logEvent(
        id,
        'assign',
        `Исполнитель: ${this.employeeName(prev.assigneeId)} → ${this.employeeName(next.assigneeId)}`,
      );
    }
  }
}
