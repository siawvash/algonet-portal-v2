import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  BookCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CornerDownLeft,
  FolderKanban,
  Home,
  Laptop,
  ListTodo,
  Rocket,
  Search,
  SearchX,
  Sparkles,
  UserRound,
  Users,
  Video,
} from 'lucide-react';
import {
  CalendarEvent,
  CalendarEventType,
  NetworkDevice,
  PersonalTask,
  PolicyItem,
  PortalNavId,
  PortalProject,
  PortalService,
  SurveyItem,
  UserPersona,
  WorkLogEntry,
} from '../../types/portal';
import { toPersianDigits } from '../../utils/formatters';
import { formatJalaliDayMonth } from '../../utils/jalali';
import { cn } from '../../utils/cn';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/FormControls';
import { Badge } from '../ui/Badge';
import { ServiceIcon } from '../ui/ServiceIcon';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  services: PortalService[];
  projects: PortalProject[];
  events: CalendarEvent[];
  tasks: PersonalTask[];
  surveys: SurveyItem[];
  policies: PolicyItem[];
  worklogs: WorkLogEntry[];
  persona: UserPersona;
  devices: NetworkDevice[];
  onSelectService: (serviceId: string) => void;
  onSelectProject: (projectId: string) => void;
  onSelectCalendar: () => void;
  onNavigate: (nav: PortalNavId) => void;
}

const PORTAL_PAGES: {
  id: PortalNavId;
  title: string;
  subtitle: string;
  keywords: string;
}[] = [
  {
    id: 'home',
    title: 'صفحه اصلی',
    subtitle: 'اکشن و اخبار، دست‌نویس و سرویس‌های سازمانی',
    keywords: 'خانه تردد غذا خبر اخبار دست نویس تسک یادداشت سرویس',
  },
  {
    id: 'portfolio',
    title: 'پورتفولیو من',
    subtitle: 'آمار کارکرد، حضور، وورک‌لاگ و مرخصی',
    keywords: 'عملکرد ساعت کارکرد حضور گزارش تایم شیت مرخصی نمودار',
  },
  {
    id: 'projects',
    title: 'پروژه‌های من',
    subtitle: 'فهرست پروژه‌ها، پیشرفت اسپرینت، ریسک و تیم',
    keywords: 'پروژه اسپرینت بودجه تیم کارنامه ریسک مایلستون',
  },
  {
    id: 'calendar',
    title: 'تقویم من',
    subtitle: 'رویدادهای جلالی، جلسات آنلاین و بازه عدم دسترسی',
    keywords: 'تقویم جلسه جلالی شمسی رویداد یادآور عدم دسترسی',
  },
  {
    id: 'profile',
    title: 'اطلاعات من',
    subtitle: 'مشخصات پرسنلی، بیمه تکمیلی و دستگاه‌های متصل',
    keywords: 'پروفایل پرسنلی بیمه تکمیلی موبایل دستگاه شبکه آی‌پی',
  },
  {
    id: 'surveys',
    title: 'نظرسنجی',
    subtitle: 'پرسش‌نامه‌های سازمانی و بازخورد ابزارها',
    keywords: 'نظرسنجی فرم امتیاز پرسشنامه',
  },
  {
    id: 'policies',
    title: 'قوانین و آیین‌نامه',
    subtitle: 'مستندات امنیت اطلاعات، ساعات کاری و استانداردها',
    keywords: 'قوانین آیین نامه مقررات امنیت دورکاری دستورالعمل',
  },
];

