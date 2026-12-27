/** Dates are plain `YYYY-MM-DD` strings, so a time zone can never move them to another day. */
export type KlDate = string;
const DAY = 86_400_000;
const pad = (n: number, width = 2) => String(n).padStart(width, '0');
const utc = (date: KlDate) => new Date(`${date}T00:00:00Z`);

export const klDate = {
  valid: (date: unknown): date is KlDate =>
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(+utc(date)) &&
    utc(date).toISOString().startsWith(date),
  today(): KlDate {
    const now = new Date();
    return klDate.of(now.getFullYear(), now.getMonth() + 1, now.getDate());
  },
  of: (year: number, month: number, day: number): KlDate =>
    `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
  addDays: (date: KlDate, days: number): KlDate =>
    new Date(+utc(date) + days * DAY).toISOString().slice(0, 10),
  /** Keeps the day where it can: 31 January plus one month is the last day of February. */
  addMonths(date: KlDate, months: number): KlDate {
    const [y, m, d] = date.split('-').map(Number);
    const index = y * 12 + (m - 1) + months;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    return klDate.of(year, month, Math.min(d, klDate.daysIn(year, month)));
  },
  daysIn: (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate(),
  /** 0 is Sunday. */
  weekday: (date: KlDate): number => utc(date).getUTCDay(),
  format: (
    date: KlDate,
    locale: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
  ): string => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utc(date)),
  /** Reads `2026-03-09`, or day, month and year in the order the locale writes them. */
  parse(text: string, locale: string): KlDate | null {
    const trimmed: string = text.trim();
    if (klDate.valid(trimmed as unknown)) return trimmed;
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
      const date = klDate.of(year < 100 ? 2000 + year : year, month, day);
      return klDate.valid(date) ? date : null;
    }
    const named = trimmed.match(/[a-z]{3,}/i)?.[0].toLowerCase();
    if (numbers?.length === 2 && named) {
      const month = Array.from({ length: 12 }, (_, i) =>
        klDate.format(klDate.of(2026, i + 1, 1), locale, { month: 'long' }).toLowerCase(),
      ).findIndex((name) => name.startsWith(named.slice(0, 3)));
      const [year, day] = numbers[0] > 31 ? numbers : [numbers[1], numbers[0]];
      const date = klDate.of(year, month + 1, day);
      return klDate.valid(date) ? date : null;
    }
    return null;
  },
};
