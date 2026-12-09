import type {
  Employee,
  Task,
  TaskStatus,
} from '../../../backend/src/common/types';

import { addDays, diffDays, todayIso } from '../../../backend/src/common/dates';
import { STORAGE_KEY } from './reset';

const VERSION = 1;
const DAY_MS = 86_400_000;

export interface Decision {
  authorId: null | number;
  id: number;
  madeAt: string;
  taskId: number;
  text: string;
}

export interface DemoState {
  decisions: Decision[];
  employees: Employee[];
  log: LogRecord[];
  projects: Project[];
  seededOn: string;
  tasks: Task[];
  version: number;
}

export type EventLevel = 'CRIT' | 'INFO' | 'WARN';

export interface LogRecord {
  action: string;
  at: string;
  details: string;
  id: number;
  level: EventLevel;
  taskId: number;
}

export interface Project {
  deadline: string;
  id: number;
  name: string;
  product: string;
}

const QUALIFICATIONS: Record<number, string> = {
  1: 'SURVEY',
  2: 'DESIGN',
  3: 'CAD3D',
  4: 'TECH',
  5: 'NORM',
  6: 'LEAD',
};

type TaskRow = [
  id: number,
  projectId: number,
  templateId: number,
  name: string,
  qualificationId: number,
  assigneeId: null | number,
  status: TaskStatus,
  estimateHours: number,
  progress: number,
  start: number,
  due: number,
  updated: number,
  returnCount: number,
  rescheduleCount: number,
  dependsOn: number[],
];

const TASK_ROWS: TaskRow[] = [
  [
    1,
    1,
    1,
    'Замеры и техническое задание',
    1,
    2,
    'done',
    8,
    100,
    -21,
    -17,
    -17,
    0,
    0,
    [],
  ],
  [
    2,
    1,
    2,
    'Эскиз и компоновка',
    2,
    1,
    'done',
    16,
    100,
    -17,
    -10,
    -10,
    0,
    0,
    [1],
  ],
  [3, 1, 3, '3D-модель', 3, 3, 'in_progress', 48, 50, -10, -2, -5, 0, 3, [2]],
  [
    4,
    1,
    4,
    'Спецификация и подбор фурнитуры',
    2,
    2,
    'in_progress',
    12,
    30,
    -3,
    2,
    -1,
    0,
    0,
    [3],
  ],
  [5, 1, 5, 'Карта раскроя', 4, null, 'todo', 16, 0, 3, 8, -1, 0, 0, [4]],
  [6, 1, 6, 'Сборочные чертежи', 2, 3, 'todo', 40, 0, 3, 12, -1, 0, 0, [3, 4]],
  [7, 1, 7, 'Нормоконтроль', 5, 6, 'todo', 8, 0, 12, 15, -1, 0, 0, [6, 5]],
  [
    8,
    1,
    8,
    'Согласование с заказчиком',
    6,
    1,
    'todo',
    6,
    0,
    15,
    20,
    -1,
    0,
    0,
    [7],
  ],
  [
    9,
    1,
    9,
    'Выдача в производство',
    4,
    null,
    'todo',
    4,
    0,
    20,
    24,
    -1,
    0,
    0,
    [8],
  ],
  [
    10,
    2,
    1,
    'Замеры и техническое задание',
    1,
    2,
    'done',
    8,
    100,
    -12,
    -8,
    -8,
    0,
    0,
    [],
  ],
  [
    11,
    2,
    2,
    'Эскиз и компоновка',
    2,
    2,
    'review',
    16,
    90,
    -8,
    3,
    -1,
    2,
    1,
    [10],
  ],
  [12, 2, 3, '3D-модель', 3, 3, 'todo', 48, 0, 3, 10, -1, 0, 0, [11]],
  [
    13,
    2,
    4,
    'Спецификация и подбор фурнитуры',
    2,
    1,
    'todo',
    12,
    0,
    10,
    15,
    -1,
    0,
    0,
    [12],
  ],
  [14, 2, 5, 'Карта раскроя', 4, null, 'todo', 16, 0, 15, 20, -1, 0, 0, [13]],
  [
    15,
    2,
    6,
    'Сборочные чертежи',
    2,
    2,
    'todo',
    24,
    0,
    15,
    24,
    -1,
    0,
    0,
    [12, 13],
  ],
  [16, 2, 7, 'Нормоконтроль', 5, 6, 'todo', 8, 0, 24, 27, -1, 0, 0, [15, 14]],
  [
    17,
    2,
    8,
    'Согласование с заказчиком',
    6,
    1,
    'todo',
    6,
    0,
    27,
    32,
    -1,
    0,
    0,
    [16],
  ],
  [
    18,
    2,
    9,
    'Выдача в производство',
    4,
    5,
    'todo',
    4,
    0,
    32,
    36,
    -1,
    0,
    0,
    [17],
  ],
];

