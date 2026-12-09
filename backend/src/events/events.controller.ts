import { Controller, Get, Query } from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';

export interface EventRecord {
  action: string;
  at: string;
  id: number;
  level: 'CRIT' | 'INFO' | 'WARN';
  message: string;
  projectId: number;
  taskId: number;
  taskName: string;
}

@Controller('events')
export class EventsController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  findAll(
    @Query('projectId') projectId?: string,
    @Query('limit') limit?: string,
  ): EventRecord[] {
    const size = Math.min(Math.max(Number(limit ?? 60) || 60, 1), 300);
    const where = projectId === undefined ? '' : 'WHERE t.project_id = ?';
    const params = projectId === undefined ? [size] : [Number(projectId), size];
    return this.database.db
      .prepare(
        `SELECT a.id, a.task_id AS taskId, t.name AS taskName,
                t.project_id AS projectId, a.action, a.level,
                a.details AS message, a.at
         FROM audit_log a
         JOIN tasks t ON t.id = a.task_id
         ${where}
         ORDER BY a.at DESC, a.id DESC
         LIMIT ?`,
      )
      .all(...params) as EventRecord[];
  }
}
