import type { Employee, Task } from '../common/types.js';

import { evaluateTasks } from './engine.js';

const TODAY = '2026-12-09';

const employee = (id: number, qualifications: string[]): Employee => ({
  capacityHoursWeek: 40,
  id,
  name: `E${id}`,
  position: 'Конструктор',
  qualifications,
});

const task = (overrides: Partial<Task>): Task => ({
  assigneeId: 1,
  dependsOn: [],
  dueDate: '2026-12-20',
  estimateHours: 8,
  id: 1,
  name: 'Задача',
  progress: 0,
  projectId: 1,
  qualificationCode: 'DESIGN',
  qualificationId: 2,
  rescheduleCount: 0,
  returnCount: 0,
  startDate: '2026-12-09',
  status: 'in_progress',
  templateId: 1,
  updatedAt: TODAY,
  ...overrides,
});

const employees = [employee(1, ['DESIGN']), employee(2, ['DESIGN'])];

const firedRules = (tasks: Task[], taskId: number): string[] =>
  evaluateTasks(tasks, employees, TODAY)
    .find((risk) => risk.taskId === taskId)!
    .findings.map((finding) => finding.ruleId);

describe('evaluateTasks', () => {
  it('не оценивает завершённые задачи', () => {
    const [risk] = evaluateTasks(
      [task({ dueDate: '2026-12-01', status: 'done' })],
      employees,
      TODAY,
    );
    expect(risk.level).toBe('none');
    expect(risk.findings).toEqual([]);
  });

  it('R1: просрочка даёт critical', () => {
    const [risk] = evaluateTasks(
      [task({ dueDate: '2026-12-07' })],
      employees,
      TODAY,
    );
    expect(risk.level).toBe('critical');
    expect(risk.findings.map((finding) => finding.ruleId)).toContain('R1');
  });

  it('R2: загрузка выше 100% даёт перегрузку', () => {
    const tasks = [
      task({ dueDate: '2026-12-18', estimateHours: 50, id: 1 }),
      task({ dueDate: '2026-12-18', estimateHours: 50, id: 2 }),
    ];
    expect(firedRules(tasks, 1)).toContain('R2');
  });

  it('R4: просроченный предшественник создаёт каскадный риск', () => {
    const tasks = [
      task({ dueDate: '2026-12-05', id: 1 }),
      task({ assigneeId: 2, dependsOn: [1], id: 2 }),
    ];
    expect(firedRules(tasks, 2)).toContain('R4');
  });

  it('R5: нет исполнителя за 3 дня до старта', () => {
    const tasks = [
      task({
        assigneeId: null,
        startDate: '2026-12-11',
        status: 'todo',
      }),
    ];
    expect(firedRules(tasks, 1)).toContain('R5');
  });

  it('R6: исполнитель без нужной квалификации', () => {
    const tasks = [task({ qualificationCode: 'TECH' })];
    expect(firedRules(tasks, 1)).toContain('R6');
  });

  it('R7: два возврата подряд ведут к эскалации', () => {
    expect(firedRules([task({ returnCount: 2 })], 1)).toContain('R7');
  });

  it('R8: при перегрузке предлагает свободного коллегу', () => {
    const tasks = [task({ dueDate: '2026-12-18', estimateHours: 90, id: 1 })];
    const [risk] = evaluateTasks(tasks, employees, TODAY);
    expect(risk.recommendation?.employeeId).toBe(2);
  });

  it('R8: каскадный риск не приводит к переназначению', () => {
    const tasks = [
      task({ dueDate: '2026-12-05', id: 1 }),
      task({ assigneeId: 2, dependsOn: [1], id: 2 }),
    ];
    expect(firedRules(tasks, 2)).not.toContain('R8');
  });

  it('R9: задача в работе без обновлений больше трёх дней', () => {
    expect(firedRules([task({ updatedAt: '2026-12-04' })], 1)).toContain('R9');
  });

  it('R10: срок переносился больше двух раз', () => {
    expect(firedRules([task({ rescheduleCount: 3 })], 1)).toContain('R10');
  });
});
