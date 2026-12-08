import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Sparkles,
  Star,
} from 'lucide-react';
import { SurveyItem, SurveyQuestion } from '../types/portal';
import { toPersianDigits } from '../utils/formatters';
import { cn } from '../utils/cn';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Textarea } from '../components/ui/FormControls';

interface SurveysViewProps {
  surveys: SurveyItem[];
  onCompleteSurvey: (id: string) => void;
}

const OPTION_LETTERS = ['الف', 'ب', 'ج', 'د', 'هـ', 'و'] as const;
const RATING_LABELS = ['', 'خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'عالی'] as const;

type AnswerValue = number | string | string[] | undefined;

export const SurveysView: React.FC<SurveysViewProps> = ({
  surveys,
  onCompleteSurvey,
}) => {
  const [activeSurveyId, setActiveSurveyId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [stepError, setStepError] = useState<string | null>(null);
  const [justSubmittedSurveyId, setJustSubmittedSurveyId] = useState<string | null>(null);

  const activeSurvey = useMemo(
    () => surveys.find((s) => s.id === activeSurveyId) ?? null,
    [surveys, activeSurveyId]
  );

  const startSurvey = (survey: SurveyItem) => {
    setActiveSurveyId(survey.id);
    setStepIndex(0);
    setAnswers({});
    setStepError(null);
    setJustSubmittedSurveyId(null);
  };

  const exitSurvey = () => {
    setActiveSurveyId(null);
    setStepIndex(0);
    setStepError(null);
    setJustSubmittedSurveyId(null);
  };

  const isQuestionAnswered = (q: SurveyQuestion, val: AnswerValue): boolean => {
    if (q.type === 'rating' || q.type === 'nps') return typeof val === 'number';
    if (q.type === 'single') return typeof val === 'string' && val.length > 0;
    if (q.type === 'multi') return Array.isArray(val) && val.length > 0;
    if (q.type === 'text') return typeof val === 'string' && val.trim().length > 0;
    return false;
  };

  const handleNextOrSubmit = () => {
    if (!activeSurvey) return;
    const currentQ = activeSurvey.questions[stepIndex];
    if (!currentQ) return;

    if (currentQ.required && !isQuestionAnswered(currentQ, answers[currentQ.id])) {
      setStepError('لطفاً پیش از ادامه به این پرسش پاسخ دهید.');
      return;
    }

    setStepError(null);
    if (stepIndex < activeSurvey.questions.length - 1) {
      setStepIndex((i) => i + 1);
      return;
    }

    onCompleteSurvey(activeSurvey.id);
    setJustSubmittedSurveyId(activeSurvey.id);
  };

  // --- Porsline-style Interactive Survey Runner ---
  if (activeSurvey) {
    if (justSubmittedSurveyId === activeSurvey.id) {
      return (
        <div className="max-w-2xl mx-auto py-8 ds-animate-enter">
          <Card className="p-8 text-center space-y-5">
            <div className="size-16 rounded-full mx-auto bg-[var(--color-semantic-success-bg)] border border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)] flex items-center justify-center ds-check-pop">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <Badge variant="success">ثبت نهایی انجام شد</Badge>
              <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
                سپاس از مشارکت شما!
              </h2>
              <p className="text-sm leading-[22px] text-[var(--color-text-secondary)]">
                پاسخ‌های شما برای «{activeSurvey.title}» با موفقیت ثبت گردید و در تحلیل واحد{' '}
                {activeSurvey.department} لحاظ می‌شود.
              </p>
            </div>
            <div className="pt-2 flex justify-center">
              <Button
                variant="primary"
                icon={<ArrowRight className="size-4" aria-hidden="true" />}
                onClick={exitSurvey}
              >
                بازگشت به لیست نظرسنجی‌ها
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    const totalQ = activeSurvey.questions.length;
    const currentQ = activeSurvey.questions[stepIndex];
    const progressPct = Math.round(((stepIndex + 1) / Math.max(1, totalQ)) * 100);
    const currentVal = currentQ ? answers[currentQ.id] : undefined;

    return (
      <div className="max-w-3xl mx-auto space-y-5 ds-animate-enter">
        {/* Top Runner Header & Progress Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowRight className="size-4" aria-hidden="true" />}
            onClick={exitSurvey}
          >
            بازگشت به نظرسنجی‌ها
          </Button>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] tabular-fa">
            <span>
              پرسش {toPersianDigits(stepIndex + 1)} از {toPersianDigits(totalQ)}
            </span>
            <span>·</span>
            <span>{toPersianDigits(progressPct)}٪</span>
          </div>
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3 pb-4 border-b border-[var(--color-border-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="neutral">{activeSurvey.department}</Badge>
              <span className="text-xs text-[var(--color-text-muted)] tabular-fa">
                {activeSurvey.title}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--color-progress-track)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--color-brand-primary)] transition-[width] duration-300 ease-out ds-progress-shimmer"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {currentQ && (
            <div key={currentQ.id} className="space-y-5 ds-cascade-item">
              <div className="space-y-1.5">
                <div className="flex items-start gap-2">
                  <span className="size-7 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-default)] text-xs font-bold text-[var(--color-text-primary)] flex items-center justify-center shrink-0 tabular-fa">
                    {toPersianDigits(stepIndex + 1)}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold leading-[27px] text-[var(--color-text-primary)]">
                      {currentQ.title}
                      {currentQ.required && (
                        <span className="text-[var(--color-semantic-error)] ms-1">*</span>
                      )}
                    </h3>
                    {currentQ.subtitle && (
                      <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                        {currentQ.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Rating (1..5 Stars) */}
              {currentQ.type === 'rating' && (
                <div className="p-5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex flex-col items-center gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3.5">
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const active = typeof currentVal === 'number' && starVal <= currentVal;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [currentQ.id]: starVal }));
                            setStepError(null);
                          }}
                          aria-label={`امتیاز ${toPersianDigits(starVal)} از ۵`}
                          className={cn(
                            'size-12 rounded-md border flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 active:scale-90 ds-focus-ring',
                            active
                              ? 'ds-active-glass border-[var(--color-border-strong)] text-[var(--color-semantic-favorite)] shadow-xs'
                              : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)] hover:border-[var(--color-border-default)] hover:text-[var(--color-semantic-favorite)]'
                          )}
                        >
                          <Star
                            className={cn('size-6', active && 'fill-current ds-star-pop')}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs font-semibold text-[var(--color-text-secondary)] h-5">
                    {typeof currentVal === 'number'
                      ? `${toPersianDigits(currentVal)} از ۵ · ${RATING_LABELS[currentVal]}`
                      : 'یک امتیاز انتخاب کنید'}
                  </p>
                </div>
              )}

              {/* NPS (0..10 Scale) */}
              {currentQ.type === 'nps' && (
                <div className="space-y-3">
                  <div dir="ltr" className="grid grid-cols-6 sm:grid-cols-11 gap-2">
                    {Array.from({ length: 11 }, (_, n) => {
                      const selected = currentVal === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [currentQ.id]: n }));
                            setStepError(null);
                          }}
                          className={cn(
                            'h-11 rounded-md border text-sm font-bold tabular-fa transition-[background-color,border-color,color,transform] active:scale-95 ds-focus-ring',
                            selected
                              ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent shadow-sm'
                              : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-nested)]'
                          )}
                        >
                          {toPersianDigits(n)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                    <span>۰ · اصلاً راضی نیستم / پیشنهاد نمی‌کنم</span>
                    <span>۱۰ · کاملاً راضی و پیشنهادی</span>
                  </div>
                </div>
              )}

              {/* Single Choice (Porsline Keycap Options) */}
              {currentQ.type === 'single' && currentQ.options && (
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const selected = currentVal === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [currentQ.id]: opt }));
                          setStepError(null);
                        }}
                        className={cn(
                          'w-full p-3.5 rounded-md border flex items-center justify-between gap-3 text-start transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.99] ds-focus-ring',
                          selected
                            ? 'ds-active-glass border-[var(--color-border-strong)] text-[var(--color-text-primary)] font-semibold'
                            : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-default)] hover:text-[var(--color-text-primary)]'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'size-7 rounded-sm border text-xs font-bold flex items-center justify-center shrink-0',
                              selected
                                ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent'
                                : 'bg-[var(--color-surface-nested)] border-[var(--color-border-subtle)] text-[var(--color-text-muted)]'
                            )}
                          >
                            {OPTION_LETTERS[idx] ?? toPersianDigits(idx + 1)}
                          </span>
                          <span className="text-sm leading-[21px]">{opt}</span>
                        </div>
                        {selected && (
                          <CheckCircle2
                            className="size-4 text-[var(--color-brand-primary)] shrink-0 ds-check-pop"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Multi Choice */}
              {currentQ.type === 'multi' && currentQ.options && (
                <div className="space-y-2.5">
                  {currentQ.options.map((opt) => {
                    const selectedList = Array.isArray(currentVal) ? currentVal : [];
                    const selected = selectedList.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          const next = selected
                            ? selectedList.filter((item) => item !== opt)
                            : [...selectedList, opt];
                          setAnswers((prev) => ({ ...prev, [currentQ.id]: next }));
                          setStepError(null);
                        }}
                        className={cn(
                          'w-full p-3.5 rounded-md border flex items-center gap-3 text-start transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.99] ds-focus-ring',
                          selected
                            ? 'ds-active-glass border-[var(--color-border-strong)] text-[var(--color-text-primary)] font-semibold'
                            : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-default)] hover:text-[var(--color-text-primary)]'
                        )}
                      >
                        <span
                          className={cn(
                            'size-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors',
                            selected
                              ? 'bg-[var(--color-brand-primary)] border-transparent text-[var(--color-text-on-accent)] ds-check-pop'
                              : 'bg-[var(--color-surface-nested)] border-[var(--color-border-strong)]'
                          )}
                        >
                          {selected && <Check className="size-3.5" aria-hidden="true" />}
                        </span>
                        <span className="text-sm leading-[21px]">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Open Text */}
              {currentQ.type === 'text' && (
                <Textarea
                  value={typeof currentVal === 'string' ? currentVal : ''}
                  onChange={(e) => {
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }));
                    if (stepError) setStepError(null);
                  }}
                  placeholder={currentQ.placeholder ?? 'پاسخ خود را اینجا بنویسید...'}
                  className="min-h-[120px]"
                />
              )}

              {stepError && (
                <p className="text-xs font-medium text-[var(--color-semantic-error-text)] flex items-center gap-1.5">
                  <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{stepError}</span>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--color-border-subtle)]">
            <Button
              variant="outline"
              size="sm"
              disabled={stepIndex === 0}
              icon={<ArrowRight className="size-3.5" aria-hidden="true" />}
              onClick={() => {
                setStepError(null);
                setStepIndex((i) => Math.max(0, i - 1));
              }}
            >
              پرسش قبلی
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={
                stepIndex === totalQ - 1 ? (
                  <Sparkles className="size-3.5" aria-hidden="true" />
                ) : (
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                )
              }
              onClick={handleNextOrSubmit}
            >
              {stepIndex === totalQ - 1 ? 'ثبت نهایی نظرسنجی' : 'پرسش بعدی'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // --- Surveys Overview Grid ---
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
          نظرسنجی‌های سازمانی
        </h2>
        <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
          پرسش‌نامه‌های تعاملی بهبود ابزارها، زیرساخت توسعه و خدمات رفاهی الگونت
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {surveys.map((survey) => (
          <Card key={survey.id} className="flex flex-col justify-between">
            <CardHeader className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="neutral">{survey.department}</Badge>
                {survey.completed ? (
                  <Badge variant="success" icon={<CheckCircle2 className="size-3" aria-hidden="true" />}>
                    تکمیل‌شده
                  </Badge>
                ) : (
                  <Badge variant="warning" icon={<Clock className="size-3" aria-hidden="true" />}>
                    در انتظار پاسخ
                  </Badge>
                )}
              </div>
              <CardTitle className="text-lg leading-[26px]">{survey.title}</CardTitle>
              <CardDescription>{survey.description}</CardDescription>
            </CardHeader>

            <CardContent className="flex flex-wrap items-center justify-between gap-3 text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <ClipboardList className="size-3.5" aria-hidden="true" />
                  {toPersianDigits(survey.questions.length)} پرسش
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden="true" />
                  حدود {toPersianDigits(survey.estimatedMinutes)} دقیقه
                </span>
              </div>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                <span>مهلت: {survey.deadline}</span>
              </span>
            </CardContent>

            <CardFooter>
              {survey.completed ? (
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-semantic-success)]">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>پاسخ شما ثبت شده است</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="mini"
                    icon={<Eye className="size-3.5" aria-hidden="true" />}
                    onClick={() => startSurvey(survey)}
                  >
                    مرور سوالات
                  </Button>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ArrowLeft className="size-3.5" aria-hidden="true" />}
                  className="w-full"
                  onClick={() => startSurvey(survey)}
                >
                  شروع نظرسنجی
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};
