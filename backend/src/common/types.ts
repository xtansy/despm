export interface Employee {
  capacityHoursWeek: number;
  id: number;
  name: string;
  position: string;
  qualifications: string[];
}

export type TaskStatus = 'done' | 'in_progress' | 'review' | 'todo';

export const TASK_STATUSES: readonly TaskStatus[] = [
  'todo',
  'in_progress',
  'review',
  'done',
];

export interface Task {
  assigneeId: null | number;
  dependsOn: number[];
  dueDate: string;
  estimateHours: number;
  id: number;
  name: string;
  progress: number;
  projectId: number;
  qualificationCode: string;
  qualificationId: number;
  rescheduleCount: number;
  returnCount: number;
  startDate: string;
  status: TaskStatus;
  templateId: number;
  updatedAt: string;
}
