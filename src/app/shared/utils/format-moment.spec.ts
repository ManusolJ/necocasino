import { formatMoment } from './format-moment';

describe('formatMoment', () => {
  const now = new Date(2026, 11, 23, 0, 30);

  function moment(...date: [number, number, number, number, number]): string {
    return formatMoment(new Date(...date).toISOString(), now);
  }

  it('should name the day by the calendar, not by the hours gone by', () => {
    expect(moment(2026, 11, 23, 0, 5)).toBe('Hoy, 00:05');
    expect(moment(2026, 11, 22, 23, 59)).toBe('Ayer, 23:59');
    expect(moment(2026, 11, 22, 0, 0)).toBe('Ayer, 00:00');
    expect(moment(2026, 11, 21, 23, 59)).toBe('21 dic, 23:59');
  });

  it('should add the year when it is another one', () => {
    expect(moment(2025, 11, 31, 18, 5)).toBe('31 dic 2025, 18:05');
  });
});
