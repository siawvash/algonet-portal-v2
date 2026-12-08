import { toAsciiDigits, toPersianDigits } from './formatters';

export interface JalaliDate {
  jy: number;
  jm: number; // 1..12
  jd: number; // 1..31
}

export interface JalaliCalendarCell {
  isoDate: string; // YYYY-MM-DD (Gregorian)
  jy: number;
  jm: number;
  jd: number;
  gy: number;
  gm: number;
  gd: number;
  gregorianMonthShort: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isHoliday: boolean; // Friday in Iran
  weekdayIndex: number; // 0 = Saturday .. 6 = Friday
}

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const JALALI_WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
] as const;

export const JALALI_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

export const GREGORIAN_MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const bl = JALALI_BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = JALALI_BREAKS[0];
  let jm = 0;
  let jump = 0;

  for (let i = 1; i < bl; i += 1) {
    jm = JALALI_BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }

  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31);
      const jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }

  const jm = 7 + div(k, 30);
  const jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function toJalaali(gy: number, gm: number, gd: number): JalaliDate {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  return d2g(j2d(jy, jm, jd));
}

export function isLeapJalaaliYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

export function dateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToIso(iso: string, delta: number): string {
  const dt = isoToDate(iso);
  dt.setDate(dt.getDate() + delta);
  return dateToIso(dt);
}

/** Returns 0 = Saturday .. 6 = Friday for any Date */
export function getPersianWeekdayIndex(date: Date): number {
  return (date.getDay() + 1) % 7;
}

export function getJalaliFromDate(date: Date): JalaliDate {
  return toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function getTodayJalali(now: Date = new Date()): JalaliDate {
  return getJalaliFromDate(now);
}

export function formatJalaliSlash(j: JalaliDate, persian = true): string {
  const raw = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
  return persian ? toPersianDigits(raw) : raw;
}

export function formatJalaliFull(date: Date): string {
  const j = getJalaliFromDate(date);
  const weekday = JALALI_WEEKDAYS[getPersianWeekdayIndex(date)];
  const month = JALALI_MONTH_NAMES[j.jm - 1];
  return `${weekday} ${toPersianDigits(j.jd)} ${month} ${toPersianDigits(j.jy)}`;
}

export function formatJalaliDayMonth(isoDate: string): string {
  const d = isoToDate(isoDate);
  const j = getJalaliFromDate(d);
  const weekday = JALALI_WEEKDAYS[getPersianWeekdayIndex(d)];
  return `${weekday} ${toPersianDigits(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]}`;
}

export function formatGregorianShort(date: Date): string {
  const month = GREGORIAN_MONTH_SHORT[date.getMonth()];
  const day = String(date.getDate()).padStart(2, '0');
  return `${day} ${month} ${date.getFullYear()}`;
}

export function formatGregorianShortFromIso(isoDate: string): string {
  return formatGregorianShort(isoToDate(isoDate));
}

export function formatTimePersian(date: Date, withSeconds = false): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  if (!withSeconds) {
    return toPersianDigits(`${hh}:${mm}`);
  }
  const ss = String(date.getSeconds()).padStart(2, '0');
  return toPersianDigits(`${hh}:${mm}:${ss}`);
}

export function getJalaliMonthGrid(jy: number, jm: number, todayIso: string): JalaliCalendarCell[] {
  const firstGreg = toGregorian(jy, jm, 1);
  const firstDate = new Date(firstGreg.gy, firstGreg.gm - 1, firstGreg.gd, 12, 0, 0, 0);
  const startOffset = getPersianWeekdayIndex(firstDate); // 0..6 where 0=Sat
  const daysInMonth = jalaaliMonthLength(jy, jm);
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const gridStart = new Date(firstDate);
  gridStart.setDate(firstDate.getDate() - startOffset);

  const cells: JalaliCalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + i);
    const gy = cellDate.getFullYear();
    const gm = cellDate.getMonth() + 1;
    const gd = cellDate.getDate();
    const j = toJalaali(gy, gm, gd);
    const isoDate = dateToIso(cellDate);
    const weekdayIndex = getPersianWeekdayIndex(cellDate);

    cells.push({
      isoDate,
      jy: j.jy,
      jm: j.jm,
      jd: j.jd,
      gy,
      gm,
      gd,
      gregorianMonthShort: GREGORIAN_MONTH_SHORT[gm - 1],
      isCurrentMonth: j.jy === jy && j.jm === jm,
      isToday: isoDate === todayIso,
      isHoliday: weekdayIndex === 6,
      weekdayIndex,
    });
  }
  return cells;
}

