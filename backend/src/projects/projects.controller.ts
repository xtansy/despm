import { Controller, Get } from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  findAll() {
    return this.database.db
      .prepare('SELECT id, name, product, deadline FROM projects ORDER BY id')
      .all();
  }
}
