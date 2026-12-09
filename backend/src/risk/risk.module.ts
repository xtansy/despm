import { Module } from '@nestjs/common';

import { EmployeesModule } from '../employees/employees.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { RiskController } from './risk.controller.js';

@Module({
  controllers: [RiskController],
  imports: [EmployeesModule, TasksModule],
})
export class RiskModule {}
