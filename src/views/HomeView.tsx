import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronUp,
  Clock,
  ExternalLink,
  LayoutGrid,
  Lock,
  LogIn,
  Send,
  ShieldAlert,
  Star,
} from 'lucide-react';
import {
  CalendarEvent,
  MealOption,
  PersonalTask,
  PortalNavId,
  PortalService,
  ServiceCategoryId,
  ToastMessage,
  UserPersona,
  UserPresenceStatus,
  UserRole,
} from '../types/portal';
import {
  SERVICE_CATEGORIES,
  TODAY_MEALS,
} from '../data/portalData';
import {
  formatMeetingRemaining,
  getJalaliFromDate,
  getPersianWeekdayIndex,
  JALALI_WEEKDAYS,
} from '../utils/jalali';
import { toPersianDigits } from '../utils/formatters';
import { cn } from '../utils/cn';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Dialog } from '../components/ui/Dialog';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { ActionHeroHub } from '../components/home/ActionHeroHub';
import { PersonalWorkspaceWidget } from '../components/home/PersonalWorkspaceWidget';

interface HomeViewProps {
  persona: UserPersona;
  role: UserRole;
  presence: UserPresenceStatus;
  now: Date;
  todayIso: string;
  checkedIn: boolean;
  checkInTime: string | null;
  onCheckIn: (customTime?: string) => void;
  selectedMealId: string;
  onSelectMeal?: (meal: MealOption) => void;
  todayWorklogHours: number;
  upcomingMeeting?: CalendarEvent;
  onJoinMeeting: (event: CalendarEvent) => void;
  onOpenQuickWorklog: () => void;
  onNavigate: (nav: PortalNavId) => void;
  services: PortalService[];
  selectedServiceId: string | null;
  onSelectServiceId: (id: string | null) => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  requestedServiceIds: string[];
  onRequestServiceAccess: (service: PortalService) => void;
  onLaunchService: (service: PortalService) => void;
  onTriggerSubItem: (service: PortalService, subItemTitle: string) => void;
  personalTasks?: PersonalTask[];
  onChangePersonalTasks?: React.Dispatch<React.SetStateAction<PersonalTask[]>>;
  onNotify: (title: string, description?: string, action?: ToastMessage['action']) => void;
  pendingSurveysCount?: number;
  pendingPoliciesCount?: number;
  unreadNotificationsCount?: number;
}

const SERVICE_PILL_TONE_CLASS = {
  warning: {
    pill: 'bg-[var(--color-semantic-warning-bg)] border-[var(--color-semantic-warning-border)] text-[var(--color-semantic-warning)]',
    dot: 'bg-[var(--color-semantic-warning-solid)]',
  },
  info: {
    pill: 'bg-[var(--color-semantic-info-bg)] border-[var(--color-semantic-info-border)] text-[var(--color-semantic-info)]',
    dot: 'bg-[var(--color-semantic-info-solid)]',
  },
  success: {
    pill: 'bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)]',
    dot: 'bg-[var(--color-semantic-success-solid)]',
  },
} as const;

