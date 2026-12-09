import { Module } from '@nestjs/common';

import { EmployeesModule } from '../employees/employees.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { WorkloadController } from './workload.controller.js';

@Module({
  controllers: [WorkloadController],
  imports: [EmployeesModule, TasksModule],
})
export class WorkloadModule {}
