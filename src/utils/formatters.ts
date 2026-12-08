const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;
const ENGLISH_DIGITS_MAP: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/** Converts Latin digits to native Persian numerals for Vazir FD-WOL UI consistency. */
export function toPersianDigits(input: number | string): string {
  return String(input).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/** Normalizes Persian/Arabic numerals back to ASCII digits for parsing or validation. */
export function toAsciiDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (ch) => ENGLISH_DIGITS_MAP[ch] ?? ch);
}

/** Formats decimal hours (e.g. 7.75) into Persian HH:MM string (e.g. ۰۷:۴۵). */
export function formatHours(hours: number): string {
  const safeHours = Math.max(0, hours);
  const whole = Math.floor(safeHours);
  const minutes = Math.round((safeHours - whole) * 60);
  const adjWhole = minutes === 60 ? whole + 1 : whole;
  const adjMin = minutes === 60 ? 0 : minutes;
  const paddedMin = adjMin < 10 ? `0${adjMin}` : `${adjMin}`;
  const paddedHrs = adjWhole < 10 ? `0${adjWhole}` : `${adjWhole}`;
  return `${toPersianDigits(paddedHrs)}:${toPersianDigits(paddedMin)}`;
}

/** Formats a percentage number with native Persian digits and percent sign. */
export function formatPercent(value: number): string {
  return `${toPersianDigits(Math.round(value))}٪`;
}

/** Formats a numeric count with comma grouping in Persian numerals. */
export function formatPersianNumber(value: number): string {
  return toPersianDigits(value.toLocaleString('en-US'));
}
