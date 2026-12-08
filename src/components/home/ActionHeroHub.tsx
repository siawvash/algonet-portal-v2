import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookCheck,
  BookOpen,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  ListChecks,
  LogIn,
  Newspaper,
  Plus,
  Timer,
  Utensils,
  Video,
} from 'lucide-react';
import {
  CalendarEvent,
  MealOption,
  PortalNavId,
  UserPresenceStatus,
} from '../../types/portal';
import { PRESENCE_META } from '../../data/portalData';
import { formatMeetingRemaining, JALALI_MONTH_NAMES } from '../../utils/jalali';
import { formatHours, toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ServiceIcon } from '../ui/ServiceIcon';

import attendanceImg from '../../assets/home/attendance.jpg';
import mealImg from '../../assets/home/meal.jpg';
import meetingImg from '../../assets/home/meeting.jpg';
import newsImg from '../../assets/home/news.jpg';
import notificationsImg from '../../assets/home/notifications.jpg';
import worklogImg from '../../assets/home/worklog.jpg';

type ActionItemKey =
  | 'attendance'
  | 'meeting'
  | 'notifications'
  | 'worklog'
  | 'news'
  | 'meal';

const ACTION_IMAGES: Record<ActionItemKey, string> = {
  attendance: attendanceImg,
  meeting: meetingImg,
  notifications: notificationsImg,
  worklog: worklogImg,
  news: newsImg,
  meal: mealImg,
};

interface ActionHeroItem {
  key: ActionItemKey;
  priority: number;
  label: string;
  icon: React.ReactNode;
  queueTitle: string;
  badgeText: string;
  headline: string;
  detail: string;
  ctaLabel?: string;
  ctaIcon?: React.ReactNode;
  isUrgent?: boolean;
  onAction?: () => void;
}

export interface ActionHeroHubProps {
  greetingWord: string;
  firstName: string;
  now: Date;
  todayJalali: { jy: number; jm: number; jd: number };
  weekdayName: string;
  checkedIn: boolean;
  checkInTime: string | null;
  presence: UserPresenceStatus;
  onOpenCheckInModal: () => void;
  todayWorklogHours: number;
  onOpenQuickWorklog: () => void;
  upcomingMeeting?: CalendarEvent;
  meetingCountdown: ReturnType<typeof formatMeetingRemaining> | null;
  onJoinMeeting: (event: CalendarEvent) => void;
  selectedMeal: MealOption;
  onCycleMeal?: () => void;
  pendingSurveysCount: number;
  pendingPoliciesCount: number;
  unreadNotificationsCount: number;
  onNavigate: (nav: PortalNavId) => void;
  onNotify: (title: string, description?: string) => void;
}

