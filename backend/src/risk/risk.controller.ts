import { BadRequestException, Controller, Get, Query } from '@nestjs/common';

import { isIsoDate, todayIso } from '../common/dates.js';
import { EmployeesService } from '../employees/employees.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { evaluateTasks } from './engine.js';
import { RULE_CONDITIONS, RULES } from './rules.js';

@Controller('risk')
export class RiskController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly tasks: TasksService,
  ) {}

  @Get()
  evaluate(
    @Query('projectId') projectId?: string,
    @Query('today') today?: string,
  ) {
    if (today !== undefined && !isIsoDate(today)) {
      throw new BadRequestException('Дата должна быть в формате ГГГГ-ММ-ДД');
    }
    const all = this.tasks.findAll();
    const scope =
      projectId === undefined
        ? undefined
        : new Set(
            all
              .filter((task) => task.projectId === Number(projectId))
              .map((task) => task.id),
          );
    const risks = evaluateTasks(
      all,
      this.employees.findAll(),
      today ?? todayIso(),
    );
    return scope ? risks.filter((risk) => scope.has(risk.taskId)) : risks;
  }

  @Get('rules')
  rules() {
    return RULES.map(({ advice, id, level, name }) => ({
      advice,
      condition: RULE_CONDITIONS[id],
      id,
      level,
      name,
    }));
  }
}
