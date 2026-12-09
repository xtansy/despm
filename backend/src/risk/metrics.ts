import type { Employee, Task } from '../common/types.js';

import { addDays, businessDaysBetween } from '../common/dates.js';

export const LOAD_HORIZON_DAYS = 14;
export const WORK_DAYS_PER_WEEK = 5;

export const isOpen = (task: Task): boolean => task.status !== 'done';

export const remainingHours = (task: Task): number =>
  task.estimateHours * (1 - task.progress / 100);

export const employeeLoad = (
  employee: Employee,
  tasks: Task[],
  today: string,
): number => {
  const horizon = addDays(today, LOAD_HORIZON_DAYS);
  const hours = tasks
    .filter(
      (task) =>
        task.assigneeId === employee.id &&
        isOpen(task) &&
        task.dueDate <= horizon,
    )
    .reduce((sum, task) => sum + remainingHours(task), 0);
  const capacity = employee.capacityHoursWeek * (LOAD_HORIZON_DAYS / 7);
  return Math.round((hours / capacity) * 100);
};

export const slackRatio = (
  task: Task,
  employee: Employee,
  today: string,
): number => {
  const daysLeft = businessDaysBetween(today, task.dueDate);
  if (daysLeft === 0) return -1;
  const daysNeeded =
    remainingHours(task) / (employee.capacityHoursWeek / WORK_DAYS_PER_WEEK);
  return (daysLeft - daysNeeded) / daysLeft;
};