export const HomeView: React.FC<HomeViewProps> = ({
  persona,
  role,
  presence,
  now,
  todayIso,
  checkedIn,
  checkInTime,
  onCheckIn,
  selectedMealId,
  todayWorklogHours,
  upcomingMeeting,
  onJoinMeeting,
  onOpenQuickWorklog,
  onNavigate,
  services,
  selectedServiceId,
  onSelectServiceId,
  pinnedIds,
  onTogglePin,
  requestedServiceIds,
  onRequestServiceAccess,
  onLaunchService,
  onTriggerSubItem,
  personalTasks,
  onChangePersonalTasks,
  onNotify,
  pendingSurveysCount = 0,
  pendingPoliciesCount = 0,
  unreadNotificationsCount = 0,
}) => {
  const [showAllServices, setShowAllServices] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategoryId>('all');
  const [scratchpadCollapsed, setScratchpadCollapsed] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<'tasks' | 'notes'>('tasks');
  const [justPinnedId, setJustPinnedId] = useState<string | null>(null);
  const pinTimerRef = useRef<number | null>(null);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [draftCheckInTime, setDraftCheckInTime] = useState('');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const servicesBandRef = useRef<HTMLElement>(null);

  const getCurrentAsciiTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const openCheckInModal = () => {
    setDraftCheckInTime(getCurrentAsciiTime());
    setCheckInModalOpen(true);
  };

  useEffect(() => {
    return () => {
      if (pinTimerRef.current !== null) window.clearTimeout(pinTimerRef.current);
    };
  }, []);

  const handleStarToggle = (serviceId: string) => {
    const willPin = !pinnedIds.includes(serviceId);
    onTogglePin(serviceId);
    if (willPin) {
      setJustPinnedId(serviceId);
      if (pinTimerRef.current !== null) window.clearTimeout(pinTimerRef.current);
      pinTimerRef.current = window.setTimeout(() => setJustPinnedId(null), 480);
    }
  };

  const selectedMeal =
    TODAY_MEALS.find((m) => m.id === selectedMealId) ?? TODAY_MEALS[0];

  // Filter services permitted by active RBAC role
  const roleServices = useMemo(
    () => services.filter((s) => s.allowedRoles.includes(role)),
    [services, role]
  );

  const pinnedRoleServices = useMemo(
    () => roleServices.filter((s) => pinnedIds.includes(s.id)),
    [roleServices, pinnedIds]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<ServiceCategoryId, number> = {
      all: roleServices.length,
      general: 0,
      idp: 0,
      'data-ml': 0,
      projects: 0,
    };
    roleServices.forEach((s) => {
      map[s.category] += 1;
    });
    return map;
  }, [roleServices]);

  const groupedServiceSections = useMemo(() => {
    if (!showAllServices) return [];

    return SERVICE_CATEGORIES.filter((cat) => {
      if (cat.id === 'all') return false;
      if (categoryFilter !== 'all' && cat.id !== categoryFilter) return false;
      return true;
    })
      .map((cat) => {
        const filtered = roleServices
          .filter((s) => s.category === cat.id)
          .sort((a, b) => {
            const aPin = pinnedIds.includes(a.id) ? 1 : 0;
            const bPin = pinnedIds.includes(b.id) ? 1 : 0;
            return bPin - aPin;
          });
        return {
          id: cat.id,
          label: cat.label,
          items: filtered,
        };
      })
      .filter((group) => group.items.length > 0);
  }, [showAllServices, roleServices, pinnedIds, categoryFilter]);

  const totalMatchedCount = useMemo(
    () => groupedServiceSections.reduce((sum, g) => sum + g.items.length, 0),
    [groupedServiceSections]
  );

  const activeService = useMemo(
    () => roleServices.find((s) => s.id === selectedServiceId) ?? null,
    [roleServices, selectedServiceId]
  );

  const handleToggleAllServices = (forceState?: boolean) => {
    const next = typeof forceState === 'boolean' ? forceState : !showAllServices;
    setShowAllServices(next);
    if (next) {
      window.requestAnimationFrame(() => {
        const band = servicesBandRef.current;
        const container = scrollContainerRef.current;
        if (band && container) {
          container.scrollTo({
            top: Math.max(0, band.offsetTop - 8),
            behavior: 'smooth',
          });
        }
      });
    } else {
      setCategoryFilter('all');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const todayJalali = getJalaliFromDate(now);
  const weekdayName = JALALI_WEEKDAYS[getPersianWeekdayIndex(now)];
  const hour = now.getHours();
  const greetingWord = hour < 12 ? 'صبح بخیر' : hour < 17 ? 'ظهر بخیر' : 'عصر بخیر';
  const firstName = persona.persianName.split(' ')[0] ?? persona.persianName;

  const meetingCountdown = upcomingMeeting
    ? formatMeetingRemaining(
        upcomingMeeting.isoDate,
        upcomingMeeting.startTime,
        upcomingMeeting.endTime,
        now
      )
    : null;

  const renderServiceCard = (service: PortalService, idx: number) => {
    const isPinned = pinnedIds.includes(service.id);
    const hasAccount = service.hasAccountByRole[role];

    const statusPill: {
      text: string;
      locked: boolean;
      tone: keyof typeof SERVICE_PILL_TONE_CLASS;
    } | null = !hasAccount
      ? { text: 'فاقد دسترسی', locked: true, tone: 'warning' }
      : service.id === 'time'
      ? !checkedIn
        ? { text: 'عدم ثبت ورود', locked: false, tone: 'warning' }
        : null
      : (service.unreadCount > 0 || service.needsAttention) && Boolean(service.badgeText)
      ? {
          text: service.badgeText,
          locked: false,
          tone:
            service.id === 'desk' || service.id === 'algoteria' ? 'warning' : 'info',
        }
      : null;

    const pillTheme = statusPill ? SERVICE_PILL_TONE_CLASS[statusPill.tone] : null;

    return (
      <div
        key={service.id}
        style={{ '--stagger-i': Math.min(idx, 10) } as React.CSSProperties}
        className="relative group ds-stagger-item aspect-square min-h-0 hover:z-20 focus-within:z-20"
      >
        <a
          href={service.url}
          target={hasAccount ? '_blank' : undefined}
          rel={hasAccount ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!hasAccount) {
              e.preventDefault();
              onSelectServiceId(service.id);
              return;
            }
            onLaunchService(service);
          }}
          aria-label={
            statusPill
              ? `${service.englishName} — ${service.shortTitle} (${statusPill.text})`
              : `${service.englishName} — ${service.shortTitle}`
          }
          className="ds-service-tile h-full w-full overflow-hidden rounded-lg p-3.5 flex flex-col items-center justify-between gap-2 text-center cursor-pointer no-underline ds-focus-ring"
        >
          {/* Top Row: Live Status Pill (Start/Right edge in RTL, clearing Star on End/Left) */}
          <div className="w-full h-[22px] shrink-0 flex items-center justify-start pe-7">
            {statusPill && pillTheme && (
              <span
                title={statusPill.text}
                className={cn(
                  'max-w-full h-[22px] px-2 rounded-full border text-xs leading-[16px] font-semibold inline-flex items-center gap-1 truncate',
                  pillTheme.pill
                )}
              >
                {statusPill.locked ? (
                  <Lock className="size-2.5 shrink-0" aria-hidden="true" />
                ) : (
                  <span
                    aria-hidden="true"
                    className={cn('size-1.5 rounded-full shrink-0', pillTheme.dot)}
                  />
                )}
                <span className="truncate tabular-fa">{statusPill.text}</span>
              </span>
            )}
          </div>

          {/* Center Monochrome Brand SVG */}
          <div className="flex items-center justify-center py-0.5">
            <ServiceIcon
              iconKey={service.iconKey}
              className={cn(
                'size-[40px] xl:size-[46px] transition-transform duration-300 ease-out group-hover:scale-[1.04]',
                !hasAccount && 'opacity-65'
              )}
            />
          </div>

          {/* Bottom Service Name & Short Subtitle */}
          <div className="w-full min-w-0">
            <h3
              dir="ltr"
              className="w-full font-en text-center text-sm font-bold leading-[19px] text-[var(--color-text-primary)] truncate"
            >
              {service.englishName}
            </h3>
            <p className="w-full text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
              {service.shortTitle}
            </p>
          </div>
        </a>

        {/* Pin / Favorite Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleStarToggle(service.id);
          }}
          aria-label={
            isPinned
              ? `حذف ${service.englishName} از منتخب`
              : `پین کردن ${service.englishName}`
          }
          title={isPinned ? 'حذف از منتخب' : 'افزودن به منتخب'}
          className={cn(
            'absolute top-2.5 end-2.5 z-10 size-7 rounded-full inline-flex items-center justify-center border border-transparent transition-[opacity,background-color,border-color,color,transform] duration-200 ease-out active:scale-90 ds-focus-ring',
            justPinnedId === service.id && 'ds-star-burst',
            isPinned
              ? 'opacity-95 text-[var(--color-semantic-favorite)] hover:bg-[var(--color-surface-card-translucent)] hover:border-[var(--color-border-subtle)]'
              : 'opacity-45 group-hover:opacity-100 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-card-translucent)] hover:border-[var(--color-border-subtle)] hover:text-[var(--color-semantic-favorite)]'
          )}
        >
          <Star
            className={cn(
              'size-3.5 transition-transform duration-200',
              isPinned && 'fill-current',
              justPinnedId === service.id && 'ds-star-pop'
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  };

  const activeCategoryLabel =
    categoryFilter === 'all'
      ? 'همه دسته‌بندی‌ها'
      : SERVICE_CATEGORIES.find((c) => c.id === categoryFilter)?.label ?? '';

  return (
    <div
      ref={scrollContainerRef}
      className={cn(
        'flex flex-col gap-3 ds-home-root-lock',
        showAllServices ? 'is-expanded-view' : 'is-default-view'
      )}
    >
      {/* TOP SPLIT: [1] Merged Hero + 6-Card Stack + [2] Collapsible Scratchpad */}
      <div
        className={cn(
          'home-top-split flex flex-col lg:flex-row gap-3.5 min-h-[420px] xl:min-h-0',
          showAllServices
            ? 'ds-home-top-split-expanded'
            : 'ds-home-top-split-lock'
        )}
      >
        <ActionHeroHub
          greetingWord={greetingWord}
          firstName={firstName}
          now={now}
          todayJalali={todayJalali}
          weekdayName={weekdayName}
          checkedIn={checkedIn}
          checkInTime={checkInTime}
          presence={presence}
          onOpenCheckInModal={openCheckInModal}
          todayWorklogHours={todayWorklogHours}
          onOpenQuickWorklog={onOpenQuickWorklog}
          upcomingMeeting={upcomingMeeting}
          meetingCountdown={meetingCountdown}
          onJoinMeeting={onJoinMeeting}
          selectedMeal={selectedMeal}
          pendingSurveysCount={pendingSurveysCount}
          pendingPoliciesCount={pendingPoliciesCount}
          unreadNotificationsCount={unreadNotificationsCount}
          onNavigate={onNavigate}
          onNotify={onNotify}
        />

        {/* Section 2: Collapsible Personal Workspace Rail/Card (دست‌نویس کنار اکشن) */}
        <aside
          id="scratchpad-aside"
          aria-label="دست‌نویس شخصی"
          className={cn(
            'shrink-0 lg:h-full transition-[width] duration-200',
            scratchpadCollapsed
              ? 'w-full lg:w-[66px]'
              : 'w-full lg:w-[332px] max-[1360px]:lg:w-[292px]'
          )}
        >
          <PersonalWorkspaceWidget
            compact
            collapsed={scratchpadCollapsed}
            onToggleCollapse={() => setScratchpadCollapsed((c) => !c)}
            activeTab={workspaceTab}
            onChangeTab={setWorkspaceTab}
            todayIso={todayIso}
            tasks={personalTasks}
            onChangeTasks={onChangePersonalTasks}
            onNotify={onNotify}
            className="flex-1"
          />
        </aside>
      </div>

      {/* BOTTOM ROW: [3] Services Strip (Pinned Favorites Default -> Inline Grouped Categories) */}
      <section
        id="services-band"
        ref={servicesBandRef}
        aria-label="سرویس‌های سازمانی"
        className="relative z-[3] shrink-0 flex flex-col gap-2.5"
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="m-0 text-base font-bold leading-6 text-[var(--color-text-primary)] whitespace-nowrap">
              سرویس‌های سازمانی
            </h2>
            <span className="tabular-fa text-xs text-[var(--color-text-muted)] truncate">
              {showAllServices
                ? `${activeCategoryLabel} (${toPersianDigits(totalMatchedCount)} سرویس)`
                : `فقط منتخب‌ها (${toPersianDigits(pinnedRoleServices.length)} سرویس)`}
            </span>
          </div>

          {/* Single Expand/Collapse Toggle Button */}
          <div id="services-header-controls" className="flex items-center gap-2 shrink-0">
            <button
              id="toggle-all-services-btn"
              type="button"
              onClick={() => handleToggleAllServices()}
              className={cn(
                'h-8 px-3.5 rounded-full text-xs leading-[18px] border inline-flex items-center gap-1.5 transition-colors duration-150 ds-focus-ring whitespace-nowrap',
                showAllServices
                  ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-semibold'
                  : 'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)] hover:text-[var(--color-text-primary)] font-medium'
              )}
            >
              {showAllServices ? (
                <ChevronUp className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <LayoutGrid className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="tabular-fa">
                {showAllServices
                  ? `فقط منتخب‌ها (${toPersianDigits(pinnedRoleServices.length)})`
                  : `نمایش همه سرویس‌ها (${toPersianDigits(roleServices.length)})`}
              </span>
            </button>
          </div>
        </div>

        {/* Active Category Filter Bar (Revealed when Expanded) */}
        {showAllServices && (
          <div
            id="services-filter-bar"
            className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-md bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] shadow-sm ds-animate-enter"
          >
            <div id="service-filter-tabs" className="flex flex-wrap items-center gap-1.5">
              {SERVICE_CATEGORIES.map((cat) => {
                const count = categoryCounts[cat.id];
                if (cat.id !== 'all' && count === 0) return null;
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={cn(
                      'h-8 px-3 rounded-full text-xs leading-[18px] border inline-flex items-center gap-1.5 transition-colors duration-150 ds-focus-ring whitespace-nowrap',
                      active
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-semibold'
                        : 'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)] hover:text-[var(--color-text-primary)] font-medium'
                    )}
                  >
                    <span>{cat.label}</span>
                    <span className="tabular-fa opacity-95">
                      ({toPersianDigits(count)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Services Content */}
        <div id="services-content">
          {!showAllServices ? (
            pinnedRoleServices.length === 0 ? (
              <div className="p-4 rounded-md border border-dashed border-[var(--color-border-default)] bg-[var(--color-surface-card)] flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--color-text-muted)]">
                <span>
                  هیچ سرویسی پین نشده است؛ روی «نمایش همه سرویس‌ها» بزنید و ستاره سرویس دلخواه را فعال کنید.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleToggleAllServices(true)}
                >
                  نمایش همه سرویس‌ها
                </Button>
              </div>
            ) : (
              <div
                className={cn(
                  pinnedRoleServices.length > 6
                    ? 'ds-pinned-scroll grid grid-flow-col auto-cols-[calc((100%-12px)/2)] sm:auto-cols-[calc((100%-24px)/3)] lg:auto-cols-[calc((100%-60px)/6)] gap-3 overflow-x-auto pt-2 -mt-2 px-1 -mx-1 pb-2.5 snap-x snap-mandatory [&>*]:snap-start'
                    : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 -mt-2 px-1 -mx-1'
                )}
              >
                {pinnedRoleServices.map((service, idx) => renderServiceCard(service, idx))}
              </div>
            )
          ) : groupedServiceSections.length === 0 ? (
            <div className="p-6 rounded-md border border-dashed border-[var(--color-border-default)] bg-[var(--color-surface-card)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-[var(--color-text-muted)]">
                سرویسی مطابق فیلتر انتخاب‌شده یافت نشد.
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCategoryFilter('all');
                }}
              >
                پاک‌کردن فیلتر
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 pt-0.5">
              {groupedServiceSections.map((group) => (
                <div
                  key={group.id}
                  data-cat={group.id}
                  className="service-group-section flex flex-col gap-2.5 ds-animate-enter"
                >
                  <div className="flex items-center gap-2.5">
                    <h3 className="m-0 text-sm font-bold leading-5 text-[var(--color-text-primary)] whitespace-nowrap">
                      {group.label}
                    </h3>
                    <span className="h-[22px] px-2.5 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] text-xs font-semibold text-[var(--color-text-secondary)] inline-flex items-center tabular-fa shrink-0">
                      {toPersianDigits(group.items.length)} سرویس
                    </span>
                    <div
                      className="flex-1 h-px bg-[var(--color-border-subtle)]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 -mt-2 px-1 -mx-1 pb-1">
                    {group.items.map((service, idx) => renderServiceCard(service, idx))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Today's Check-In Time Picker Dialog */}
      <Dialog
        open={checkInModalOpen}
        onClose={() => setCheckInModalOpen(false)}
        mobileSheet
        maxWidthClass="md:max-w-[420px]"
        title="ثبت ساعت ورود امروز"
        description="در صورت ورود زودتر یا دیرتر از زمان باز کردن پورتال، ساعت دقیق ورود را تنظیم کنید"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCheckIn(draftCheckInTime || getCurrentAsciiTime());
            setCheckInModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="rounded-md p-4 bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="home-checkin-time"
                className="text-xs font-medium text-[var(--color-text-secondary)] inline-flex items-center gap-1.5"
              >
                <Clock className="size-3.5" aria-hidden="true" />
                <span>ساعت ورود به شرکت</span>
              </label>
              <button
                type="button"
                onClick={() => setDraftCheckInTime(getCurrentAsciiTime())}
                className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] ds-focus-ring"
              >
                هم‌اکنون ({toPersianDigits(getCurrentAsciiTime())})
              </button>
            </div>

            <input
              id="home-checkin-time"
              type="time"
              dir="ltr"
              required
              value={draftCheckInTime}
              onChange={(e) => setDraftCheckInTime(e.target.value)}
              className="num-ltr w-full h-11 px-3.5 rounded-md border border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-base font-bold text-center text-[var(--color-text-primary)] ds-focus-ring"
            />

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {(['08:00', '08:30', '09:00', '09:30', '10:00'] as const).map((preset) => {
                const active = draftCheckInTime === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDraftCheckInTime(preset)}
                    className={cn(
                      'h-7 px-2.5 rounded-full border text-xs tabular-fa transition-colors ds-focus-ring',
                      active
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-medium'
                        : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    )}
                  >
                    {toPersianDigits(preset)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={() => setCheckInModalOpen(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={<LogIn className="size-4" aria-hidden="true" />}
            >
              تأیید و ثبت ورود
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Service Detail & Access-Request Modal (Used for locked services or notification drill-down) */}
      <Dialog
        open={Boolean(activeService)}
        onClose={() => onSelectServiceId(null)}
        mobileSheet
        title={activeService?.persianTitle ?? 'جزئیات سرویس'}
        description={activeService?.englishName}
      >
        {activeService && (() => {
          const hasAccount = activeService.hasAccountByRole[role];
          const isPinned = pinnedIds.includes(activeService.id);
          const isRequested = requestedServiceIds.includes(activeService.id);

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--color-border-subtle)]">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-md bg-[var(--color-surface-nested)] border border-[var(--color-border-default)] flex items-center justify-center">
                    <ServiceIcon iconKey={activeService.iconKey} className="size-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span dir="ltr" className="num-ltr text-xs text-[var(--color-text-muted)]">
                        {activeService.code}
                      </span>
                      <Badge variant={hasAccount ? 'success' : 'warning'}>
                        {hasAccount ? 'اکانت فعال' : 'فاقد دسترسی'}
                      </Badge>
                    </div>
                    <p dir="ltr" className="num-ltr text-xs text-[var(--color-text-secondary)] mt-1 text-end">
                      {activeService.url}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  icon={
                    <Star
                      className={cn('size-3.5', isPinned && 'fill-current')}
                      aria-hidden="true"
                    />
                  }
                  onClick={() => onTogglePin(activeService.id)}
                >
                  {isPinned ? 'منتخب' : 'پین'}
                </Button>
              </div>

              <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
                {activeService.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)]">
                <div>
                  <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">سرپرست سرویس</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-0.5">
                    {activeService.leadName}
                  </p>
                </div>
                <div>
                  <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">تیم مالک</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-0.5">
                    {activeService.ownerTeam}
                  </p>
                </div>
                <div>
                  <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">پایداری</p>
                  <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-0.5 tabular-fa">
                    {activeService.uptime} · <span dir="ltr" className="num-ltr">{activeService.responseTime}</span>
                  </p>
                </div>
              </div>

              {hasAccount ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeService.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)]"
                      >
                        <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                          {m.label}
                        </p>
                        <p className="text-sm font-bold text-[var(--color-text-primary)] mt-1 tabular-fa">
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="divide-y divide-[var(--color-border-subtle)] border border-[var(--color-border-subtle)] rounded-md overflow-hidden">
                    {activeService.subItems.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => onTriggerSubItem(activeService, sub.title)}
                        className="w-full flex items-center justify-between gap-3 p-3.5 bg-[var(--color-surface-card)] hover:bg-[var(--color-ghost-hover)] text-start transition-colors ds-focus-ring"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                            {sub.title}
                          </p>
                          <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                            {sub.subtitle}
                          </p>
                        </div>
                        <Badge variant={sub.tone === 'primary' ? 'primary' : 'neutral'}>
                          {sub.statusLabel}
                        </Badge>
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      variant="primary"
                      icon={<ExternalLink className="size-4" aria-hidden="true" />}
                      onClick={() => {
                        window.open(activeService.url, '_blank', 'noopener,noreferrer');
                        onLaunchService(activeService);
                      }}
                    >
                      ورود مستقیم به {activeService.englishName}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-md border border-[var(--color-border-default)] bg-[var(--color-surface-nested-soft)] space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="size-5 shrink-0 text-[var(--color-text-primary)]" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[var(--color-text-primary)]">
                        فاقد حساب فعال در {activeService.englishName}
                      </p>
                      <p className="text-xs leading-[18px] text-[var(--color-text-secondary)]">
                        {activeService.accessGuide.prerequisites} (مرجع تأیید: {activeService.accessGuide.approvalOwner})
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    {isRequested ? (
                      <Badge variant="primary">درخواست دسترسی ثبت شد</Badge>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Send className="size-3.5" aria-hidden="true" />}
                        onClick={() => onRequestServiceAccess(activeService)}
                      >
                        درخواست دسترسی به {activeService.englishName}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Dialog>
    </div>
  );
};
