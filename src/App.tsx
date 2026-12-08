import React, { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Code2,
  FolderKanban,
  KeyRound,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import {
  CalendarEvent,
  MealOption,
  NetworkDevice,
  NotificationItem,
  PersonalTask,
  PolicyItem,
  PortalNavId,
  PortalService,
  SurveyItem,
  ToastMessage,
  UserPresenceStatus,
  UserRole,
  WorkLogEntry,
} from './types/portal';
import {
  createInitialCalendarEvents,
  createInitialPersonalTasks,
  createInitialWorklogs,
  INITIAL_NOTIFICATIONS,
  INITIAL_POLICIES,
  INITIAL_PROJECTS,
  INITIAL_SURVEYS,
  PERSONAS,
  PORTAL_SERVICES,
  PRESENCE_META,
  TODAY_MEALS,
} from './data/portalData';
import {
  addDaysToIso,
  dateToIso,
  formatJalaliSlash,
  formatTimePersian,
  getTodayJalali,
  parseEventDateTime,
} from './utils/jalali';
import { formatHours, toAsciiDigits, toPersianDigits } from './utils/formatters';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { BottomNavigation } from './components/layout/BottomNavigation';
import { QuickActionModal } from './components/modals/QuickActionModal';
import { CommandSearchModal } from './components/modals/CommandSearchModal';
import { ToastViewport } from './components/ui/ToastViewport';
import { ViewSkeleton } from './components/ui/Skeleton';
import { AlgonetLogo } from './components/ui/AlgonetLogo';
import { Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { Badge } from './components/ui/Badge';
import { HomeView } from './views/HomeView';
import { ProfileView } from './views/ProfileView';
import { PortfolioView } from './views/PortfolioView';
import { ProjectsView } from './views/ProjectsView';
import { CalendarView } from './views/CalendarView';
import { SurveysView } from './views/SurveysView';
import { PoliciesView } from './views/PoliciesView';
import { cn } from './utils/cn';

const THEME_STORAGE_KEY = 'algonet-monochrome-theme';
const PINNED_STORAGE_KEY = 'algonet-pinned-services';
const MEAL_STORAGE_KEY = 'algonet-today-meal';
const TASKS_STORAGE_KEY = 'algonet-dastyar-tasks';

const TASK_PRIORITY_LABELS: Record<PersonalTask['priority'], string> = {
  high: 'فوری',
  medium: 'متوسط',
  normal: 'عادی',
};

function resolveTaskDateIso(task: PersonalTask, todayIso: string): string | undefined {
  if (task.dueDateIso && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDateIso)) {
    return task.dueDateIso;
  }
  if (task.dueLabel === 'امروز') return todayIso;
  if (task.dueLabel === 'فردا') return addDaysToIso(todayIso, 1);
  return undefined;
}

function addThirtyMinutesAscii(timeStr: string): string {
  const [hRaw, mRaw] = toAsciiDigits(timeStr).split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  const totalMins =
    (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0) + 30;
  const endH = Math.min(23, Math.floor(totalMins / 60));
  const endM = endH === 23 && totalMins >= 24 * 60 ? 59 : totalMins % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

export const App: React.FC = () => {
  // Theme: Dark by default (Figma 25:1) with instant switch to Light (Figma 25:2)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleSetTheme = (nextTheme: 'light' | 'dark') => {
    if (nextTheme === theme) return;
    const root = document.documentElement;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (typeof docWithVT.startViewTransition === 'function' && !prefersReducedMotion) {
      root.classList.add('theme-transitioning');
      const endRadius = Math.hypot(window.innerWidth, window.innerHeight);
      const transition = docWithVT.startViewTransition(() => {
        root.classList.toggle('dark', nextTheme === 'dark');
        flushSync(() => {
          setTheme(nextTheme);
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                'circle(0px at 0px 0px)',
                `circle(${endRadius}px at 0px 0px)`,
              ],
            },
            {
              duration: 780,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // ignore
        });

      transition.finished
        .finally(() => {
          root.classList.remove('theme-transitioning');
        })
        .catch(() => {
          root.classList.remove('theme-transitioning');
        });
      return;
    }

    root.classList.add('theme-transitioning');
    root.classList.toggle('dark', nextTheme === 'dark');
    flushSync(() => {
      setTheme(nextTheme);
    });
    void root.offsetHeight;
    window.requestAnimationFrame(() => root.classList.remove('theme-transitioning'));
  };

  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayIso = useMemo(() => dateToIso(now), [now]);
  const todayJalaliSlash = useMemo(() => formatJalaliSlash(getTodayJalali(now)), [now]);

  // Auth / Logout State
  const [isLoggedOut, setIsLoggedOut] = useState(false);

  // Navigation & Chrome
  const [activeNav, setActiveNav] = useState<PortalNavId>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // RBAC Persona & 5-State Presence (Starts at 'unregistered' = 'عدم ثبت' until check-in)
  const [role, setRole] = useState<UserRole>('dev');
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [presence, setPresence] = useState<UserPresenceStatus>('unregistered');

  // Check-in synced with presence
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);

  // Today's Meal (Algoteria)
  const [selectedMealId, setSelectedMealId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(MEAL_STORAGE_KEY);
      if (saved && TODAY_MEALS.some((m) => m.id === saved)) return saved;
    } catch {
      // fallback
    }
    return TODAY_MEALS[0].id;
  });

  // Services: Detail modal selection & Favorites/Pinned
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PINNED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fallback
    }
    return PORTAL_SERVICES.filter((s) => s.defaultPinned).map((s) => s.id);
  });

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // ignore
    }
  }, [pinnedIds]);

  const [requestedServiceIds, setRequestedServiceIds] = useState<string[]>([]);
  const [previewProjectId, setPreviewProjectId] = useState<string | null>(null);

  const [worklogs, setWorklogs] = useState<WorkLogEntry[]>(() => createInitialWorklogs());
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    createInitialCalendarEvents(dateToIso(new Date()))
  );

  const [personalTasks, setPersonalTasks] = useState<PersonalTask[]>(() => {
    const initialToday = dateToIso(new Date());
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((t: PersonalTask) => ({
            ...t,
            dueDateIso: resolveTaskDateIso(t, initialToday),
          }));
        }
      }
    } catch {
      // fallback
    }
    return createInitialPersonalTasks(initialToday);
  });

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(personalTasks));
    } catch {
      // ignore
    }
  }, [personalTasks]);

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [surveys, setSurveys] = useState<SurveyItem[]>(INITIAL_SURVEYS);
  const [policies, setPolicies] = useState<PolicyItem[]>(INITIAL_POLICIES);

  const [devicesByRole, setDevicesByRole] = useState<Record<UserRole, NetworkDevice[]>>({
    dev: PERSONAS.dev.devices,
    design: PERSONAS.design.devices,
    pm: PERSONAS.pm.devices,
    hr: PERSONAS.hr.devices,
  });
  const [profileOverrides, setProfileOverrides] = useState<
    Partial<
      Record<
        UserRole,
        { bio?: string; avatarTone?: 'inverted' | 'nested' | 'glass'; location?: string }
      >
    >
  >({});

  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (
    title: string,
    description?: string,
    tone: ToastMessage['tone'] = 'primary',
    action?: ToastMessage['action']
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone, action }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, action ? 5500 : 3600);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLoggedOut) return;
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.code === 'KeyK' || e.key.toLowerCase() === 'k' || e.key === 'ن')
      ) {
        e.preventDefault();
        e.stopPropagation();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isLoggedOut]);

  const persona = PERSONAS[role];

  const roleServices = useMemo(
    () => PORTAL_SERVICES.filter((s) => s.allowedRoles.includes(role)),
    [role]
  );

  const memberProjects = useMemo(
    () => INITIAL_PROJECTS.filter((p) => p.isMemberByRole[role]),
    [role]
  );

  const activeMemberProjects = useMemo(
    () => memberProjects.filter((p) => p.lifecycle === 'active'),
    [memberProjects]
  );

  const todayWorklogHours = useMemo(() => {
    return worklogs
      .filter((w) => w.jalaliDate === todayJalaliSlash)
      .reduce((sum, w) => sum + w.hours, 0);
  }, [worklogs, todayJalaliSlash]);

  const addedWorklogHours = useMemo(
    () => Math.max(0, todayWorklogHours - 5.5),
    [todayWorklogHours]
  );

  const upcomingMeeting = useMemo(() => {
    const sorted = [...events].sort(
      (a, b) =>
        parseEventDateTime(a.isoDate, a.startTime).getTime() -
        parseEventDateTime(b.isoDate, b.startTime).getTime()
    );
    const nowMs = now.getTime();
    const upcomingTodayOnline = sorted.find(
      (ev) =>
        ev.isoDate === todayIso &&
        ev.isOnline &&
        parseEventDateTime(ev.isoDate, ev.endTime).getTime() > nowMs
    );
    if (upcomingTodayOnline) return upcomingTodayOnline;
    const anyUpcoming = sorted.find(
      (ev) => parseEventDateTime(ev.isoDate, ev.endTime).getTime() > nowMs
    );
    return anyUpcoming ?? sorted[0];
  }, [events, todayIso, now]);

  const taskCalendarEvents = useMemo<CalendarEvent[]>(() => {
    return personalTasks
      .filter((task) => Boolean(task.dueDateIso))
      .map((task) => {
        const startAscii = task.dueTime ? toAsciiDigits(task.dueTime) : '09:00';
        const endAscii = addThirtyMinutesAscii(startAscii);
        return {
          id: `task-ev-${task.id}`,
          sourceTaskId: task.id,
          title: task.title,
          isoDate: task.dueDateIso!,
          startTime: toPersianDigits(startAscii),
          endTime: toPersianDigits(endAscii),
          organizer: persona.persianName,
          room: 'دست‌نویس شخصی',
          type: 'task',
          isOnline: false,
          completed: task.completed,
          description: `تسک ایجادشده در دست‌نویس · اولویت: ${
            TASK_PRIORITY_LABELS[task.priority]
          }${task.completed ? ' (تکمیل‌شده)' : ''}`,
        };
      });
  }, [personalTasks, persona.persianName]);

  const allCalendarEvents = useMemo(
    () => [...events, ...taskCalendarEvents],
    [events, taskCalendarEvents]
  );

  const attentionCount = useMemo(() => {
    const srvAttention = roleServices.filter((s) => s.needsAttention).length;
    return srvAttention + (checkedIn ? 0 : 1);
  }, [roleServices, checkedIn]);

  const handleRoleChange = (nextRole: UserRole) => {
    if (nextRole === role) return;
    setIsSwitchingRole(true);
    setRole(nextRole);
    setSelectedServiceId(null);
    pushToast(
      `نقش کاربری به «${PERSONAS[nextRole].roleLabel}» تغییر یافت`,
      `نمایش سرویس‌ها و پروژه‌های مجاز برای ${PERSONAS[nextRole].persianName}`
    );
    window.setTimeout(() => setIsSwitchingRole(false), 180);
  };

  const handleCheckIn = (customTime?: string) => {
    const cleaned = customTime ? toAsciiDigits(customTime).trim() : '';
    const formatted = /^\d{1,2}:\d{2}$/.test(cleaned)
      ? toPersianDigits(
          cleaned
            .split(':')
            .map((part) => part.padStart(2, '0'))
            .join(':')
        )
      : formatTimePersian(new Date(), false);
    setCheckedIn(true);
    setCheckInTime(formatted);
    setPresence('present');
    setNotifications((prev) =>
      prev.map((n) => (n.id === 'notif-checkin' ? { ...n, read: true } : n))
    );
    pushToast('ورود امروز با موفقیت ثبت شد', `ساعت ورود: ${formatted} · وضعیت: حاضر`);
  };

  const handlePresenceChange = (next: UserPresenceStatus) => {
    setPresence(next);
    if (next === 'unregistered') {
      setCheckedIn(false);
      setCheckInTime(null);
    } else if (!checkedIn && next === 'present') {
      const formatted = formatTimePersian(new Date(), false);
      setCheckedIn(true);
      setCheckInTime(formatted);
    }
    pushToast(`وضعیت حضور: ${PRESENCE_META[next].shortLabel}`, PRESENCE_META[next].description, 'neutral');
  };

  const handleSelectMeal = (meal: MealOption) => {
    setSelectedMealId(meal.id);
    try {
      localStorage.setItem(MEAL_STORAGE_KEY, meal.id);
    } catch {
      // ignore
    }
    pushToast('غذای امروز به‌روزرسانی شد', meal.name);
  };

  const handleJoinMeeting = (event: CalendarEvent) => {
    pushToast(
      `اتصال به اتاق جلسه آنلاین: ${event.title}`,
      `${event.room} (${event.meetUrl ?? 'https://meet.algonet.ir'})`
    );
  };

  const handleTogglePin = (serviceId: string) => {
    setPinnedIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleRequestServiceAccess = (service: PortalService) => {
    if (requestedServiceIds.includes(service.id)) return;
    setRequestedServiceIds((prev) => [...prev, service.id]);
    const notif: NotificationItem = {
      id: `notif-srv-req-${Date.now()}`,
      title: `درخواست دسترسی به ${service.englishName} ثبت شد`,
      body: `درخواست شما برای تأیید به ${service.leadName} ارسال گردید.`,
      serviceId: service.id,
      serviceName: service.englishName,
      timeAgo: 'هم‌اکنون',
      read: false,
      priority: 'normal',
      primaryAction: {
        label: 'مشاهده سرویس',
        kind: 'service',
        targetId: service.id,
      },
    };
    setNotifications((prev) => [notif, ...prev]);
    pushToast(
      `درخواست دسترسی به ${service.englishName} ارسال شد`,
      `مرجع تأیید: ${service.leadName}`
    );
  };

  const handleSubmitWorklog = (entry: Omit<WorkLogEntry, 'id' | 'createdAtLabel'>) => {
    const newEntry: WorkLogEntry = {
      ...entry,
      id: `wl-${Date.now()}`,
      createdAtLabel: 'لحظاتی پیش',
    };
    setWorklogs((prev) => [newEntry, ...prev]);
    const notif: NotificationItem = {
      id: `notif-wl-${Date.now()}`,
      title: `کارکرد ${formatHours(entry.hours)} ساعته ثبت شد`,
      body: `پروژه: ${entry.projectTitle} · تاریخ: ${entry.jalaliDate}`,
      serviceId: 'time',
      serviceName: 'Algonet Timesheet',
      timeAgo: 'هم‌اکنون',
      read: false,
      priority: 'normal',
    };
    setNotifications((prev) => [notif, ...prev]);
    pushToast(
      'ساعت کارکرد با موفقیت ثبت شد',
      `${formatHours(entry.hours)} ساعت روی «${entry.projectTitle}»`
    );
  };

  const handleExecuteNotificationAction = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    const act = notif.primaryAction;
    if (!act) return;

    if (act.kind === 'checkin') {
      handleCheckIn();
    } else if (act.kind === 'meet') {
      const targetEv =
        events.find((e) => e.id === act.targetId) ?? upcomingMeeting;
      if (targetEv) handleJoinMeeting(targetEv);
      else setActiveNav('calendar');
    } else if (act.kind === 'service' && act.targetId) {
      setActiveNav('home');
      setSelectedServiceId(act.targetId);
    } else if (act.kind === 'worklog') {
      setQuickActionOpen(true);
    }
  };

  const pendingSurveysCount = surveys.filter((s) => !s.completed).length;
  const pendingPoliciesCount = policies.filter((p) => !p.acknowledged).length;
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const isHomeDesktopLocked = activeNav === 'home' && !isSwitchingRole;

  // Logged-Out Monochrome SSO Re-Entry View
  if (isLoggedOut) {
    return (
      <div
        dir="rtl"
        className="min-h-screen flex items-center justify-center p-4 ds-portal-bg text-[var(--color-text-primary)]"
      >
        <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <AlgonetLogo />
            <div className="h-9 p-1 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleSetTheme('light')}
                aria-label="حالت روشن"
                className={cn(
                  'size-7 rounded-full inline-flex items-center justify-center ds-focus-ring',
                  theme === 'light' ? 'ds-active-glass' : 'text-[var(--color-text-muted)]'
                )}
              >
                <Sun className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleSetTheme('dark')}
                aria-label="حالت تیره"
                className={cn(
                  'size-7 rounded-full inline-flex items-center justify-center ds-focus-ring',
                  theme === 'dark' ? 'ds-active-glass' : 'text-[var(--color-text-muted)]'
                )}
              >
                <Moon className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Badge variant="neutral" icon={<ShieldCheck className="size-3.5" aria-hidden="true" />}>
              Keycloak BFF · SSO
            </Badge>
            <h2 className="text-xl font-bold leading-[30px] pt-1">
              خروج از پورتال انجام شد
            </h2>
            <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
              برای ورود مجدد به میز کار دیجیتال الگونت، حساب کاربری خود را انتخاب کنید.
            </p>
          </div>

          <div className="space-y-2">
            {(Object.keys(PERSONAS) as UserRole[]).map((rKey) => {
              const p = PERSONAS[rKey];
              const active = rKey === role;
              const RoleIcon =
                rKey === 'dev'
                  ? Code2
                  : rKey === 'design'
                  ? Palette
                  : rKey === 'pm'
                  ? FolderKanban
                  : Users;
              return (
                <button
                  key={rKey}
                  type="button"
                  onClick={() => setRole(rKey)}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 p-3 rounded-md border text-start transition-colors ds-focus-ring',
                    active
                      ? 'ds-active-glass border-[var(--color-border-strong)]'
                      : 'bg-[var(--color-surface-nested-faint)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)]'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-9 rounded-full bg-[var(--color-surface-card)] border border-[var(--color-border-default)] text-xs font-medium flex items-center justify-center shrink-0">
                      {p.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                        {p.persianName}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] truncate flex items-center gap-1">
                        <RoleIcon className="size-3 shrink-0" aria-hidden="true" />
                        <span>{p.roleLabel}</span>
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <Button
            variant="primary"
            className="w-full"
            icon={<KeyRound className="size-4" aria-hidden="true" />}
            onClick={() => {
              setIsLoggedOut(false);
              setActiveNav('home');
              pushToast(`خوش آمدید، ${PERSONAS[role].persianName}`);
            }}
          >
            ورود به پورتال الگونت
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={cn(
        'min-h-screen flex ds-portal-bg text-[var(--color-text-primary)]',
        isHomeDesktopLocked && 'ds-home-viewport-lock'
      )}
    >
      <a
        href="#portal-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[var(--color-brand-primary)] focus:text-[var(--color-text-on-accent)] focus:text-sm focus:font-semibold focus:shadow-lg ds-focus-ring"
      >
        پرش به محتوای اصلی
      </a>

      {/* Floating Detached Monochrome Glass Sidebar */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => setActiveNav(nav)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        attentionCount={attentionCount}
        pendingSurveysCount={pendingSurveysCount}
        pendingPoliciesCount={pendingPoliciesCount}
      />

      {/* Main Content Shell */}
      <div
        className={cn(
          'flex-1 min-w-0 flex flex-col',
          isHomeDesktopLocked && 'ds-home-shell-lock'
        )}
      >
        <Topbar
          activeNav={activeNav}
          onSelectNav={(nav) => setActiveNav(nav)}
          theme={theme}
          onSetTheme={handleSetTheme}
          role={role}
          onChangeRole={handleRoleChange}
          presence={presence}
          onChangePresence={handlePresenceChange}
          notifications={notifications}
          onMarkNotificationRead={(id) =>
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? { ...n, read: true } : n))
            )
          }
          onMarkAllNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onExecuteNotificationAction={handleExecuteNotificationAction}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onLogout={() => {
            setIsLoggedOut(true);
            setSelectedServiceId(null);
          }}
        />

        <main
          id="portal-main-content"
          tabIndex={-1}
          className={cn(
            'flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 focus:outline-none',
            isHomeDesktopLocked
              ? 'py-3 pb-24 ds-home-main-lock'
              : 'py-3 pb-24 lg:pb-8'
          )}
        >
          <div
            key={activeNav}
            className={cn(
              'ds-animate-enter',
              isHomeDesktopLocked && 'ds-home-root-lock'
            )}
          >
          {isSwitchingRole ? (
            <ViewSkeleton />
          ) : activeNav === 'home' ? (
            <HomeView
              persona={persona}
              role={role}
              presence={presence}
              now={now}
              todayIso={todayIso}
              checkedIn={checkedIn}
              checkInTime={checkInTime}
              onCheckIn={handleCheckIn}
              selectedMealId={selectedMealId}
              onSelectMeal={handleSelectMeal}
              todayWorklogHours={todayWorklogHours}
              upcomingMeeting={upcomingMeeting}
              onJoinMeeting={handleJoinMeeting}
              onOpenQuickWorklog={() => setQuickActionOpen(true)}
              onNavigate={(nav) => setActiveNav(nav)}
              services={PORTAL_SERVICES}
              selectedServiceId={selectedServiceId}
              onSelectServiceId={setSelectedServiceId}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              requestedServiceIds={requestedServiceIds}
              onRequestServiceAccess={handleRequestServiceAccess}
              onLaunchService={(srv) =>
                pushToast(
                  `ورود یکپارچه به ${srv.englishName}`,
                  `نشست احراز هویت شده در ${srv.url}`
                )
              }
              onTriggerSubItem={(srv, subTitle) =>
                pushToast(srv.englishName, subTitle, 'neutral')
              }
              personalTasks={personalTasks}
              onChangePersonalTasks={setPersonalTasks}
              onNotify={(title, desc, action) => pushToast(title, desc, 'neutral', action)}
              pendingSurveysCount={pendingSurveysCount}
              pendingPoliciesCount={pendingPoliciesCount}
              unreadNotificationsCount={unreadNotificationsCount}
            />
          ) : activeNav === 'profile' ? (
            <ProfileView
              persona={persona}
              bioOverride={profileOverrides[role]?.bio}
              avatarToneOverride={profileOverrides[role]?.avatarTone}
              locationOverride={profileOverrides[role]?.location}
              devices={devicesByRole[role]}
              onUpdateProfileMeta={(bio, avatarTone) => {
                setProfileOverrides((prev) => ({
                  ...prev,
                  [role]: { ...prev[role], bio, avatarTone },
                }));
                pushToast('اطلاعات پروفایل با موفقیت به‌روزرسانی شد');
              }}
              onUpdateLocation={(location) => {
                setProfileOverrides((prev) => ({
                  ...prev,
                  [role]: { ...prev[role], location },
                }));
                pushToast('محل استقرار با موفقیت به‌روزرسانی شد', location);
              }}
              onAddDevice={(device) => {
                const newDev: NetworkDevice = {
                  ...device,
                  id: `dev-${Date.now()}`,
                  status: 'active',
                  lastSeen: 'ثبت‌شده هم‌اکنون',
                };
                setDevicesByRole((prev) => ({
                  ...prev,
                  [role]: [newDev, ...prev[role]],
                }));
                pushToast(
                  'درخواست ثبت دستگاه در شبکه تایید شد',
                  `${device.name} (${device.macAddress})`
                );
              }}
              onNotify={(title, desc) => pushToast(title, desc, 'neutral')}
            />
          ) : activeNav === 'portfolio' ? (
            <PortfolioView
              worklogs={worklogs}
              addedWorklogHours={addedWorklogHours}
              onOpenQuickWorklog={() => setQuickActionOpen(true)}
            />
          ) : activeNav === 'projects' ? (
            <ProjectsView
              projects={memberProjects}
              role={role}
              onEnterProjectWorkspace={(proj) =>
                pushToast(
                  `ورود مستقیم به پروژه ${proj.code}`,
                  `در حال باز کردن ${proj.workspaceUrl}`
                )
              }
              initialPreviewProjectId={previewProjectId}
              onClearInitialPreview={() => setPreviewProjectId(null)}
            />
          ) : activeNav === 'calendar' ? (
            <CalendarView
              events={allCalendarEvents}
              todayIso={todayIso}
              organizerName={persona.persianName}
              onAddEvent={(ev) => {
                const created: CalendarEvent = {
                  ...ev,
                  id: `ev-${Date.now()}`,
                };
                setEvents((prev) => [created, ...prev]);
                pushToast('رویداد جدید در تقویم جلالی ثبت شد', ev.title);
              }}
              onJoinMeeting={handleJoinMeeting}
              onNotify={(title, desc) => pushToast(title, desc)}
            />
          ) : activeNav === 'surveys' ? (
            <SurveysView
              surveys={surveys}
              onCompleteSurvey={(id) => {
                setSurveys((prev) =>
                  prev.map((s) => (s.id === id ? { ...s, completed: true } : s))
                );
                pushToast('پاسخ شما به نظرسنجی با موفقیت ثبت شد');
              }}
            />
          ) : activeNav === 'policies' ? (
            <PoliciesView
              policies={policies}
              onAcknowledgePolicy={(id) => {
                setPolicies((prev) =>
                  prev.map((p) => (p.id === id ? { ...p, acknowledged: true } : p))
                );
                pushToast('تأیید مطالعه آیین‌نامه با موفقیت ثبت شد');
              }}
            />
          ) : null}
          </div>
        </main>
      </div>

      <BottomNavigation activeNav={activeNav} onSelectNav={setActiveNav} />

      <QuickActionModal
        open={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
        memberProjects={activeMemberProjects.length > 0 ? activeMemberProjects : memberProjects}
        onSubmitWorklog={handleSubmitWorklog}
      />

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        services={roleServices}
        projects={memberProjects}
        events={allCalendarEvents}
        tasks={personalTasks}
        surveys={surveys}
        policies={policies}
        worklogs={worklogs}
        persona={persona}
        devices={devicesByRole[role]}
        onSelectService={(srvId) => {
          const srv = roleServices.find((s) => s.id === srvId);
          if (srv && srv.hasAccountByRole[role]) {
            window.open(srv.url, '_blank', 'noopener,noreferrer');
            pushToast(
              `ورود یکپارچه به ${srv.englishName}`,
              `نشست احراز هویت شده در ${srv.url}`
            );
            return;
          }
          setActiveNav('home');
          setSelectedServiceId(srvId);
        }}
        onSelectProject={(projId) => {
          setActiveNav('projects');
          setPreviewProjectId(projId);
        }}
        onSelectCalendar={() => setActiveNav('calendar')}
        onNavigate={(nav) => setActiveNav(nav)}
      />

      <ToastViewport
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
};
