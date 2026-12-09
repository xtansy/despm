export interface Decision {
  authorId: null | number;
  id: number;
  madeAt: string;
  taskId: number;
  text: string;
}

export interface Employee {
  capacityHoursWeek: number;
  id: number;
  name: string;
  position: string;
  qualifications: string[];
}

export type EventLevel = 'CRIT' | 'INFO' | 'WARN';

export interface EventRecord {
  action: string;
  at: string;
  id: number;
  level: EventLevel;
  message: string;
  projectId: number;
  taskId: number;
  taskName: string;
}

export interface Finding {
  advice: boolean;
  level: RiskLevel;
  message: string;
  name: string;
  ruleId: string;
}

export interface LogEntry {
  action: string;
  at: string;
  details: string;
  id: number;
  level: EventLevel;
}

export interface Project {
  deadline: string;
  id: number;
  name: string;
  product: string;
}

export type RiskLevel = 'critical' | 'high' | 'low' | 'medium' | 'none';

export interface RuleInfo {
  advice: boolean;
  condition: string;
  id: string;
  level: RiskLevel;
  name: string;
}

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
  rescheduleCount: number;
  returnCount: number;
  startDate: string;
  status: TaskStatus;
  updatedAt: string;
}

export interface TaskRisk {
  findings: Finding[];
  level: RiskLevel;
  recommendation: null | { employeeId: number; load: number; name: string };
  taskId: number;
}

export type TaskStatus = 'done' | 'in_progress' | 'review' | 'todo';

export interface UpdateTask {
  assigneeId?: null | number;
  dueDate?: string;
  progress?: number;
  status?: TaskStatus;
}

export interface Workload {
  employees: {
    capacity: number;
    employeeId: number;
    hours: number[];
    load: number;
    name: string;
  }[];
  weeks: string[];
}
