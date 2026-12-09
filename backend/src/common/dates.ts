const DAY_MS = 86_400_000;

const toTime = (date: string): number => Date.parse(`${date}T00:00:00Z`);

const toIso = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

export const todayIso = (): string => toIso(Date.now());

export const addDays = (date: string, days: number): string =>
  toIso(toTime(date) + days * DAY_MS);

export const diffDays = (from: string, to: string): number =>
  Math.round((toTime(to) - toTime(from)) / DAY_MS);

export const isWeekend = (date: string): boolean => {
  const day = new Date(toTime(date)).getUTCDay();
  return day === 0 || day === 6;
};

export const businessDaysBetween = (from: string, to: string): number => {
  let count = 0;
  for (let day = addDays(from, 1); day <= to; day = addDays(day, 1)) {
    if (!isWeekend(day)) count += 1;
  }
  return count;
};

export const businessDaysInRange = (from: string, to: string): string[] => {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (!isWeekend(day)) days.push(day);
  }
  return days;
};

export const weekStart = (date: string): string => {
  const day = new Date(toTime(date)).getUTCDay();
  return addDays(date, -((day + 6) % 7));
};

export const isIsoDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toTime(value)) &&
  toIso(toTime(value)) === value;
