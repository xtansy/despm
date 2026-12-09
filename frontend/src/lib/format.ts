import dayjs from 'dayjs';
import 'dayjs/locale/ru';

import type { RiskLevel, TaskStatus } from './types';

dayjs.locale('ru');

export const RISK_COLOR: Record<RiskLevel, string> = {
  critical: 'red',
  high: 'orange',
  low: 'blue',
  medium: 'yellow',
  none: 'teal',
};

export const RISK_LABEL: Record<RiskLevel, string> = {
  critical: 'Критический',
  high: 'Высокий',
  low: 'Низкий',
  medium: 'Средний',
  none: 'Нет риска',
};

export const RISK_RANK: Record<RiskLevel, number> = {
  critical: 4,
  high: 3,
  low: 1,
  medium: 2,
  none: 0,
};

export const STATUS_LABEL: Record<TaskStatus, string> = {
  done: 'Готово',
  in_progress: 'В работе',
  review: 'На проверке',
  todo: 'Не начато',
};

export const STATUS_COLOR: Record<TaskStatus, string> = {
  done: 'teal',
  in_progress: 'blue',
  review: 'violet',
  todo: 'gray',
};

export const formatDate = (date: string): string => dayjs(date).format('D MMM');

export const formatDateFull = (date: string): string =>
  dayjs(date).format('D MMMM YYYY');

export const RISK_VAR: Record<RiskLevel, string> = {
  critical: 'var(--red)',
  high: 'var(--orange)',
  low: 'var(--teal)',
  medium: 'var(--yellow)',
  none: 'var(--green)',
};

export const loadColor = (percent: number): string =>
  percent > 100
    ? 'var(--red)'
    : percent > 60
      ? 'var(--orange)'
      : 'var(--green)';

export const formatTime = (at: string): string => {
  if (at.length <= 10) return dayjs(at).format('DD.MM');
  const iso =
    at.includes('T') || at.endsWith('Z') ? at : at.replace(' ', 'T') + 'Z';
  return dayjs(iso).format('HH:mm:ss');
};

export const formatStamp = (at: string): string => {
  if (at.length <= 10) return dayjs(at).format('D MMM');
  const iso =
    at.includes('T') || at.endsWith('Z') ? at : at.replace(' ', 'T') + 'Z';
  return dayjs(iso).format('D MMM, HH:mm');
};

export const plural = (n: number, forms: [string, string, string]): string => {
  const tail = n % 100;
  const last = n % 10;
  if (tail >= 11 && tail <= 14) return forms[2];
  if (last === 1) return forms[0];
  return last >= 2 && last <= 4 ? forms[1] : forms[2];
};