export function getJalaliWeekDays(anchorIso: string, todayIso: string): JalaliCalendarCell[] {
  const anchor = isoToDate(anchorIso);
  const offset = getPersianWeekdayIndex(anchor);
  const weekStart = new Date(anchor);
  weekStart.setDate(anchor.getDate() - offset);

  const days: JalaliCalendarCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const gy = d.getFullYear();
    const gm = d.getMonth() + 1;
    const gd = d.getDate();
    const j = toJalaali(gy, gm, gd);
    const isoDate = dateToIso(d);
    const weekdayIndex = getPersianWeekdayIndex(d);

    days.push({
      isoDate,
      jy: j.jy,
      jm: j.jm,
      jd: j.jd,
      gy,
      gm,
      gd,
      gregorianMonthShort: GREGORIAN_MONTH_SHORT[gm - 1],
      isCurrentMonth: true,
      isToday: isoDate === todayIso,
      isHoliday: weekdayIndex === 6,
      weekdayIndex,
    });
  }
  return days;
}

/** Validates a Jalali date string like ۱۴۰۵/۰۹/۰۱ or 1405/09/01 */
export function parseJalaliString(value: string): JalaliDate | null {
  const ascii = toAsciiDigits(value.trim());
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(ascii);
  if (!match) return null;

  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);

  if (jy < 1300 || jy > 1500) return null;
  if (jm < 1 || jm > 12) return null;
  const maxDay = jalaaliMonthLength(jy, jm);
  if (jd < 1 || jd > maxDay) return null;

  return { jy, jm, jd };
}

/** Combines YYYY-MM-DD and Persian/ASCII HH:MM into a local Date */
export function parseEventDateTime(isoDate: string, timeStr: string): Date {
  const dt = isoToDate(isoDate);
  const ascii = toAsciiDigits(timeStr).trim();
  const [hStr, mStr] = ascii.split(':');
  const hours = Number(hStr);
  const minutes = Number(mStr);
  dt.setHours(
    Number.isFinite(hours) ? hours : 9,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0
  );
  return dt;
}

