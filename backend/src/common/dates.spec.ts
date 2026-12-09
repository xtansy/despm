import {
  addDays,
  businessDaysBetween,
  diffDays,
  isIsoDate,
  weekStart,
} from './dates.js';

describe('dates', () => {
  it('isIsoDate принимает корректную дату', () => {
    expect(isIsoDate('2026-12-09')).toBe(true);
  });

  it('isIsoDate отклоняет несуществующие даты без исключения', () => {
    expect(isIsoDate('2026-13-40')).toBe(false);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('09.12.2026')).toBe(false);
    expect(isIsoDate(20261209)).toBe(false);
  });

  it('addDays и diffDays согласованы', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(diffDays('2026-12-09', '2026-12-16')).toBe(7);
  });

  it('businessDaysBetween пропускает выходные', () => {
    expect(businessDaysBetween('2026-12-07', '2026-12-14')).toBe(5);
  });

  it('weekStart возвращает понедельник', () => {
    expect(weekStart('2026-12-09')).toBe('2026-12-07');
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
  });
});
