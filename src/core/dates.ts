export type IsoDate = `${number}-${number}-${number}`;

export function toIsoDate(d: Date): IsoDate {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}` as IsoDate;
}

export function fromIsoDate(s: IsoDate): Date {
  // Interpreting as local midnight avoids UTC drift for "daily habit" semantics.
  const [y, m, d] = s.split('-').map((x) => Number(x));
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(date: Date, deltaDays: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + deltaDays);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysBetween(date1: Date, date2: Date): number {
  const MS_PER_DAY = 1000 * 60 * 60 * 24;

  // Strip time component by working with UTC midnight
  const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
  const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());

  const diff = Math.abs(utc2 - utc1) / MS_PER_DAY;

  // Subtract 1 to exclude both endpoints, floor to 0 if same day
  return Math.max(0, diff - 1);
}