/** Computes a human-readable Persian countdown until a calendar event starts or ends */
export function formatMeetingRemaining(
  isoDate: string,
  startTime: string,
  endTime: string,
  now: Date
): {
  label: string;
  isLive: boolean;
  isEnded: boolean;
  minutesUntilStart: number | null;
  secondsUntilStart: number | null;
  countdownClock: string;
  isImminent: boolean;
} {
  const start = parseEventDateTime(isoDate, startTime);
  let end = parseEventDateTime(isoDate, endTime);
  if (end.getTime() <= start.getTime()) {
    end = new Date(start.getTime() + 30 * 60000);
  }

  const nowMs = now.getTime();
  const startMs = start.getTime();
  const endMs = end.getTime();

  if (nowMs > endMs) {
    return {
      label: 'پایان یافته',
      isLive: false,
      isEnded: true,
      minutesUntilStart: null,
      secondsUntilStart: null,
      countdownClock: 'پایان یافته',
      isImminent: false,
    };
  }

  if (nowMs >= startMs) {
    const leftMin = Math.max(1, Math.ceil((endMs - nowMs) / 60000));
    return {
      label: `در حال برگزاری · ${toPersianDigits(leftMin)} دقیقه مانده`,
      isLive: true,
      isEnded: false,
      minutesUntilStart: 0,
      secondsUntilStart: 0,
      countdownClock: 'در حال برگزاری',
      isImminent: true,
    };
  }

  const diffSec = Math.max(0, Math.floor((startMs - nowMs) / 1000));
  const diffMin = Math.max(1, Math.ceil(diffSec / 60));
  const isImminent = diffSec <= 600;

  const hrsTotal = Math.floor(diffSec / 3600);
  const minsPart = Math.floor((diffSec % 3600) / 60);
  const secsPart = diffSec % 60;
  const hh = String(hrsTotal).padStart(2, '0');
  const mm = String(minsPart).padStart(2, '0');
  const ss = String(secsPart).padStart(2, '0');

  let countdownClock = toPersianDigits(`${hh}:${mm}:${ss}`);
  if (diffSec >= 24 * 3600) {
    const days = Math.floor(diffSec / (24 * 3600));
    const remHrs = Math.floor((diffSec % (24 * 3600)) / 3600);
    const remMins = Math.floor((diffSec % 3600) / 60);
    countdownClock = `${toPersianDigits(days)} روز · ${toPersianDigits(
      `${String(remHrs).padStart(2, '0')}:${String(remMins).padStart(2, '0')}`
    )}`;
  }

  if (diffMin < 60) {
    return {
      label: `تا ${toPersianDigits(diffMin)} دقیقه دیگر`,
      isLive: false,
      isEnded: false,
      minutesUntilStart: diffMin,
      secondsUntilStart: diffSec,
      countdownClock,
      isImminent,
    };
  }

  if (diffMin < 24 * 60) {
    const hrs = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    return {
      label:
        mins > 0
          ? `تا ${toPersianDigits(hrs)} ساعت و ${toPersianDigits(mins)} دقیقه دیگر`
          : `تا ${toPersianDigits(hrs)} ساعت دیگر`,
      isLive: false,
      isEnded: false,
      minutesUntilStart: diffMin,
      secondsUntilStart: diffSec,
      countdownClock,
      isImminent,
    };
  }

  const days = Math.max(1, Math.round(diffMin / (24 * 60)));
  return {
    label: `تا ${toPersianDigits(days)} روز دیگر · ساعت ${toPersianDigits(toAsciiDigits(startTime))}`,
    isLive: false,
    isEnded: false,
    minutesUntilStart: diffMin,
    secondsUntilStart: diffSec,
    countdownClock,
    isImminent: false,
  };
}

/** Formats an optional ISO date + ASCII time for PersonalTask pills */
export function formatTaskDueDisplay(
  dueDateIso: string | undefined,
  dueTime: string | undefined,
  todayIso: string,
  legacyLabel?: string
): string | null {
  let resolvedDateIso = dueDateIso;
  if (!resolvedDateIso && legacyLabel) {
    if (legacyLabel === 'امروز') resolvedDateIso = todayIso;
    else if (legacyLabel === 'فردا') resolvedDateIso = addDaysToIso(todayIso, 1);
    else {
      return dueTime
        ? `${legacyLabel} · ${toPersianDigits(toAsciiDigits(dueTime))}`
        : legacyLabel;
    }
  }

  if (!resolvedDateIso) {
    return dueTime ? toPersianDigits(toAsciiDigits(dueTime)) : null;
  }

  const tomorrowIso = addDaysToIso(todayIso, 1);
  const afterTomorrowIso = addDaysToIso(todayIso, 2);
  let datePart = '';
  if (resolvedDateIso === todayIso) {
    datePart = 'امروز';
  } else if (resolvedDateIso === tomorrowIso) {
    datePart = 'فردا';
  } else if (resolvedDateIso === afterTomorrowIso) {
    datePart = 'پس‌فردا';
  } else {
    const j = getJalaliFromDate(isoToDate(resolvedDateIso));
    datePart = `${toPersianDigits(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]}`;
  }

  return dueTime ? `${datePart} · ${toPersianDigits(toAsciiDigits(dueTime))}` : datePart;
}