export const ActionHeroHub: React.FC<ActionHeroHubProps> = ({
  greetingWord,
  firstName,
  now,
  todayJalali,
  weekdayName,
  checkedIn,
  checkInTime,
  presence,
  onOpenCheckInModal,
  todayWorklogHours,
  onOpenQuickWorklog,
  upcomingMeeting,
  meetingCountdown,
  onJoinMeeting,
  selectedMeal,
  pendingSurveysCount,
  pendingPoliciesCount,
  unreadNotificationsCount,
  onNavigate,
  onNotify,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [animTick, setAnimTick] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [newsModalOpen, setNewsModalOpen] = useState(false);

  const items = useMemo<ActionHeroItem[]>(() => {
    const workTargetHours = 8;
    const workPct = Math.min(100, Math.round((todayWorklogHours / workTargetHours) * 100));
    const remainingWork = Math.max(0, workTargetHours - todayWorklogHours);
    const isLiveMeeting = Boolean(meetingCountdown?.isLive);
    const isImminentMeeting = Boolean(meetingCountdown?.isImminent);
    const totalPendingNotices =
      pendingSurveysCount + pendingPoliciesCount + unreadNotificationsCount;

    const list: ActionHeroItem[] = [
      {
        key: 'attendance',
        priority: checkedIn ? 25 : 100,
        label: 'تردد امروز',
        icon: checkedIn ? (
          <CheckCircle2 className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <LogIn className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ),
        queueTitle: checkedIn ? `ورود ثبت شد · ${checkInTime}` : 'ورود ثبت نشده',
        badgeText: checkedIn ? 'حاضر · ثبت‌شده' : 'فوری · ورود ثبت نشده',
        headline: checkedIn
          ? `ورود شما در ساعت ${checkInTime} ثبت شد`
          : 'ثبت ورود روزانه هنوز انجام نشده است',
        detail: checkedIn
          ? `وضعیت فعلی: ${PRESENCE_META[presence].shortLabel} — آماده شروع یا پیگیری کارهای روز.`
          : `وضعیت فعلی: ${PRESENCE_META[presence].shortLabel} — برای ثبت کارکرد و نمایش حضور به همکاران، ورود امروز را ثبت کنید.`,
        ctaLabel: checkedIn ? 'گزارش تردد در پورتفولیو' : 'ثبت ورود امروز',
        ctaIcon: checkedIn ? (
          <BarChart3 className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <LogIn className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ),
        isUrgent: !checkedIn,
        onAction: checkedIn ? () => onNavigate('portfolio') : onOpenCheckInModal,
      },
      {
        key: 'meeting',
        priority: isLiveMeeting ? 98 : isImminentMeeting ? 95 : upcomingMeeting ? 85 : 30,
        label: 'جلسه بعدی',
        icon: <Video className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        queueTitle: upcomingMeeting
          ? `${upcomingMeeting.title} · ${upcomingMeeting.startTime}`
          : 'بدون جلسه فعال',
        badgeText: upcomingMeeting
          ? `${upcomingMeeting.startTime} · ${upcomingMeeting.room}`
          : 'تقویم آزاد',
        headline: upcomingMeeting ? upcomingMeeting.title : 'جلسه فعالی در پیش نیست',
        detail: upcomingMeeting
          ? isLiveMeeting
            ? `در حال برگزاری با ${upcomingMeeting.organizer} — برای ورود مستقیم به اتاق جلسه کلیک کنید.`
            : `برگزارکننده: ${upcomingMeeting.organizer}${
                meetingCountdown?.countdownClock
                  ? ` · ${meetingCountdown.countdownClock} مانده`
                  : ''
              }`
          : 'امروز جلسه برنامه‌ریزی‌شده‌ای ندارید و می‌توانید روی کارهای اصلی تمرکز کنید.',
        ctaLabel: upcomingMeeting?.isOnline ? 'ورود به جلسه (Meet)' : 'مشاهده تقویم',
        ctaIcon: upcomingMeeting?.isOnline ? (
          <Video className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <CalendarDays className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        ),
        onAction: upcomingMeeting?.isOnline
          ? () => onJoinMeeting(upcomingMeeting)
          : () => onNavigate('calendar'),
      },
      {
        key: 'notifications',
        priority:
          pendingSurveysCount + pendingPoliciesCount > 0
            ? 75
            : unreadNotificationsCount > 0
            ? 72
            : 20,
        label: 'اعلانات',
        icon: <Bell className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        queueTitle:
          pendingSurveysCount > 0 || pendingPoliciesCount > 0
            ? `${toPersianDigits(pendingSurveysCount)} نظرسنجی و ${toPersianDigits(
                pendingPoliciesCount
              )} آیین‌نامه`
            : `${toPersianDigits(unreadNotificationsCount)} اعلان خوانده‌نشده`,
        badgeText:
          totalPendingNotices > 0
            ? `${toPersianDigits(totalPendingNotices)} مورد در انتظار`
            : 'همه بررسی شده',
        headline:
          pendingSurveysCount > 0 || pendingPoliciesCount > 0
            ? 'موارد نیازمند بررسی و تأیید شما'
            : 'وضعیت اعلانات و مقررات سازمانی',
        detail: `${toPersianDigits(
          unreadNotificationsCount
        )} اعلان جدید، ${toPersianDigits(
          pendingSurveysCount
        )} نظرسنجی فعال و ${toPersianDigits(
          pendingPoliciesCount
        )} آیین‌نامه منتظر مطالعه و تأیید شما است.`,
        ctaLabel: pendingSurveysCount > 0 ? 'مشاهده نظرسنجی' : 'مرور قوانین و آیین‌نامه',
        ctaIcon:
          pendingSurveysCount > 0 ? (
            <ClipboardList className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <BookCheck className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ),
        onAction: () => onNavigate(pendingSurveysCount > 0 ? 'surveys' : 'policies'),
      },
      {
        key: 'worklog',
        priority: remainingWork > 0 ? 70 : 28,
        label: 'کارکرد امروز',
        icon: <Timer className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        queueTitle: `${formatHours(todayWorklogHours)} از ۰۸:۰۰ ساعت کارکرد`,
        badgeText: `${toPersianDigits(workPct)}٪ هدف روزانه`,
        headline:
          remainingWork > 0
            ? `${formatHours(todayWorklogHours)} کارکرد ثبت شده · ${formatHours(
                remainingWork
              )} مانده`
            : 'هدف ۸ ساعته کارکرد امروز تکمیل شد',
        detail:
          remainingWork > 0
            ? 'ثبت سریع کارکرد پروژه‌ای از همین بخش بدون نیاز به خروج از صفحه اصلی.'
            : 'ساعات امروز شما به صورت کامل در تایم‌شیت ثبت شده است.',
        ctaLabel: 'ثبت کارکرد',
        ctaIcon: <Plus className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        onAction: onOpenQuickWorklog,
      },
      {
        key: 'news',
        priority: 60,
        label: 'اخبار سازمان',
        icon: <Newspaper className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        queueTitle: 'ارتقای رجیستری Nexus',
        badgeText: 'اطلاعیه جدید',
        headline: 'ارتقای رجیستری Docker و افزایش سرعت کش در سرویس Nexus',
        detail:
          'نشست دمو اسپرینت زمستان نیز پنج‌شنبه ساعت ۱۴:۰۰ در سالن اصلی برگزار می‌شود.',
        ctaLabel: 'خواندن خبر',
        ctaIcon: <BookOpen className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        onAction: () => setNewsModalOpen(true),
      },
      {
        key: 'meal',
        priority: 50,
        label: 'غذای امروز',
        icon: <Utensils className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />,
        queueTitle: selectedMeal.name,
        badgeText: `سرو ${selectedMeal.servingTime} · ${selectedMeal.category}`,
        headline: `منوی امروز: ${selectedMeal.name}`,
        detail: `به همراه ${selectedMeal.side} — ثبت‌شده در سامانه تغذیه الگوتریا.`,
      },
    ];

    return list.sort((a, b) => b.priority - a.priority);
  }, [
    checkedIn,
    checkInTime,
    presence,
    upcomingMeeting,
    meetingCountdown,
    pendingSurveysCount,
    pendingPoliciesCount,
    unreadNotificationsCount,
    todayWorklogHours,
    selectedMeal,
    onNavigate,
    onOpenCheckInModal,
    onJoinMeeting,
    onOpenQuickWorklog,
  ]);

  const safeIndex = items.length > 0 ? activeIndex % items.length : 0;
  const activeItem = items[safeIndex] ?? items[0];

  const selectIndex = (idx: number) => {
    setActiveIndex(idx);
    setAnimTick((t) => t + 1);
  };

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (hovered || newsModalOpen || prefersReducedMotion || items.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % items.length);
      setAnimTick((t) => t + 1);
    }, 9000);

    return () => window.clearInterval(timer);
  }, [activeIndex, hovered, newsModalOpen, items.length]);

  const clockStr = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  return (
    <section className="flex-1 min-w-0 lg:h-full" aria-label="اکشن و اخبار اولویت‌دار">
      <div
        className="ds-action-hero-card w-full h-full min-h-[380px] lg:min-h-0 flex flex-col lg:flex-row"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {items.map((item) => {
          const isCurrent = item.key === activeItem.key;
          return (
            <img
              key={item.key}
              src={ACTION_IMAGES[item.key]}
              alt={isCurrent ? item.label : ''}
              aria-hidden={!isCurrent}
              className={cn('ds-hero-bg-layer select-none', isCurrent && 'is-active')}
            />
          );
        })}

        <div className="ds-hero-scrim" aria-hidden="true" />

        {/* Right Main Stage inside Unified Hero Box */}
        <div className="relative z-[2] flex-1 min-w-0 h-full flex flex-col justify-between">
          {/* Compact Top Header Strip */}
          <div className="hero-top-bar relative z-[2] px-3.5 py-3 xl:px-[18px] xl:py-3.5 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="ds-hero-greeting-pill shrink-0">
                <span className="text-xs xl:text-sm font-bold whitespace-nowrap">
                  {greetingWord}، {firstName}
                </span>
                <span
                  aria-hidden="true"
                  className="w-px h-3 shrink-0"
                  style={{ background: 'var(--hero-divider)' }}
                />
                <span
                  className="tabular-fa text-xs whitespace-nowrap inline-flex items-center gap-1"
                  style={{ color: 'var(--hero-fg-muted)' }}
                >
                  <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="hero-date-weekday">{weekdayName} </span>
                  {toPersianDigits(todayJalali.jd)}{' '}
                  {JALALI_MONTH_NAMES[todayJalali.jm - 1]}
                  <span className="hero-date-year"> {toPersianDigits(todayJalali.jy)}</span>
                </span>
              </div>
              <span
                id="live-clock"
                className="num-ltr ds-hero-clock-pill inline-flex items-center gap-1.5"
              >
                <Clock className="size-3.5 shrink-0 opacity-80" aria-hidden="true" />
                <span>{clockStr}</span>
              </span>
            </div>

            <div className="shrink-0">
              <span className="tabular-fa ds-hero-counter-pill">
                {toPersianDigits(safeIndex + 1)} از {toPersianDigits(items.length)}
              </span>
            </div>
          </div>

          {/* Bottom-Anchored Title, Summary & Primary CTA over Gradient Scrim */}
          <div className="hero-bottom-content relative z-[2] mt-auto p-4 sm:p-5">
            <div
              key={`${activeItem.key}-${animTick}`}
              className={cn(
                'w-full flex flex-wrap sm:flex-nowrap items-end justify-between gap-4',
                animTick > 0 && 'ds-ticker-stage-anim'
              )}
            >
              <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-sm font-bold inline-flex items-center gap-2"
                    style={{
                      color: 'var(--hero-fg)',
                      textShadow: 'var(--hero-text-shadow)',
                    }}
                  >
                    <span
                      className="size-7 rounded-sm shrink-0 inline-flex items-center justify-center backdrop-blur-md"
                      style={{
                        background: 'var(--hero-badge-bg)',
                        border: '1px solid var(--hero-badge-border)',
                        color: 'var(--hero-fg)',
                      }}
                    >
                      {activeItem.icon}
                    </span>
                    <span>{activeItem.label}</span>
                  </span>
                  <span
                    className="tabular-fa h-[22px] px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-md"
                    style={{
                      background: 'var(--hero-badge-bg)',
                      border: '1px solid var(--hero-badge-border)',
                      color: 'var(--hero-badge-fg)',
                    }}
                  >
                    {activeItem.isUrgent && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-[var(--color-accent-secondary-solid)] shrink-0"
                      />
                    )}
                    <span>{activeItem.badgeText}</span>
                  </span>
                </div>
                <h3
                  className="m-0 text-lg sm:text-xl font-extrabold leading-[28px]"
                  style={{
                    color: 'var(--hero-fg)',
                    textShadow: 'var(--hero-text-shadow)',
                  }}
                >
                  {activeItem.headline}
                </h3>
                <p
                  className="m-0 text-sm leading-[21px] line-clamp-2"
                  style={{
                    color: 'var(--hero-fg-muted)',
                    textShadow: 'var(--hero-text-shadow)',
                  }}
                >
                  {activeItem.detail}
                </p>
              </div>

              {activeItem.ctaLabel && activeItem.onAction && (
                <div className="shrink-0">
                  <button
                    type="button"
                    className="ds-hero-cta-btn ds-focus-ring"
                    onClick={activeItem.onAction}
                  >
                    {activeItem.ctaIcon}
                    <span>{activeItem.ctaLabel}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Left Floating Stack of 6 Action / News Cards directly over Hero Photo */}
        <div
          id="action-queue"
          className="ds-hero-queue-rail relative z-[2] w-full lg:w-[234px] xl:w-[244px] lg:h-full shrink-0 p-2.5 grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-col gap-1.5"
          aria-label="فهرست اخبار و اقدامات"
        >
          {items.map((item, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => selectIndex(idx)}
                className={cn(
                  'ds-hero-queue-card ds-focus-ring',
                  isCurrent && 'is-active'
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-8 max-[1360px]:size-7 rounded-sm shrink-0 inline-flex items-center justify-center border transition-colors"
                  style={
                    isCurrent
                      ? {
                          background: 'var(--hero-cta-bg)',
                          color: 'var(--hero-cta-fg)',
                          borderColor: 'transparent',
                        }
                      : {
                          background: 'var(--hero-badge-bg)',
                          color: 'var(--hero-queue-fg)',
                          borderColor: 'var(--hero-badge-border)',
                        }
                  }
                >
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <span
                      className="text-xs font-medium whitespace-nowrap truncate"
                      style={{ color: 'var(--hero-queue-muted)' }}
                    >
                      {item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-[7px] rounded-full shrink-0"
                      style={{
                        background: item.isUrgent
                          ? 'var(--color-accent-secondary-solid)'
                          : isCurrent
                          ? 'var(--hero-cta-bg)'
                          : 'var(--hero-queue-dot)',
                      }}
                    />
                  </div>
                  <span
                    className={cn(
                      'tabular-fa text-xs truncate w-full block',
                      isCurrent ? 'font-bold' : 'font-semibold'
                    )}
                    style={{ color: 'var(--hero-queue-fg)' }}
                  >
                    {item.queueTitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Organization News Reader Modal */}
      <Dialog
        open={newsModalOpen}
        onClose={() => setNewsModalOpen(false)}
        mobileSheet
        maxWidthClass="md:max-w-[660px]"
        title="ارتقای رجیستری Docker و افزایش سرعت کش در سرویس Nexus"
        description="اخبار سازمان · تیم مهندسی پلتفرم و زیرساخت"
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button variant="outline" onClick={() => setNewsModalOpen(false)}>
              بستن
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onNotify('انتقال به سرویس Nexus', 'رجیستری Nexus در پنجره جدید باز شد.');
                window.open('https://nexus.algonet.ir', '_blank', 'noopener,noreferrer');
                setNewsModalOpen(false);
              }}
            >
              <span>ورود به Nexus</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-right">
          <img
            src={newsImg}
            alt="ارتقای رجیستری Docker و افزایش سرعت کش در سرویس Nexus"
            className="h-[185px] w-full object-cover rounded-md border border-[var(--color-border-subtle)]"
          />

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)]">
            <span className="inline-flex items-center gap-1.5 tabular-fa">
              <Calendar className="size-3.5" aria-hidden="true" />
              <span>۱۵ آذر ۱۴۰۵</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-fa">
              <Clock className="size-3.5" aria-hidden="true" />
              <span>۲ دقیقه مطالعه</span>
            </span>
            <span className="h-[22px] px-2.5 rounded-full bg-[var(--color-semantic-info-bg)] border border-[var(--color-semantic-info-border)] text-[var(--color-semantic-info)] font-semibold inline-flex items-center gap-1.5">
              <ServiceIcon iconKey="nexus" className="size-3.5" />
              <span>اطلاعیه فنی و زیرساخت</span>
            </span>
          </div>

          <p className="text-sm leading-[24px] text-[var(--color-text-secondary)]">
            نسخه جدید رجیستری Docker و مخزن پکیج‌های Nexus (نسخه ۳.۷۴) با لایه کش محلی پرسرعت و توزیع چندگره‌ای بدون هیچ‌گونه قطعی سرویس به بهره‌برداری رسید. از این پس دریافت ایمیج‌های پایه و وابستگی‌های CI/CD با سرعت تا ۳ برابر بیشتر انجام می‌شود.
          </p>

          <div className="rounded-md p-4 bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-2">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
              <ListChecks className="size-4 shrink-0" aria-hidden="true" />
              <span>نکات کلیدی این ارتقا</span>
            </h3>
            <ul className="list-disc ps-5 space-y-1.5 text-sm leading-[21px] text-[var(--color-text-secondary)]">
              <li>افزایش چشمگیر سرعت pull و push در پایپ‌لاین‌های GitLab CI و محیط DevSlot.</li>
              <li>پشتیبانی کامل از احراز هویت یکپارچه سازمانی (SSO) بدون نیاز به تمدید دستی توکن.</li>
              <li>پاک‌سازی هوشمند ایمیج‌های قدیمی و بهبود پایش فضای ذخیره‌سازی خوشه‌ها.</li>
            </ul>
          </div>

          <div className="rounded-md p-3.5 border border-[var(--color-border-default)] bg-[var(--color-surface-card)] space-y-1">
            <div className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
              <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
              <span>نشست دمو اسپرینت زمستان</span>
            </div>
            <p className="text-xs leading-[20px] text-[var(--color-text-muted)]">
              مرور دستاوردهای تیم‌های پلتفرم، داده و هوش مصنوعی و ارائه زنده قابلیت‌های جدید پورتال پنج‌شنبه ساعت ۱۴:۰۰ در سالن اصلی برگزار می‌شود.
            </p>
          </div>
        </div>
      </Dialog>
    </section>
  );
};
