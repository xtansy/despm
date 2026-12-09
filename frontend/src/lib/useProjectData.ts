import { useCallback, useMemo } from 'react';

import type { Employee, Task, TaskRisk } from './types';

import { useEmployees, useRisks, useTasks } from './api';
import { useSession } from './session';

const EMPTY_RISK: Omit<TaskRisk, 'taskId'> = {
  findings: [],
  level: 'none',
  recommendation: null,
};

export const useProjectData = () => {
  const { projectId } = useSession();
  const tasks = useTasks(projectId);
  const risks = useRisks(projectId);
  const employees = useEmployees();

  const employeeById = useMemo(
    () =>
      new Map<number, Employee>((employees.data ?? []).map((e) => [e.id, e])),
    [employees.data],
  );
  const riskById = useMemo(
    () =>
      new Map<number, TaskRisk>((risks.data ?? []).map((r) => [r.taskId, r])),
    [risks.data],
  );

  const riskOf = useCallback(
    (task: Task): TaskRisk =>
      riskById.get(task.id) ?? { ...EMPTY_RISK, taskId: task.id },
    [riskById],
  );

  return {
    employeeById,
    employees: employees.data ?? [],
    isLoading: tasks.isLoading || risks.isLoading || employees.isLoading,
    riskOf,
    tasks: tasks.data ?? [],
  };
};
