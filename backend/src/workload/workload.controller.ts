import { BadRequestException, Controller, Get, Query } from '@nestjs/common';

import { isIsoDate, todayIso } from '../common/dates.js';
import { EmployeesService } from '../employees/employees.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { buildWorkload } from './workload.js';

@Controller('workload')
export class WorkloadController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly tasks: TasksService,
  ) {}

  @Get()
  get(@Query('weeks') weeks?: string, @Query('today') today?: string) {
    if (today !== undefined && !isIsoDate(today)) {
      throw new BadRequestException('Дата должна быть в формате ГГГГ-ММ-ДД');
    }
    const count = Math.min(Math.max(Number(weeks ?? 6) || 6, 1), 12);
    return buildWorkload(
      this.tasks.findAll(),
      this.employees.findAll(),
      today ?? todayIso(),
      count,
    );
  }
}
