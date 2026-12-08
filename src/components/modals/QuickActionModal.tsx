import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CalendarDays, Check, CheckCircle2, Clock } from 'lucide-react';
import { PortalProject, WorkLogEntry } from '../../types/portal';
import {
  addDaysToIso,
  dateToIso,
  formatJalaliSlash,
  getJalaliFromDate,
  getTodayJalali,
  isoToDate,
  parseJalaliString,
} from '../../utils/jalali';
import { toAsciiDigits, toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/FormControls';

interface QuickActionModalProps {
  open: boolean;
  onClose: () => void;
  memberProjects: PortalProject[];
  onSubmitWorklog: (entry: Omit<WorkLogEntry, 'id' | 'createdAtLabel'>) => void;
}

type WorklogErrors = Partial<
  Record<'projectTitle' | 'hours' | 'jalaliDate' | 'description', string>
>;

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  open,
  onClose,
  memberProjects,
  onSubmitWorklog,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const [projectTitle, setProjectTitle] = useState('');
  const [hours, setHours] = useState('2.5');
  const [jalaliDate, setJalaliDate] = useState(() => formatJalaliSlash(getTodayJalali()));
  const [workDesc, setWorkDesc] = useState('');
  const [workErrors, setWorkErrors] = useState<WorklogErrors>({});
  const [workTouched, setWorkTouched] = useState<Record<string, boolean>>({});

  const wlProjectRef = useRef<HTMLSelectElement>(null);
  const wlHoursRef = useRef<HTMLInputElement>(null);
  const wlDateRef = useRef<HTMLInputElement>(null);
  const wlDescRef = useRef<HTMLTextAreaElement>(null);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (open) {
      setSubmitting(false);
      setSuccessMessage(null);
      setServerError(null);
      setWorkErrors({});
      setWorkTouched({});
      if (
        memberProjects.length > 0 &&
        (!projectTitle || !memberProjects.some((p) => p.title === projectTitle))
      ) {
        setProjectTitle(memberProjects[0].title);
      }
      setJalaliDate(formatJalaliSlash(getTodayJalali()));
    }
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [open, memberProjects]);

  const validateWorklog = (
    values = { projectTitle, hours, jalaliDate, description: workDesc }
  ): WorklogErrors => {
    const errs: WorklogErrors = {};
    if (values.projectTitle.trim().length < 3) {
      errs.projectTitle = 'لطفاً یکی از پروژه‌های عضو را انتخاب کنید.';
    }
    const parsedHours = Number(toAsciiDigits(values.hours.trim()));
    if (Number.isNaN(parsedHours) || parsedHours < 0.5 || parsedHours > 16) {
      errs.hours = 'ساعت کارکرد باید عددی بین ۰.۵ تا ۱۶ ساعت باشد.';
    }
    if (!parseJalaliString(values.jalaliDate)) {
      errs.jalaliDate = 'تاریخ جلالی معتبر با فرمت ۱۴۰۵/۰۹/۰۹ وارد کنید.';
    }
    if (values.description.trim().length < 5) {
      errs.description = 'توضیحات باید حداقل ۵ کاراکتر باشد.';
    }
    return errs;
  };

  const handleWorklogBlur = (field: keyof WorklogErrors) => {
    setWorkTouched((prev) => ({ ...prev, [field]: true }));
    setWorkErrors(validateWorklog());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || successMessage) return;
    setServerError(null);

    const errs = validateWorklog();
    setWorkErrors(errs);
    setWorkTouched({
      projectTitle: true,
      hours: true,
      jalaliDate: true,
      description: true,
    });

    if (Object.keys(errs).length > 0) {
      if (errs.projectTitle) wlProjectRef.current?.focus();
      else if (errs.jalaliDate) wlDateRef.current?.focus();
      else if (errs.hours) wlHoursRef.current?.focus();
      else if (errs.description) wlDescRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const t1 = window.setTimeout(() => {
      setSubmitting(false);
      if (workDesc.toLowerCase().includes('error')) {
        setServerError(
          'ارتباط با سرور تایم‌شیت موقتاً با خطا مواجه شد. اطلاعات واردشده حفظ شده‌اند؛ لطفاً دوباره تلاش کنید.'
        );
        return;
      }

      const parsedHours = Number(toAsciiDigits(hours.trim()));
      onSubmitWorklog({
        projectTitle: projectTitle.trim(),
        hours: parsedHours,
        jalaliDate: toPersianDigits(toAsciiDigits(jalaliDate.trim())),
        description: workDesc.trim(),
      });

      setSuccessMessage('ساعت کارکرد با موفقیت ثبت و به پورتفولیو اضافه شد.');
      const t2 = window.setTimeout(() => {
        setWorkDesc('');
        onClose();
      }, 1200);
      timersRef.current.push(t2);
    }, 450);
    timersRef.current.push(t1);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      mobileSheet
      title="ثبت کارکرد روزانه"
      description="انتخاب پروژه، تاریخ، مدت زمان صرف‌شده و توضیحات فعالیت"
    >
      {successMessage ? (
        <div className="py-10 flex flex-col items-center text-center gap-3">
          <div className="size-12 rounded-full bg-[var(--color-semantic-success-bg)] border border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)] flex items-center justify-center ds-check-pop">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[var(--color-text-primary)]">
            {successMessage}
          </p>
          <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
            این پنجره تا لحظاتی دیگر به‌صورت خودکار بسته می‌شود...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-md bg-[var(--color-semantic-error-bg)] border border-[var(--color-semantic-error-border)] text-sm leading-[21px] text-[var(--color-semantic-error-text)]"
            >
              <AlertCircle
                className="size-4 mt-0.5 shrink-0 text-[var(--color-semantic-error)]"
                aria-hidden="true"
              />
              <span>{serverError}</span>
            </div>
          )}

          {/* 1. انتخاب پروژه */}
          <Field
            id="wl-project"
            label="انتخاب پروژه"
            required
            error={workTouched.projectTitle ? workErrors.projectTitle : undefined}
          >
            <Select
              ref={wlProjectRef}
              id="wl-project"
              value={projectTitle}
              onChange={(e) => {
                const nextProj = e.target.value;
                setProjectTitle(nextProj);
                if (workTouched.projectTitle) {
                  setWorkErrors(
                    validateWorklog({
                      projectTitle: nextProj,
                      hours,
                      jalaliDate,
                      description: workDesc,
                    })
                  );
                }
              }}
              onBlur={() => handleWorklogBlur('projectTitle')}
              error={Boolean(workTouched.projectTitle && workErrors.projectTitle)}
            >
              {memberProjects.length === 0 ? (
                <option value="">پروژه‌ای یافت نشد</option>
              ) : (
                memberProjects.map((p) => (
                  <option key={p.id} value={p.title}>
                    {p.title} ({p.code})
                  </option>
                ))
              )}
            </Select>
          </Field>

          {/* 2. تاریخ (پیش‌فرض امروز) + 3. زمان صرف‌شده */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="wl-date"
              label="تاریخ"
              required
              error={workTouched.jalaliDate ? workErrors.jalaliDate : undefined}
              headerExtra={
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setJalaliDate(formatJalaliSlash(getTodayJalali()))}
                    className="h-7 max-md:min-h-[36px] px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] ds-focus-ring"
                  >
                    امروز
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const yesterdayIso = addDaysToIso(dateToIso(new Date()), -1);
                      setJalaliDate(
                        formatJalaliSlash(getJalaliFromDate(isoToDate(yesterdayIso)))
                      );
                    }}
                    className="h-7 max-md:min-h-[36px] px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] ds-focus-ring"
                  >
                    دیروز
                  </button>
                </div>
              }
            >
              <Input
                ref={wlDateRef}
                id="wl-date"
                dir="ltr"
                className="num-ltr text-start"
                startIcon={<CalendarDays className="size-4" aria-hidden="true" />}
                value={jalaliDate}
                onChange={(e) => {
                  setJalaliDate(e.target.value);
                  if (workTouched.jalaliDate) {
                    setWorkErrors(
                      validateWorklog({
                        projectTitle,
                        hours,
                        jalaliDate: e.target.value,
                        description: workDesc,
                      })
                    );
                  }
                }}
                onBlur={() => handleWorklogBlur('jalaliDate')}
                error={Boolean(workTouched.jalaliDate && workErrors.jalaliDate)}
                placeholder="1405/09/09"
              />
            </Field>

            <Field
              id="wl-hours"
              label="زمان صرف‌شده (ساعت)"
              required
              error={workTouched.hours ? workErrors.hours : undefined}
              helperText="از ۰.۵ تا ۱۶ ساعت"
            >
              <Input
                ref={wlHoursRef}
                id="wl-hours"
                dir="ltr"
                className="num-ltr text-start"
                startIcon={<Clock className="size-4" aria-hidden="true" />}
                value={hours}
                onChange={(e) => {
                  setHours(e.target.value);
                  if (workTouched.hours) {
                    setWorkErrors(
                      validateWorklog({
                        projectTitle,
                        hours: e.target.value,
                        jalaliDate,
                        description: workDesc,
                      })
                    );
                  }
                }}
                onBlur={() => handleWorklogBlur('hours')}
                error={Boolean(workTouched.hours && workErrors.hours)}
                placeholder="2.5"
              />
              <div className="grid grid-cols-6 gap-1 pt-1">
                {(['0.5', '1', '2', '3', '4', '8'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setHours(preset);
                      setWorkTouched((prev) => ({ ...prev, hours: true }));
                      setWorkErrors(
                        validateWorklog({
                          projectTitle,
                          hours: preset,
                          jalaliDate,
                          description: workDesc,
                        })
                      );
                    }}
                    className={cn(
                      'h-7 max-md:min-h-[36px] px-1 rounded-full border text-xs tabular-fa inline-flex items-center justify-center whitespace-nowrap transition-colors ds-focus-ring',
                      toAsciiDigits(hours.trim()) === preset
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent'
                        : 'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)]'
                    )}
                  >
                    {toPersianDigits(preset)} س
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {/* 4. توضیحات */}
          <Field
            id="wl-desc"
            label="توضیحات"
            required
            error={workTouched.description ? workErrors.description : undefined}
            headerExtra={
              <span className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
                {toPersianDigits(workDesc.trim().length)} / {toPersianDigits(300)} کاراکتر
              </span>
            }
          >
            <Textarea
              ref={wlDescRef}
              id="wl-desc"
              maxLength={300}
              value={workDesc}
              onChange={(e) => {
                setWorkDesc(e.target.value);
                if (workTouched.description) {
                  setWorkErrors(
                    validateWorklog({
                      projectTitle,
                      hours,
                      jalaliDate,
                      description: e.target.value,
                    })
                  );
                }
              }}
              onBlur={() => handleWorklogBlur('description')}
              error={Boolean(workTouched.description && workErrors.description)}
              placeholder="توضیح مختصر درباره فعالیت یا خروجی انجام‌شده بنویسید..."
            />
          </Field>

          {/* 5. تأیید */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={<Check className="size-4" aria-hidden="true" />}
              loading={submitting}
            >
              تأیید و ثبت کارکرد
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
