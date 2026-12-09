import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { todayIso } from '../common/dates.js';
import { EmployeesService } from '../employees/employees.service.js';
import { evaluateTasks } from '../risk/engine.js';
import { RISK_LABEL_RU, RISK_RANK, type RiskLevel } from '../risk/rules.js';
import { TasksService, type UpdateTaskDto } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly tasks: TasksService,
  ) {}

  @Post(':id/decisions')
  addDecision(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { authorId?: number; text?: string },
  ) {
    return this.tasks.addDecision(id, body.text, body.authorId);
  }

  @Get()
  findAll(@Query('projectId') projectId?: string) {
    return this.tasks.findAll(
      projectId === undefined ? undefined : Number(projectId),
    );
  }

  @Get(':id/decisions')
  findDecisions(@Param('id', ParseIntPipe) id: number) {
    return this.tasks.findDecisions(id);
  }

  @Get(':id/log')
  findLog(@Param('id', ParseIntPipe) id: number) {
    return this.tasks.findLog(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tasks.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) {
    const before = this.riskLevels();
    const task = this.tasks.update(id, dto);
    for (const [taskId, level] of this.riskLevels()) {
      const prev = before.get(taskId);
      if (prev === undefined || prev === level) continue;
      const worse = RISK_RANK[level] > RISK_RANK[prev];
      this.tasks.logEvent(
        taskId,
        'risk',
        `Риск: ${RISK_LABEL_RU[prev]} → ${RISK_LABEL_RU[level]}`,
        level === 'critical' ? 'CRIT' : worse ? 'WARN' : 'INFO',
      );
    }
    return task;
  }

  private riskLevels(): Map<number, RiskLevel> {
    const risks = evaluateTasks(
      this.tasks.findAll(),
      this.employees.findAll(),
      todayIso(),
    );
    return new Map(risks.map((risk) => [risk.taskId, risk.level]));
  }
}