const createSeed = (): DemoState => {
  const today = todayIso();
  const at = (days: number): string =>
    new Date(Date.now() + days * DAY_MS).toISOString();
  return {
    decisions: [
      {
        authorId: 2,
        id: 1,
        madeAt: addDays(today, -17),
        taskId: 1,
        text: 'Проём 2400×2200 мм принят по замерам заказчика, учтён уклон пола 8 мм',
      },
      {
        authorId: 1,
        id: 2,
        madeAt: addDays(today, -10),
        taskId: 2,
        text: 'Выбрана компоновка из трёх дверей с центральной секцией под одежду на штанге',
      },
    ],
    employees: [
      {
        capacityHoursWeek: 40,
        id: 1,
        name: 'Соколов А. В.',
        position: 'Ведущий конструктор',
        qualifications: ['SURVEY', 'DESIGN', 'CAD3D', 'LEAD'],
      },
      {
        capacityHoursWeek: 40,
        id: 2,
        name: 'Миронова Е. Д.',
        position: 'Конструктор',
        qualifications: ['SURVEY', 'DESIGN', 'CAD3D'],
      },
      {
        capacityHoursWeek: 40,
        id: 3,
        name: 'Громов К. И.',
        position: 'Конструктор',
        qualifications: ['DESIGN', 'CAD3D'],
      },
      {
        capacityHoursWeek: 40,
        id: 4,
        name: 'Белова Н. С.',
        position: 'Технолог',
        qualifications: ['TECH'],
      },
      {
        capacityHoursWeek: 32,
        id: 5,
        name: 'Левин Д. А.',
        position: 'Технолог',
        qualifications: ['TECH'],
      },
      {
        capacityHoursWeek: 20,
        id: 6,
        name: 'Орлова Т. П.',
        position: 'Нормоконтролёр',
        qualifications: ['NORM'],
      },
    ],
    log: [
      {
        action: 'reschedule',
        at: at(-6),
        details: 'Срок сдвинут на 3 дня: ожидание уточнений по фурнитуре',
        id: 1,
        level: 'WARN',
        taskId: 3,
      },
      {
        action: 'returned',
        at: at(-4),
        details: 'Эскиз возвращён ведущим конструктором на доработку (1)',
        id: 2,
        level: 'WARN',
        taskId: 11,
      },
      {
        action: 'returned',
        at: at(-1),
        details: 'Эскиз возвращён ведущим конструктором на доработку (2)',
        id: 3,
        level: 'WARN',
        taskId: 11,
      },
    ],
    projects: [
      {
        deadline: addDays(today, 30),
        id: 1,
        name: 'Шкаф-купе «Модерн»',
        product: '2400×2200×600, 3 двери',
      },
      {
        deadline: addDays(today, 36),
        id: 2,
        name: 'Шкаф-купе «Лофт»',
        product: '1800×2400×450, 2 двери',
      },
    ],
    seededOn: today,
    tasks: TASK_ROWS.map(
      ([
        id,
        projectId,
        templateId,
        name,
        qualificationId,
        assigneeId,
        status,
        estimateHours,
        progress,
        start,
        due,
        updated,
        returnCount,
        rescheduleCount,
        dependsOn,
      ]) => ({
        assigneeId,
        dependsOn,
        dueDate: addDays(today, due),
        estimateHours,
        id,
        name,
        progress,
        projectId,
        qualificationCode: QUALIFICATIONS[qualificationId],
        qualificationId,
        rescheduleCount,
        returnCount,
        startDate: addDays(today, start),
        status,
        templateId,
        updatedAt: addDays(today, updated),
      }),
    ),
    version: VERSION,
  };
};

const shiftIso = (iso: string, days: number): string =>
  new Date(Date.parse(iso) + days * DAY_MS).toISOString();

const rebase = (state: DemoState, days: number): DemoState => ({
  ...state,
  decisions: state.decisions.map((item) => ({
    ...item,
    madeAt: addDays(item.madeAt, days),
  })),
  log: state.log.map((item) => ({ ...item, at: shiftIso(item.at, days) })),
  projects: state.projects.map((item) => ({
    ...item,
    deadline: addDays(item.deadline, days),
  })),
  seededOn: todayIso(),
  tasks: state.tasks.map((item) => ({
    ...item,
    dueDate: addDays(item.dueDate, days),
    startDate: addDays(item.startDate, days),
    updatedAt: addDays(item.updatedAt, days),
  })),
});

const isState = (value: unknown): value is DemoState =>
  typeof value === 'object' &&
  value !== null &&
  (value as DemoState).version === VERSION &&
  Array.isArray((value as DemoState).tasks) &&
  typeof (value as DemoState).seededOn === 'string';

const read = (): DemoState | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isState(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

let state: DemoState | undefined;

export const persist = (): void => {
  if (!state) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* хранилище недоступно: демо продолжит работать до перезагрузки */
  }
};

export const getState = (): DemoState => {
  if (state) return state;
  const stored = read();
  if (stored) {
    const days = diffDays(stored.seededOn, todayIso());
    state = days === 0 ? stored : rebase(stored, days);
  } else {
    state = createSeed();
  }
  persist();
  return state;
};
