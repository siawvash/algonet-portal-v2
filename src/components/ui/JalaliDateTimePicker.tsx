import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from 'lucide-react';
import {
  addDaysToIso,
  formatTaskDueDisplay,
  getJalaliFromDate,
  getJalaliMonthGrid,
  isoToDate,
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS_SHORT,
} from '../../utils/jalali';
import { toAsciiDigits, toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { Dialog } from './Dialog';
import { Button } from './Button';

interface JalaliDateTimePickerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  initialDateIso?: string;
  initialTime?: string;
  todayIso: string;
  onConfirm: (dateIso: string | undefined, time: string | undefined) => void;
}

const TIME_PRESETS = ['09:00', '11:00', '14:00', '16:00', '18:00'] as const;

export const JalaliDateTimePicker: React.FC<JalaliDateTimePickerProps> = ({
  open,
  onClose,
  title = 'تنظیم تاریخ و ساعت',
  initialDateIso,
  initialTime,
  todayIso,
  onConfirm,
}) => {
  const [selectedDateIso, setSelectedDateIso] = useState<string | undefined>(initialDateIso);
  const [selectedTime, setSelectedTime] = useState<string | undefined>(initialTime);
  const [viewYear, setViewYear] = useState<number>(() => getJalaliFromDate(isoToDate(todayIso)).jy);
  const [viewMonth, setViewMonth] = useState<number>(() => getJalaliFromDate(isoToDate(todayIso)).jm);

  useEffect(() => {
    if (!open) return;
    const isValidIso = Boolean(initialDateIso && /^\d{4}-\d{2}-\d{2}$/.test(initialDateIso));
    const anchorIso = isValidIso ? initialDateIso! : todayIso;
    const j = getJalaliFromDate(isoToDate(anchorIso));
    setSelectedDateIso(isValidIso ? initialDateIso : undefined);
    setSelectedTime(initialTime ? toAsciiDigits(initialTime) : undefined);
    setViewYear(j.jy);
    setViewMonth(j.jm);
  }, [open, initialDateIso, initialTime, todayIso]);

  const monthCells = useMemo(
    () => getJalaliMonthGrid(viewYear, viewMonth, todayIso),
    [viewYear, viewMonth, todayIso]
  );

  const stepMonth = (delta: number) => {
    let jy = viewYear;
    let jm = viewMonth + delta;
    if (jm > 12) {
      jm = 1;
      jy += 1;
    } else if (jm < 1) {
      jm = 12;
      jy -= 1;
    }
    setViewYear(jy);
    setViewMonth(jm);
  };

  const selectShortcut = (iso: string) => {
    setSelectedDateIso(iso);
    const j = getJalaliFromDate(isoToDate(iso));
    setViewYear(j.jy);
    setViewMonth(j.jm);
  };

  const todayJalali = useMemo(() => getJalaliFromDate(isoToDate(todayIso)), [todayIso]);
  const isViewingTodayMonth =
    viewYear === todayJalali.jy && viewMonth === todayJalali.jm;

  const tomorrowIso = useMemo(() => addDaysToIso(todayIso, 1), [todayIso]);
  const afterTomorrowIso = useMemo(() => addDaysToIso(todayIso, 2), [todayIso]);
  const previewText = formatTaskDueDisplay(selectedDateIso, selectedTime, todayIso);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      mobileSheet
      maxWidthClass="md:max-w-[420px]"
      title={title}
      description="انتخاب روز از تقویم جلالی و ساعت یادآوری"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            انصراف
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onConfirm(selectedDateIso, selectedTime);
              onClose();
            }}
          >
            تأیید زمان
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Quick Date Shortcuts */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { label: 'امروز', iso: todayIso },
              { label: 'فردا', iso: tomorrowIso },
              { label: 'پس‌فردا', iso: afterTomorrowIso },
            ] as const
          ).map((item) => {
            const active = selectedDateIso === item.iso;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => selectShortcut(item.iso)}
                className={cn(
                  'h-7 px-3 rounded-full border text-xs leading-[18px] transition-colors ds-focus-ring',
                  active
                    ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-medium'
                    : 'bg-[var(--color-surface-nested)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                )}
              >
                {item.label}
              </button>
            );
          })}
          {(selectedDateIso || selectedTime) && (
            <button
              type="button"
              onClick={() => {
                setSelectedDateIso(undefined);
                setSelectedTime(undefined);
              }}
              className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] text-xs leading-[18px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-nested)] inline-flex items-center gap-1 ms-auto transition-colors ds-focus-ring"
            >
              <X className="size-3" aria-hidden="true" />
              <span>حذف زمان</span>
            </button>
          )}
        </div>

        {/* Jalali Month Calendar Card */}
        <div className="rounded-md p-3.5 bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-3">
          {/* Month Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="ماه قبل"
              className="size-8 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] active:scale-95 inline-flex items-center justify-center transition-[background-color,border-color,color,transform] ds-focus-ring"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[var(--color-text-primary)]">
                {JALALI_MONTH_NAMES[viewMonth - 1]} {toPersianDigits(viewYear)}
              </span>
              {!isViewingTodayMonth && (
                <button
                  type="button"
                  onClick={() => selectShortcut(todayIso)}
                  className="h-7 max-md:min-h-[36px] px-2.5 rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] active:scale-95 transition-[background-color,border-color,color,transform] ds-focus-ring"
                >
                  امروز
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="ماه بعد"
              className="size-8 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] active:scale-95 inline-flex items-center justify-center transition-[background-color,border-color,color,transform] ds-focus-ring"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* 7-Column Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {JALALI_WEEKDAYS_SHORT.map((wd, idx) => (
              <div
                key={wd}
                className={cn(
                  'text-xs leading-[18px] font-medium py-1',
                  idx === 6
                    ? 'text-[var(--color-semantic-error-text)]'
                    : 'text-[var(--color-text-muted)]'
                )}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const selected = selectedDateIso === cell.isoDate;
              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => {
                    setSelectedDateIso(cell.isoDate);
                    if (!cell.isCurrentMonth) {
                      setViewYear(cell.jy);
                      setViewMonth(cell.jm);
                    }
                  }}
                  aria-label={`${toPersianDigits(cell.jd)} ${JALALI_MONTH_NAMES[cell.jm - 1]}`}
                  aria-pressed={selected}
                  className={cn(
                    'h-9 rounded-sm text-xs leading-[18px] tabular-fa flex items-center justify-center border active:scale-95 transition-[background-color,border-color,color,transform] ds-focus-ring',
                    selected
                      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-bold'
                      : cell.isToday
                      ? cn(
                          'bg-[var(--color-surface-card)] border-[var(--color-border-strong)] font-semibold',
                          cell.isHoliday
                            ? 'text-[var(--color-semantic-error-text)]'
                            : 'text-[var(--color-text-primary)]'
                        )
                      : cell.isCurrentMonth
                      ? cn(
                          'border-transparent hover:bg-[var(--color-surface-card)] hover:border-[var(--color-border-subtle)]',
                          cell.isHoliday
                            ? 'text-[var(--color-semantic-error-text)]'
                            : 'text-[var(--color-text-primary)]'
                        )
                      : 'border-transparent text-[var(--color-text-disabled)] hover:bg-[var(--color-surface-card-translucent)]'
                  )}
                >
                  {toPersianDigits(cell.jd)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Picker Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="jalali-picker-time"
              className="text-xs font-medium leading-[18px] text-[var(--color-text-secondary)] inline-flex items-center gap-1.5"
            >
              <Clock className="size-3.5" aria-hidden="true" />
              <span>ساعت انجام / یادآوری</span>
            </label>
            <input
              id="jalali-picker-time"
              type="time"
              dir="ltr"
              value={selectedTime ?? ''}
              onChange={(e) => {
                const val = e.target.value ? e.target.value : undefined;
                setSelectedTime(val);
                if (val && !selectedDateIso) {
                  selectShortcut(todayIso);
                }
              }}
              className="num-ltr h-8 px-2.5 rounded-sm border border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-xs text-[var(--color-text-primary)] ds-focus-ring"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TIME_PRESETS.map((preset) => {
              const active = selectedTime === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setSelectedTime(preset);
                    if (!selectedDateIso) {
                      selectShortcut(todayIso);
                    }
                  }}
                  className={cn(
                    'h-7 px-2.5 rounded-full border text-xs leading-[18px] tabular-fa transition-colors ds-focus-ring',
                    active
                      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-medium'
                      : 'bg-[var(--color-surface-nested)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  )}
                >
                  {toPersianDigits(preset)}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedTime(undefined)}
              className={cn(
                'h-7 px-2.5 rounded-full border text-xs leading-[18px] transition-colors ds-focus-ring',
                !selectedTime
                  ? 'ds-active-glass border-[var(--color-border-default)] text-[var(--color-text-primary)] font-medium'
                  : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              )}
            >
              بدون ساعت
            </button>
          </div>
        </div>

        {/* Live Selection Preview */}
        <div className="rounded-md px-3.5 py-2.5 bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-2 text-xs leading-[18px]">
          <span className="text-[var(--color-text-muted)] inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            <span>زمان انتخاب‌شده:</span>
          </span>
          <span className="font-semibold text-[var(--color-text-primary)] tabular-fa">
            {previewText ?? 'بدون تاریخ و ساعت'}
          </span>
        </div>
      </div>
    </Dialog>
  );
};
