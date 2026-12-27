/** Dates are plain `YYYY-MM-DD` strings, so a time zone can never move them to another day. */
export type PlDate = string;
const DAY = 86_400_000;
const pad = (n: number, width = 2) => String(n).padStart(width, '0');
const utc = (date: PlDate) => new Date(`${date}T00:00:00Z`);

export const plDate = {
  valid: (date: unknown): date is PlDate =>
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(+utc(date)) &&
    utc(date).toISOString().startsWith(date),
  today(): PlDate {
    const now = new Date();
    return plDate.of(now.getFullYear(), now.getMonth() + 1, now.getDate());
  },
  of: (year: number, month: number, day: number): PlDate =>
    `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
  addDays: (date: PlDate, days: number): PlDate =>
    new Date(+utc(date) + days * DAY).toISOString().slice(0, 10),
  /** Keeps the day where it can: 31 January plus one month is the last day of February. */
  addMonths(date: PlDate, months: number): PlDate {
    const [y, m, d] = date.split('-').map(Number);
    const index = y * 12 + (m - 1) + months;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    return plDate.of(year, month, Math.min(d, plDate.daysIn(year, month)));
  },
  daysIn: (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate(),
  /** 0 is Sunday. */
  weekday: (date: PlDate): number => utc(date).getUTCDay(),
  format: (
    date: PlDate,
    locale: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
  ): string => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utc(date)),
  /** Reads `2026-03-09`, or day, month and year in the order the locale writes them. */
  parse(text: string, locale: string): PlDate | null {
    const trimmed: string = text.trim();
    if (plDate.valid(trimmed as unknown)) return trimmed;
    const order = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    })
      .formatToParts(utc('2026-03-09'))
      .map((part) => part.type)
      .filter((type) => ['day', 'month', 'year'].includes(type));
    const numbers = trimmed.match(/\d+/g)?.map(Number);
    if (numbers?.length === 3 && !/[a-z]/i.test(trimmed)) {
      const [day, month, year] = ['day', 'month', 'year'].map(
        (type) => numbers[order.indexOf(type as never)],
      );
      const date = plDate.of(year < 100 ? 2000 + year : year, month, day);
      return plDate.valid(date) ? date : null;
    }
    const named = trimmed.match(/[a-z]{3,}/i)?.[0].toLowerCase();
    if (numbers?.length === 2 && named) {
      const month = Array.from({ length: 12 }, (_, i) =>
        plDate.format(plDate.of(2026, i + 1, 1), locale, { month: 'long' }).toLowerCase(),
      ).findIndex((name) => name.startsWith(named.slice(0, 3)));
      const [year, day] = numbers[0] > 31 ? numbers : [numbers[1], numbers[0]];
      const date = plDate.of(year, month + 1, day);
      return plDate.valid(date) ? date : null;
    }
    return null;
  },
};