type SearchResultItem =
  | { kind: 'page'; id: string; nav: PortalNavId; title: string; subtitle: string; badge: string }
  | { kind: 'service'; id: string; title: string; subtitle: string; badge: string; service: PortalService }
  | { kind: 'project'; id: string; title: string; subtitle: string; badge: string }
  | { kind: 'event'; id: string; title: string; subtitle: string; badge: string; eventType: CalendarEventType }
  | { kind: 'task'; id: string; title: string; subtitle: string; badge: string; completed: boolean }
  | { kind: 'survey'; id: string; title: string; subtitle: string; badge: string }
  | { kind: 'policy'; id: string; title: string; subtitle: string; badge: string }
  | { kind: 'worklog'; id: string; title: string; subtitle: string; badge: string }
  | { kind: 'profile'; id: string; title: string; subtitle: string; badge: string; iconKind: 'device' | 'user' };

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  services,
  projects,
  events,
  tasks,
  surveys,
  policies,
  worklogs,
  persona,
  devices,
  onSelectService,
  onSelectProject,
  onSelectCalendar,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingTrackRef = useRef(false);
  const [scrollMetrics, setScrollMetrics] = useState({
    canScroll: false,
    thumbHeightPct: 100,
    thumbTopPct: 0,
  });

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    if (q) {
      PORTAL_PAGES.filter(
        (pg) =>
          pg.title.toLowerCase().includes(q) ||
          pg.subtitle.toLowerCase().includes(q) ||
          pg.keywords.toLowerCase().includes(q)
      ).forEach((pg) => {
        list.push({
          kind: 'page',
          id: pg.id,
          nav: pg.id,
          title: pg.title,
          subtitle: pg.subtitle,
          badge: 'صفحه',
        });
      });
    }

    services
      .filter(
        (s) =>
          !q ||
          s.persianTitle.toLowerCase().includes(q) ||
          s.englishName.toLowerCase().includes(q) ||
          s.shortTitle.toLowerCase().includes(q) ||
          s.categoryTitle.toLowerCase().includes(q)
      )
      .slice(0, q ? 6 : 4)
      .forEach((s) => {
        list.push({
          kind: 'service',
          id: s.id,
          title: s.englishName,
          subtitle: s.shortTitle,
          badge: s.categoryTitle,
          service: s,
        });
      });

    projects
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.englishTitle.toLowerCase().includes(q) ||
          p.manager.toLowerCase().includes(q)
      )
      .slice(0, q ? 4 : 2)
      .forEach((p) => {
        list.push({
          kind: 'project',
          id: p.id,
          title: p.title,
          subtitle: p.code,
          badge: 'پروژه',
        });
      });

    events
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.organizer.toLowerCase().includes(q) ||
          e.room.toLowerCase().includes(q)
      )
      .slice(0, q ? 4 : 2)
      .forEach((e) => {
        list.push({
          kind: 'event',
          id: e.id,
          title: e.title,
          subtitle: `${formatJalaliDayMonth(e.isoDate)} · ${e.startTime}`,
          badge: 'تقویم',
          eventType: e.type,
        });
      });

    if (q) {
      tasks
        .filter((t) => t.title.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((t) => {
          list.push({
            kind: 'task',
            id: t.id,
            title: t.title,
            subtitle: t.completed ? 'انجام‌شده در دست‌نویس' : 'در دست‌نویس شخصی',
            badge: 'دست‌نویس',
            completed: t.completed,
          });
        });

      surveys
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.department.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((s) => {
          list.push({
            kind: 'survey',
            id: s.id,
            title: s.title,
            subtitle: `${s.department} · مهلت ${s.deadline}`,
            badge: 'نظرسنجی',
          });
        });

      policies
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((p) => {
          list.push({
            kind: 'policy',
            id: p.id,
            title: p.title,
            subtitle: `${p.code} · ${p.category}`,
            badge: 'آیین‌نامه',
          });
        });

      worklogs
        .filter(
          (w) =>
            w.projectTitle.toLowerCase().includes(q) ||
            w.description.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((w) => {
          list.push({
            kind: 'worklog',
            id: w.id,
            title: w.description,
            subtitle: `${w.projectTitle} · ${w.jalaliDate}`,
            badge: 'کارکرد',
          });
        });

      devices
        .filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.ipAddress.toLowerCase().includes(q) ||
            d.macAddress.toLowerCase().includes(q)
        )
        .slice(0, 2)
        .forEach((d) => {
          list.push({
            kind: 'profile',
            id: `dev-${d.id}`,
            title: d.name,
            subtitle: `${d.ipAddress} · دستگاه متصل`,
            badge: 'پروفایل',
            iconKind: 'device',
          });
        });

      if (
        persona.persianName.toLowerCase().includes(q) ||
        persona.department.toLowerCase().includes(q) ||
        persona.positionTitle.toLowerCase().includes(q) ||
        persona.email.toLowerCase().includes(q)
      ) {
        list.push({
          kind: 'profile',
          id: 'persona-card',
          title: persona.persianName,
          subtitle: `${persona.positionTitle} · ${persona.department}`,
          badge: 'پروفایل',
          iconKind: 'user',
        });
      }
    }

    return list;
  }, [query, services, projects, events, tasks, surveys, policies, worklogs, devices, persona]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const updateScrollMetrics = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const { scrollHeight, clientHeight, scrollTop } = el;
    if (scrollHeight <= clientHeight + 2) {
      setScrollMetrics({ canScroll: false, thumbHeightPct: 100, thumbTopPct: 0 });
      return;
    }
    const rawPct = (clientHeight / scrollHeight) * 100;
    const thumbHeightPct = Math.max(18, Math.min(82, rawPct));
    const maxScrollTop = Math.max(1, scrollHeight - clientHeight);
    const progress = Math.min(1, Math.max(0, scrollTop / maxScrollTop));
    const thumbTopPct = progress * (100 - thumbHeightPct);
    setScrollMetrics({ canScroll: true, thumbHeightPct, thumbTopPct });
  }, []);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(updateScrollMetrics);
    window.addEventListener('resize', updateScrollMetrics);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollMetrics);
    };
  }, [open, results.length, updateScrollMetrics]);

  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[data-search-item]');
    const target = items?.[activeIndex];
    if (target) {
      target.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const scrollToTrackClientY = (clientY: number) => {
    const track = trackRef.current;
    const list = listRef.current;
    if (!track || !list) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (clientY - rect.top) / Math.max(1, rect.height))
    );
    const maxScroll = Math.max(0, list.scrollHeight - list.clientHeight);
    list.scrollTop = ratio * maxScroll;
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    isDraggingTrackRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrollToTrackClientY(e.clientY);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingTrackRef.current) return;
    scrollToTrackClientY(e.clientY);
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingTrackRef.current) return;
    isDraggingTrackRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const activateItem = (item: SearchResultItem) => {
    if (item.kind === 'page') onNavigate(item.nav);
    else if (item.kind === 'service') onSelectService(item.id);
    else if (item.kind === 'project') onSelectProject(item.id);
    else if (item.kind === 'event') onSelectCalendar();
    else if (item.kind === 'task') onNavigate('home');
    else if (item.kind === 'survey') onNavigate('surveys');
    else if (item.kind === 'policy') onNavigate('policies');
    else if (item.kind === 'worklog') onNavigate('portfolio');
    else onNavigate('profile');
    onClose();
  };

  const renderPageIcon = (nav: PortalNavId) => {
    if (nav === 'home') return <Home className="size-4" aria-hidden="true" />;
    if (nav === 'portfolio') return <BarChart3 className="size-4" aria-hidden="true" />;
    if (nav === 'projects') return <FolderKanban className="size-4" aria-hidden="true" />;
    if (nav === 'calendar') return <CalendarDays className="size-4" aria-hidden="true" />;
    if (nav === 'profile') return <UserRound className="size-4" aria-hidden="true" />;
    if (nav === 'surveys') return <ClipboardList className="size-4" aria-hidden="true" />;
    return <BookCheck className="size-4" aria-hidden="true" />;
  };

  const renderEventIcon = (type: CalendarEventType) => {
    if (type === 'sprint') return <Sparkles className="size-4" aria-hidden="true" />;
    if (type === 'review') return <Users className="size-4" aria-hidden="true" />;
    if (type === 'deploy') return <Rocket className="size-4" aria-hidden="true" />;
    if (type === 'meeting') return <Video className="size-4" aria-hidden="true" />;
    return <ListTodo className="size-4" aria-hidden="true" />;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      activateItem(results[activeIndex]);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="جست‌وجوی سراسری در پورتال"
      description="دسترسی آنی به تمام صفحات، سرویس‌ها، پروژه‌ها، تقویم، دست‌نویس، نظرسنجی و آیین‌نامه‌ها"
    >
      <div className="space-y-4" onKeyDown={handleKeyDown}>
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          startIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder="نام بخش، سرویس، پروژه، جلسه، تسک، نظرسنجی یا آیین‌نامه..."
        />

        <div className="rounded-md border border-[var(--color-border-default)] bg-[var(--color-surface-nested-faint)] p-2 flex items-stretch gap-2">
          <div
            ref={listRef}
            onScroll={updateScrollMetrics}
            className="flex-1 min-w-0 max-h-[330px] overflow-y-auto space-y-1.5 ds-no-scrollbar"
          >
            {results.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <SearchX
                  className="size-6 mx-auto text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[var(--color-text-primary)]">
                  موردی یافت نشد
                </p>
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                  عبارت جستجو را تغییر دهید.
                </p>
              </div>
            ) : (
              results.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    data-search-item
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => activateItem(item)}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border text-start transition-colors duration-150 ds-focus-ring',
                      selected
                        ? 'ds-active-glass border-[var(--color-border-default)] text-[var(--color-text-primary)]'
                        : 'bg-[var(--color-surface-card)] border-transparent text-[var(--color-text-primary)] hover:bg-[var(--color-ghost-hover)] hover:border-[var(--color-border-subtle)]'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-9 rounded-md bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0">
                        {item.kind === 'service' ? (
                          <ServiceIcon iconKey={item.service.iconKey} className="size-4" />
                        ) : item.kind === 'page' ? (
                          renderPageIcon(item.nav)
                        ) : item.kind === 'project' ? (
                          <FolderKanban className="size-4" aria-hidden="true" />
                        ) : item.kind === 'event' ? (
                          renderEventIcon(item.eventType)
                        ) : item.kind === 'task' ? (
                          item.completed ? (
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                          ) : (
                            <ListTodo className="size-4" aria-hidden="true" />
                          )
                        ) : item.kind === 'survey' ? (
                          <ClipboardList className="size-4" aria-hidden="true" />
                        ) : item.kind === 'policy' ? (
                          <BookCheck className="size-4" aria-hidden="true" />
                        ) : item.kind === 'worklog' ? (
                          <Clock className="size-4" aria-hidden="true" />
                        ) : item.iconKind === 'device' ? (
                          <Laptop className="size-4" aria-hidden="true" />
                        ) : (
                          <UserRound className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          dir={item.kind === 'service' ? 'ltr' : 'rtl'}
                          className={cn(
                            'text-sm font-semibold leading-[21px] truncate',
                            item.kind === 'service' && 'font-en text-end'
                          )}
                        >
                          {item.title}
                        </p>
                        <p
                          dir={item.kind === 'project' ? 'ltr' : 'rtl'}
                          className={cn(
                            'text-xs leading-[18px] text-[var(--color-text-secondary)] truncate',
                            item.kind === 'project' && 'num-ltr text-end'
                          )}
                        >
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={selected ? 'primary' : 'neutral'}>{item.badge}</Badge>
                      {selected && <CornerDownLeft className="size-3.5" aria-hidden="true" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {scrollMetrics.canScroll && (
            <div
              ref={trackRef}
              role="presentation"
              aria-hidden="true"
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onPointerUp={handleTrackPointerUp}
              onPointerCancel={handleTrackPointerUp}
              className="w-1.5 rounded-full bg-[var(--color-scrollbar-track)] relative shrink-0 my-1 cursor-pointer select-none"
            >
              <div
                className="w-full rounded-full bg-[var(--color-scrollbar-thumb)] hover:bg-[var(--color-scrollbar-thumb-hover)] transition-[background-color] duration-150 absolute start-0"
                style={{
                  height: `${scrollMetrics.thumbHeightPct}%`,
                  top: `${scrollMetrics.thumbTopPct}%`,
                }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs leading-[18px] text-[var(--color-text-muted)]">
          <span className="tabular-fa">تعداد نتایج: {toPersianDigits(results.length)}</span>
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpDown className="size-3.5 shrink-0" aria-hidden="true" />
            <span>با جهت‌نما انتخاب و با</span>
            <CornerDownLeft className="size-3.5 shrink-0" aria-hidden="true" />
            <span>باز کنید</span>
          </span>
        </div>
      </div>
    </Dialog>
  );
};
