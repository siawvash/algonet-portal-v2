import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarOff,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock,
  Code2,
  ExternalLink,
  FolderKanban,
  Laptop,
  LogIn,
  LogOut,
  type LucideIcon,
  Menu,
  Moon,
  Palette,
  Search,
  Sun,
  UserCheck,
  UserRound,
  Users,
  Video,
} from 'lucide-react';
import {
  NotificationItem,
  PortalNavId,
  ServiceIconKey,
  UserPresenceStatus,
  UserRole,
} from '../../types/portal';
import { PERSONAS, PRESENCE_META } from '../../data/portalData';
import { toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { ServiceIcon } from '../ui/ServiceIcon';

const ROLE_ICONS: Record<UserRole, LucideIcon> = {
  dev: Code2,
  design: Palette,
  pm: FolderKanban,
  hr: Users,
};

const NOTIF_SERVICE_ICON: Record<string, ServiceIconKey> = {
  time: 'time',
  meet: 'meet',
  desk: 'desk',
  gitlab: 'gitlab',
  mail: 'mail',
  chat: 'chat',
  pm: 'pm',
  wiki: 'wiki',
  nextcloud: 'nextcloud',
  algoteria: 'algoteria',
  devslot: 'devslot',
  headlamp: 'headlamp',
  nexus: 'nexus',
  kubeflow: 'kubeflow',
  airflow: 'airflow',
  openmetadata: 'openmetadata',
};

interface TopbarProps {
  activeNav: PortalNavId;
  onSelectNav: (nav: PortalNavId) => void;
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  presence: UserPresenceStatus;
  onChangePresence: (presence: UserPresenceStatus) => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onExecuteNotificationAction: (notif: NotificationItem) => void;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  onLogout: () => void;
}

const NAV_TITLES: Record<PortalNavId, string> = {
  home: 'صفحه اصلی',
  portfolio: 'پورتفولیو من',
  projects: 'پروژه‌های من',
  calendar: 'تقویم من',
  profile: 'اطلاعات من',
  surveys: 'نظرسنجی',
  policies: 'قوانین و آیین‌نامه',
};

const PRESENCE_ICONS: Record<UserPresenceStatus, LucideIcon> = {
  present: CheckCircle2,
  remote: Laptop,
  meeting: Video,
  leave: CalendarOff,
  unregistered: CircleDashed,
};

const PRESENCE_TEXT_CLASS: Record<UserPresenceStatus, string> = {
  present: 'text-[var(--color-semantic-success)]',
  remote: 'text-[var(--color-semantic-info)]',
  meeting: 'text-[var(--color-semantic-warning)]',
  leave: 'text-[var(--color-accent-secondary)]',
  unregistered: 'text-[var(--color-text-muted)]',
};

const NOTIF_DOT_CLASS: Record<NotificationItem['priority'], string> = {
  critical: 'bg-[var(--color-semantic-error)]',
  high: 'bg-[var(--color-semantic-warning-solid)]',
  normal: 'bg-[var(--color-accent-primary-solid)]',
};

export const Topbar: React.FC<TopbarProps> = ({
  activeNav,
  onSelectNav,
  theme,
  onSetTheme,
  role,
  onChangeRole,
  presence,
  onChangePresence,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onExecuteNotificationAction,
  onOpenMobileMenu,
  onOpenSearch,
  onLogout,
}) => {
  const [openMenu, setOpenMenu] = useState<'presence' | 'notifications' | 'user' | null>(null);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  const persona = PERSONAS[role];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasCriticalUnread = notifications.some(
    (n) => !n.read && n.priority === 'critical'
  );
  const visibleNotifications =
    notifFilter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentPresence = PRESENCE_META[presence];
  const CurrentPresenceIcon = PRESENCE_ICONS[presence];

  return (
    <div
      ref={containerRef}
      className="sticky top-0 z-20 w-full max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-2"
    >
      <header className="ds-chrome-topbar rounded-topbar h-[68px] px-2.5 sm:px-[24px] flex items-center justify-between gap-2 sm:gap-3">
        {/* 1. Page Name (+ Mobile Menu) & 2. Search */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="باز کردن منو"
            className="lg:hidden size-8 sm:size-9 inline-flex items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] ds-focus-ring shrink-0"
          >
            <Menu className="size-4" aria-hidden="true" />
          </button>

          {/* 1. اسم صفحه */}
          <h1 className="text-sm sm:text-base font-bold leading-6 text-[var(--color-text-primary)] truncate">
            {NAV_TITLES[activeNav]}
          </h1>

          {/* 2. جستجو (#15 Search Expand on hover) */}
          <button
            type="button"
            onClick={onOpenSearch}
            className={cn(
              'group hidden md:flex items-center justify-between gap-2.5 h-[40px] w-60 xl:w-[300px] hover:w-[254px] xl:hover:w-[316px] px-[12px] ms-2',
              'rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-xs leading-[18px] text-[var(--color-text-muted)]',
              'hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] active:scale-[0.985] transition-[width,border-color,color,box-shadow,transform] duration-300 ease-out ds-focus-ring'
            )}
          >
            <span className="flex items-center gap-2 truncate">
              <Search
                className="size-[17px] shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
                aria-hidden="true"
              />
              <span className="truncate">جست‌وجوی سراسری در پورتال…</span>
            </span>
            <kbd
              dir="ltr"
              className="font-en text-xs leading-[18px] px-1.5 py-0.5 rounded-sm bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]"
            >
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* End Controls (Figma gap-[14px]): Theme Switch, Presence, Notifications (Icon Only), Divider, User Icon Trigger */}
        <div className="flex items-center gap-1 sm:gap-[14px] shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="جست‌وجو"
            className="md:hidden size-8 sm:size-9 inline-flex items-center justify-center rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] active:scale-95 transition-[background-color,border-color,color,transform] ds-focus-ring shrink-0"
          >
            <Search className="size-4" aria-hidden="true" />
          </button>

          {/* 3. تغییر دارک و لایت (#41 Sliding Day / Night Toggle) */}
          <div
            role="group"
            aria-label="تغییر پوسته روشن و تیره"
            className="relative h-[36px] p-[4px] rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-default)] inline-flex items-center gap-[6px]"
          >
            <span
              aria-hidden="true"
              className="absolute top-[4px] right-[4px] size-[28px] rounded-full ds-active-glass ds-sliding-pill pointer-events-none"
              style={{
                left: 'auto',
                transform: `translate3d(${theme === 'dark' ? '-34px' : '0px'}, 0, 0)`,
              }}
            />
            <button
              type="button"
              onClick={() => onSetTheme('light')}
              aria-label="حالت روشن"
              aria-pressed={theme === 'light'}
              className={cn(
                'relative z-10 size-[28px] rounded-full inline-flex items-center justify-center transition-colors duration-200 active:scale-90 ds-focus-ring',
                theme === 'light'
                  ? 'text-[var(--color-text-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              )}
            >
              <Sun
                className={cn(
                  'size-[15px] transition-transform duration-300 ease-out',
                  theme === 'light' ? 'rotate-0 scale-105' : '-rotate-45 scale-90'
                )}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => onSetTheme('dark')}
              aria-label="حالت تیره"
              aria-pressed={theme === 'dark'}
              className={cn(
                'relative z-10 size-[28px] rounded-full inline-flex items-center justify-center transition-colors duration-200 active:scale-90 ds-focus-ring',
                theme === 'dark'
                  ? 'text-[var(--color-text-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              )}
            >
              <Moon
                className={cn(
                  'size-[15px] transition-transform duration-300 ease-out',
                  theme === 'dark' ? 'rotate-0 scale-105' : 'rotate-12 scale-90'
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* 4. وضعیت حضور (حاضر، دورکار، در جلسه، مرخصی، عدم ثبت) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'presence' ? null : 'presence'))}
              aria-label={`وضعیت حضور: ${currentPresence.shortLabel}`}
              aria-expanded={openMenu === 'presence'}
              aria-haspopup="listbox"
              className={cn(
                'h-8 sm:h-[36px] px-1.5 sm:px-2.5 inline-flex items-center gap-[6px] rounded-full',
                'text-xs leading-[18px] font-medium text-[var(--color-text-primary)]',
                'hover:bg-[var(--color-ghost-hover)] transition-colors duration-150 ds-focus-ring'
              )}
            >
              <CurrentPresenceIcon
                className={cn('size-[17px] shrink-0', PRESENCE_TEXT_CLASS[presence])}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{currentPresence.shortLabel}</span>
              <ChevronDown className="hidden sm:block size-3 text-[var(--color-text-muted)]" aria-hidden="true" />
            </button>

            {openMenu === 'presence' && (
              <div
                role="listbox"
                aria-label="وضعیت حضور"
                className="absolute end-0 mt-2.5 w-64 rounded-topbar ds-chrome-popover p-2 z-40 space-y-1 ds-animate-modal"
              >
                <div className="px-2.5 py-1.5 text-xs leading-[18px] font-medium text-[var(--color-text-muted)]">
                  وضعیت حضور
                </div>
                {(Object.keys(PRESENCE_META) as UserPresenceStatus[]).map((key) => {
                  const item = PRESENCE_META[key];
                  const ItemIcon = PRESENCE_ICONS[key];
                  const selected = presence === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChangePresence(key);
                        setOpenMenu(null);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-start',
                        'transition-colors duration-150 ds-focus-ring',
                        selected
                          ? 'ds-active-glass text-[var(--color-text-primary)] font-medium'
                          : 'hover:bg-[var(--color-ghost-hover)] text-[var(--color-text-secondary)]'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon
                          className={cn('size-4 shrink-0', PRESENCE_TEXT_CLASS[key])}
                          aria-hidden="true"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-medium leading-[18px] text-[var(--color-text-primary)]">
                            {item.shortLabel}
                          </span>
                          <span className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                            {item.description}
                          </span>
                        </div>
                      </div>
                      {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5. اعلانات (#16 Bell Swing micro-interaction) */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((m) => (m === 'notifications' ? null : 'notifications'))
              }
              aria-label="اعلانات"
              aria-expanded={openMenu === 'notifications'}
              className="ds-bell-hover relative size-8 sm:size-[36px] inline-flex items-center justify-center rounded-full text-[var(--color-text-primary)] hover:bg-[var(--color-ghost-hover)] active:scale-95 transition-[background-color,color,transform] duration-150 ds-focus-ring"
            >
              <Bell className="ds-bell-icon size-[20px]" strokeWidth={1.75} aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-[6px] end-[6px] size-[6px] rounded-full bg-[var(--color-accent-secondary-solid)]',
                    hasCriticalUnread && 'animate-pulse'
                  )}
                />
              )}
            </button>

            {openMenu === 'notifications' && (
              <div
                aria-label="مرکز اعلانات"
                className="absolute end-0 mt-2.5 w-[350px] max-w-[calc(100vw-2rem)] rounded-topbar ds-chrome-popover z-40 overflow-hidden ds-animate-modal"
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--color-border-subtle)]">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                      اعلانات
                    </h2>
                    {unreadCount > 0 && (
                      <span className="h-5 px-2 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] text-xs leading-[18px] text-[var(--color-text-secondary)] tabular-fa">
                        {toPersianDigits(unreadCount)} جدید
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-xs leading-[18px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] ds-focus-ring rounded px-1"
                    >
                      <CheckCheck className="size-3.5" aria-hidden="true" />
                      <span>خوانده‌شدن همه</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--color-border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setNotifFilter('all')}
                    className={cn(
                      'h-7 px-3 rounded-full text-xs leading-[18px] font-medium transition-colors ds-focus-ring',
                      notifFilter === 'all'
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    )}
                  >
                    همه ({toPersianDigits(notifications.length)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifFilter('unread')}
                    className={cn(
                      'h-7 px-3 rounded-full text-xs leading-[18px] font-medium transition-colors ds-focus-ring',
                      notifFilter === 'unread'
                        ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    )}
                  >
                    خوانده‌نشده ({toPersianDigits(unreadCount)})
                  </button>
                </div>

                <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--color-border-subtle)]">
                  {visibleNotifications.length === 0 ? (
                    <div className="py-10 px-4 text-center space-y-1.5">
                      <Bell
                        className="size-6 mx-auto text-[var(--color-text-muted)]"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-medium text-[var(--color-text-primary)]">
                        {notifFilter === 'unread'
                          ? 'همه اعلان‌ها خوانده شده‌اند'
                          : 'اعلانی ثبت نشده است'}
                      </p>
                    </div>
                  ) : (
                    visibleNotifications.map((notif) => (
                      <div
                        key={notif.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onMarkNotificationRead(notif.id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onMarkNotificationRead(notif.id);
                          }
                        }}
                        className={cn(
                          'p-3.5 transition-colors cursor-pointer hover:bg-[var(--color-ghost-hover)] ds-focus-ring',
                          !notif.read && 'bg-[var(--color-surface-nested-faint)]'
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="relative mt-0.5 size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                            {notif.serviceId && NOTIF_SERVICE_ICON[notif.serviceId] ? (
                              <ServiceIcon
                                iconKey={NOTIF_SERVICE_ICON[notif.serviceId]}
                                className="size-4"
                              />
                            ) : (
                              <Bell className="size-4" aria-hidden="true" />
                            )}
                            {!notif.read && (
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'absolute -top-0.5 -end-0.5 size-2 rounded-full ring-2 ring-[var(--color-surface-card)]',
                                  NOTIF_DOT_CLASS[notif.priority]
                                )}
                              />
                            )}
                          </span>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                <p
                                  className={cn(
                                    'text-sm leading-[21px]',
                                    !notif.read
                                      ? 'font-bold text-[var(--color-text-primary)]'
                                      : 'font-normal text-[var(--color-text-secondary)]'
                                  )}
                                >
                                  {notif.title}
                                </p>
                                {notif.priority === 'critical' && (
                                  <span className="inline-flex items-center gap-1 h-5 px-1.5 rounded-full border border-[var(--color-semantic-error-border)] bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] text-xs font-semibold shrink-0">
                                    <AlertCircle
                                      className="size-3 shrink-0"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                    <span>فوری</span>
                                  </span>
                                )}
                                {notif.priority === 'high' && (
                                  <span className="inline-flex items-center gap-1 h-5 px-1.5 rounded-full border border-[var(--color-semantic-warning-border)] bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning)] text-xs font-semibold shrink-0">
                                    <AlertTriangle
                                      className="size-3 shrink-0"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                    <span>مهم</span>
                                  </span>
                                )}
                              </div>
                              <span className="text-xs leading-[18px] text-[var(--color-text-muted)] whitespace-nowrap shrink-0">
                                {notif.timeAgo}
                              </span>
                            </div>
                            <p className="text-xs leading-[18px] text-[var(--color-text-secondary)]">
                              {notif.body}
                            </p>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                                {notif.serviceName}
                              </span>
                              {notif.primaryAction && (
                                <Button
                                  size="mini"
                                  variant="primary"
                                  icon={
                                    notif.primaryAction.kind === 'checkin' ? (
                                      <LogIn className="size-3" aria-hidden="true" />
                                    ) : notif.primaryAction.kind === 'meet' ? (
                                      <Video className="size-3" aria-hidden="true" />
                                    ) : notif.primaryAction.kind === 'worklog' ? (
                                      <Clock className="size-3" aria-hidden="true" />
                                    ) : (
                                      <ExternalLink className="size-3" aria-hidden="true" />
                                    )
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onExecuteNotificationAction(notif);
                                    setOpenMenu(null);
                                  }}
                                >
                                  {notif.primaryAction.label}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div
            className="hidden sm:block h-[28px] w-px bg-[var(--color-topbar-divider)]"
            aria-hidden="true"
          />

          {/* 6. یوزر (همراه با خروج — Matching Figma 164:2062 / 11:21465 + Icon Avatar) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'user' ? null : 'user'))}
              aria-label={`منوی کاربر: ${persona.persianName}`}
              aria-expanded={openMenu === 'user'}
              aria-haspopup="menu"
              className="flex items-center gap-1 sm:gap-[9px] rounded-full p-0.5 sm:ps-1 sm:pe-1.5 sm:py-1 hover:bg-[var(--color-ghost-hover)] transition-colors duration-150 ds-focus-ring"
            >
              <span className="size-8 sm:size-[34px] rounded-full bg-[var(--color-avatar-bg)] border border-[var(--color-avatar-border)] text-[var(--color-text-primary)] flex items-center justify-center shrink-0">
                <UserRound className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="hidden md:flex flex-col items-start text-start leading-tight">
                <span className="text-xs font-medium leading-[18px] text-[var(--color-text-primary)]">
                  {persona.persianName}
                </span>
                <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                  {persona.roleLabel.split('(')[0].trim()}
                </span>
              </div>
              <ChevronDown
                className="size-[14px] text-[var(--color-text-muted)] hidden md:block"
                aria-hidden="true"
              />
            </button>

            {openMenu === 'user' && (
              <div
                role="menu"
                aria-label="فهرست حساب کاربری"
                className="absolute end-0 mt-2.5 w-[310px] max-w-[calc(100vw-2rem)] rounded-topbar ds-chrome-popover p-[18px] z-40 space-y-3.5 ds-animate-modal"
              >
                {/* Identity Header */}
                <div className="flex items-center gap-3">
                  <div className="size-11 rounded-full bg-[var(--color-avatar-bg)] border border-[var(--color-avatar-border)] text-[var(--color-text-primary)] flex items-center justify-center shrink-0">
                    <UserRound className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-[21px] text-[var(--color-text-primary)] truncate">
                      {persona.persianName}
                    </p>
                    <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                      {persona.department}
                    </p>
                  </div>
                </div>

                <div className="h-px w-full bg-[var(--color-border-subtle)]" />

                {/* Account Link */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectNav('profile');
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-ghost-hover)] transition-colors ds-focus-ring"
                >
                  <span>اطلاعات من و پرونده پرسنلی</span>
                  <UserRound className="size-[18px] text-[var(--color-text-secondary)]" aria-hidden="true" />
                </button>

                {/* Role / Persona Switcher (RBAC) */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5 px-2.5 text-xs leading-[18px] text-[var(--color-text-muted)]">
                    <UserCheck className="size-3.5" aria-hidden="true" />
                    <span>تغییر نقش کاربری (RBAC)</span>
                  </div>
                  <div className="space-y-1">
                    {(Object.keys(PERSONAS) as UserRole[]).map((roleKey) => {
                      const p = PERSONAS[roleKey];
                      const active = roleKey === role;
                      const RoleIcon = ROLE_ICONS[roleKey];
                      return (
                        <button
                          key={roleKey}
                          type="button"
                          onClick={() => {
                            onChangeRole(roleKey);
                            setOpenMenu(null);
                          }}
                          className={cn(
                            'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs leading-[18px] text-start transition-colors ds-focus-ring',
                            active
                              ? 'ds-active-glass text-[var(--color-text-primary)] font-medium'
                              : 'hover:bg-[var(--color-ghost-hover)] text-[var(--color-text-secondary)]'
                          )}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0 truncate">
                            <RoleIcon
                              className="size-3.5 shrink-0 text-[var(--color-text-muted)]"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {p.persianName} — {p.roleLabel}
                            </span>
                          </span>
                          {active && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px w-full bg-[var(--color-border-subtle)]" />

                {/* Explicit Logout Action */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenMenu(null);
                    onLogout();
                  }}
                  className="group w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-semantic-error-bg)] hover:text-[var(--color-semantic-error-text)] transition-colors ds-focus-ring"
                >
                  <span>خروج از حساب</span>
                  <LogOut
                    className="size-[18px] text-[var(--color-semantic-error)] transition-colors"
                    aria-hidden="true"
                  />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
};
