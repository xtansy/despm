import { Module } from '@nestjs/common';

import { DatabaseModule } from './database/database.module.js';
import { EmployeesModule } from './employees/employees.module.js';
import { EventsModule } from './events/events.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { RiskModule } from './risk/risk.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { WorkloadModule } from './workload/workload.module.js';

@Module({
  imports: [
    DatabaseModule,
    EmployeesModule,
    EventsModule,
    ProjectsModule,
    TasksModule,
    RiskModule,
    WorkloadModule,
  ],
})
export class AppModule {}
