import type { Employee, Task } from '../common/types.js';

import { addDays, businessDaysInRange, weekStart } from '../common/dates.js';
import { employeeLoad, isOpen, remainingHours } from '../risk/metrics.js';

export interface EmployeeWorkload {
  capacity: number;
  employeeId: number;
  hours: number[];
  load: number;
  name: string;
}

export interface Workload {
  employees: EmployeeWorkload[];
  weeks: string[];
}

export const buildWorkload = (
  tasks: Task[],
  employees: Employee[],
  today: string,
  weekCount: number,
): Workload => {
  const first = weekStart(today);
  const weeks = Array.from({ length: weekCount }, (_, index) =>
    addDays(first, index * 7),
  );

  const rows = employees.map<EmployeeWorkload>((employee) => ({
    capacity: employee.capacityHoursWeek,
    employeeId: employee.id,
    hours: weeks.map(() => 0),
    load: employeeLoad(employee, tasks, today),
    name: employee.name,
  }));

  for (const task of tasks) {
    if (!isOpen(task) || task.assigneeId === null) continue;
    const row = rows.find((item) => item.employeeId === task.assigneeId);
    if (!row) continue;
    const from = task.startDate > today ? task.startDate : today;
    const to = task.dueDate > from ? task.dueDate : from;
    const days = businessDaysInRange(from, to);
    const perDay = remainingHours(task) / Math.max(days.length, 1);
    for (const day of days.length > 0 ? days : [from]) {
      const index = weeks.indexOf(weekStart(day));
      if (index >= 0) row.hours[index] += perDay;
    }
  }

  for (const row of rows) {
    row.hours = row.hours.map((value) => Math.round(value * 10) / 10);
  }
  return { employees: rows, weeks };
};
