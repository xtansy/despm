import { Injectable } from '@nestjs/common';

import type { Employee } from '../common/types.js';

import { DatabaseService } from '../database/database.service.js';

interface EmployeeRow {
  capacityHoursWeek: number;
  id: number;
  name: string;
  position: string;
  qualifications: null | string;
}

@Injectable()
export class EmployeesService {
  constructor(private readonly database: DatabaseService) {}

  findAll(): Employee[] {
    const rows = this.database.db
      .prepare(
        `SELECT e.id, e.name, e.position,
                e.capacity_hours_week AS capacityHoursWeek,
                group_concat(q.code) AS qualifications
         FROM employees e
         LEFT JOIN employee_qualifications eq ON eq.employee_id = e.id
         LEFT JOIN qualifications q ON q.id = eq.qualification_id
         GROUP BY e.id
         ORDER BY e.id`,
      )
      .all() as EmployeeRow[];
    return rows.map((row) => ({
      ...row,
      qualifications: row.qualifications ? row.qualifications.split(',') : [],
    }));
  }
}
