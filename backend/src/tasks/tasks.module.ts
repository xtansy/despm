import { Module } from '@nestjs/common';

import { EmployeesModule } from '../employees/employees.module.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

@Module({
  controllers: [TasksController],
  exports: [TasksService],
  imports: [EmployeesModule],
  providers: [TasksService],
})
export class TasksModule {}
