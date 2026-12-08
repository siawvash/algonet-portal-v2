import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  ListTodo,
  MapPin,
  Plus,
  Rocket,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CalendarEvent,
  CalendarEventType,
  CalendarViewMode,
} from '../types/portal';
import {
  addDaysToIso,
  dateToIso,
  formatGregorianShortFromIso,
  formatJalaliDayMonth,
  getJalaliFromDate,
  getJalaliMonthGrid,
  getJalaliWeekDays,
  isoToDate,
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS,
  parseJalaliString,
  toGregorian,
} from '../utils/jalali';
import { toAsciiDigits, toPersianDigits } from '../utils/formatters';
import { cn } from '../utils/cn';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Field, Input, Select, Textarea } from '../components/ui/FormControls';
import { JalaliDateTimePicker } from '../components/ui/JalaliDateTimePicker';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { SlidingTabs } from '../components/ui/SlidingTabs';

interface CalendarViewProps {
  events: CalendarEvent[];
  todayIso: string;
  organizerName: string;
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onJoinMeeting: (event: CalendarEvent) => void;
  onNotify?: (title: string, description?: string) => void;
}

const EVENT_TYPE_META: Record<
  CalendarEventType,
  {
    label: string;
    dotClass: string;
    chipClass: string;
    pillClass: string;
    cardAccentClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  sprint: {
    label: 'Sprint',
    dotClass: 'bg-[var(--color-accent-primary-solid)]',
    chipClass:
      'bg-[var(--color-accent-primary-bg)] border-[var(--color-accent-primary-border)] text-[var(--color-accent-primary)]',
    pillClass:
      'bg-[var(--color-accent-primary-bg)] border-[var(--color-accent-primary-border)] text-[var(--color-accent-primary)]',
    cardAccentClass: 'ds-event-shadow ds-event-shadow-sprint',
    icon: Sparkles,
  },
  review: {
    label: 'Review',
    dotClass: 'bg-[var(--color-semantic-warning-solid)]',
    chipClass:
      'bg-[var(--color-semantic-warning-bg)] border-[var(--color-semantic-warning-border)] text-[var(--color-semantic-warning)]',
    pillClass:
      'bg-[var(--color-semantic-warning-bg)] border-[var(--color-semantic-warning-border)] text-[var(--color-semantic-warning)]',
    cardAccentClass: 'ds-event-shadow ds-event-shadow-review',
    icon: Users,
  },
  deploy: {
    label: 'Deploy',
    dotClass: 'bg-[var(--color-accent-secondary-solid)]',
    chipClass:
      'bg-[var(--color-accent-secondary-bg)] border-[var(--color-accent-secondary-border)] text-[var(--color-accent-secondary)]',
    pillClass:
      'bg-[var(--color-accent-secondary-bg)] border-[var(--color-accent-secondary-border)] text-[var(--color-accent-secondary)]',
    cardAccentClass: 'ds-event-shadow ds-event-shadow-deploy',
    icon: Rocket,
  },
  meeting: {
    label: 'جلسه',
    dotClass: 'bg-[var(--color-semantic-info-solid)]',
    chipClass:
      'bg-[var(--color-semantic-info-bg)] border-[var(--color-semantic-info-border)] text-[var(--color-semantic-info)]',
    pillClass:
      'bg-[var(--color-semantic-info-bg)] border-[var(--color-semantic-info-border)] text-[var(--color-semantic-info)]',
    cardAccentClass: 'ds-event-shadow ds-event-shadow-meeting',
    icon: Video,
  },
  task: {
    label: 'تسک دست‌نویس',
    dotClass: 'bg-[var(--color-semantic-success-solid)]',
    chipClass:
      'bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)]',
    pillClass:
      'bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)]',
    cardAccentClass: 'ds-event-shadow ds-event-shadow-task',
    icon: ListTodo,
  },
};

type ReminderChannel = 'sms' | 'mattermost' | 'email';

interface ReminderSettings {
  channels: ReminderChannel[];
  leadMinutes: number[];
  customMinutes: number[];
  dailyDigest: boolean;
}

interface UnavailableBlock {
  id: string;
  title: string;
  startJalali: string;
  startTime: string;
  endJalali: string;
  endTime: string;
}

const REMINDER_STORAGE_KEY = 'algonet_calendar_reminders_v1';
const UNAVAIL_STORAGE_KEY = 'algonet_calendar_unavailable_v1';

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  channels: ['email'],
  leadMinutes: [10],
  customMinutes: [],
  dailyDigest: false,
};

const REMINDER_CHANNELS: { id: ReminderChannel; label: string; icon: React.ReactNode }[] = [
  { id: 'sms', label: 'پیامک', icon: <Smartphone className="size-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'mattermost', label: 'مترموست', icon: <ServiceIcon iconKey="chat" className="size-3.5 shrink-0" /> },
  { id: 'email', label: 'ایمیل', icon: <ServiceIcon iconKey="mail" className="size-3.5 shrink-0" /> },
];

const REMINDER_PRESETS: { minutes: number; label: string }[] = [
  { minutes: 0, label: 'زمان شروع' },
  { minutes: 5, label: '۵ دقیقه قبل' },
  { minutes: 10, label: '۱۰ دقیقه قبل' },
  { minutes: 15, label: '۱۵ دقیقه قبل' },
  { minutes: 30, label: '۳۰ دقیقه قبل' },
  { minutes: 60, label: '۱ ساعت قبل' },
  { minutes: 1440, label: '۱ روز قبل' },
];

function isoToJalaliSlash(iso: string): string {
  const j = getJalaliFromDate(isoToDate(iso));
  const mm = String(j.jm).padStart(2, '0');
  const dd = String(j.jd).padStart(2, '0');
  return `${j.jy}/${mm}/${dd}`;
}

function jalaliSlashToIso(jalaliStr: string, fallbackIso: string): string {
  const parsed = parseJalaliString(toAsciiDigits(jalaliStr));
  if (!parsed) return fallbackIso;
  const g = toGregorian(parsed.jy, parsed.jm, parsed.jd);
  return dateToIso(new Date(g.gy, g.gm - 1, g.gd, 12, 0, 0, 0));
}

function readStoredReminders(): ReminderSettings {
  if (typeof window === 'undefined') return DEFAULT_REMINDER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      channels: Array.isArray(parsed.channels) ? parsed.channels : ['email'],
      leadMinutes: Array.isArray(parsed.leadMinutes) ? parsed.leadMinutes : [10],
      customMinutes: Array.isArray(parsed.customMinutes) ? parsed.customMinutes : [],
      dailyDigest: Boolean(parsed.dailyDigest),
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

function readStoredUnavailable(todayIso: string): UnavailableBlock[] {
  const fallback: UnavailableBlock[] = [
    {
      id: 'unavail-1',
      title: 'در دسترس نیستم',
      startJalali: isoToJalaliSlash(addDaysToIso(todayIso, 3)),
      startTime: '08:00',
      endJalali: isoToJalaliSlash(addDaysToIso(todayIso, 3)),
      endTime: '11:30',
    },
  ];
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(UNAVAIL_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

interface PortalCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

const PortalCheckbox: React.FC<PortalCheckboxProps> = ({
  checked,
  onToggle,
  label,
  icon,
  className,
}) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    onClick={onToggle}
    className={cn(
      'inline-flex items-center gap-2 text-xs sm:text-sm leading-[20px] text-[var(--color-text-primary)] select-none rounded-sm px-1 py-0.5 transition-colors hover:text-[var(--color-text-primary)] ds-focus-ring',
      className
    )}
  >
    <span
      aria-hidden="true"
      className={cn(
        'size-[18px] rounded-sm border flex items-center justify-center shrink-0 transition-colors duration-150',
        checked
          ? 'bg-[var(--color-brand-primary)] border-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]'
          : 'bg-[var(--color-surface-card)] border-[var(--color-border-strong)]'
      )}
    >
      {checked && <Check className="size-3" strokeWidth={2} aria-hidden="true" />}
    </span>
    {icon}
    <span className="truncate">{label}</span>
  </button>
);

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  todayIso,
  organizerName,
  onAddEvent,
  onJoinMeeting,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [typeFilter, setTypeFilter] = useState<CalendarEventType | 'all'>('all');
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);

  const selectedDateObj = useMemo(() => isoToDate(selectedIso), [selectedIso]);
  const selectedJalali = useMemo(
    () => getJalaliFromDate(selectedDateObj),
    [selectedDateObj]
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDateIso, setNewDateIso] = useState(todayIso);
  const [newStart, setNewStart] = useState('14:00');
  const [newEnd, setNewEnd] = useState('15:00');
  const [newType, setNewType] = useState<CalendarEventType>('meeting');
  const [newRoom, setNewRoom] = useState('اتاق مجازی Meet #2');
  const [newOnline, setNewOnline] = useState(true);
  const [newDesc, setNewDesc] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Reminder settings modal state
  const [reminders, setReminders] = useState<ReminderSettings>(() => readStoredReminders());
  const [reminderOpen, setReminderOpen] = useState(false);
  const [draftReminders, setDraftReminders] = useState<ReminderSettings>(reminders);
  const [customMinInput, setCustomMinInput] = useState('15');
  const [customMinError, setCustomMinError] = useState<string | null>(null);

  // Unavailable time state & modal state
  const [unavailableBlocks, setUnavailableBlocks] = useState<UnavailableBlock[]>(() =>
    readStoredUnavailable(todayIso)
  );
  const [unavailOpen, setUnavailOpen] = useState(false);
  const [unavailTitle, setUnavailTitle] = useState('در دسترس نیستم');
  const [unavailStartDate, setUnavailStartDate] = useState(() => isoToJalaliSlash(todayIso));
  const [unavailStartTime, setUnavailStartTime] = useState('08:00');
  const [unavailEndDate, setUnavailEndDate] = useState(() => isoToJalaliSlash(todayIso));
  const [unavailEndTime, setUnavailEndTime] = useState('17:00');
  const [unavailError, setUnavailError] = useState<string | null>(null);
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null);

  const filteredEvents = useMemo(() => {
    return events
      .filter((e) => typeFilter === 'all' || e.type === typeFilter)
      .sort((a, b) => {
        if (a.isoDate !== b.isoDate) return a.isoDate.localeCompare(b.isoDate);
        return toAsciiDigits(a.startTime).localeCompare(toAsciiDigits(b.startTime));
      });
  }, [events, typeFilter]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    filteredEvents.forEach((ev) => {
      if (!map[ev.isoDate]) map[ev.isoDate] = [];
      map[ev.isoDate].push(ev);
    });
    return map;
  }, [filteredEvents]);

  const unavailableByDate = useMemo(() => {
    const map: Record<
      string,
      { block: UnavailableBlock; timeRange: string; isoDate: string }[]
    > = {};
    unavailableBlocks.forEach((block) => {
      const startIso = jalaliSlashToIso(block.startJalali, todayIso);
      const endIso = jalaliSlashToIso(block.endJalali, startIso);
      let cursor = startIso;
      for (let guard = 0; guard < 60 && cursor <= endIso; guard += 1) {
        const isFirst = cursor === startIso;
        const isLast = cursor === endIso;
        const timeRange =
          startIso === endIso
            ? `${toPersianDigits(block.startTime)} - ${toPersianDigits(block.endTime)}`
            : isFirst
            ? `از ${toPersianDigits(block.startTime)}`
            : isLast
            ? `تا ${toPersianDigits(block.endTime)}`
            : 'تمام روز';
        if (!map[cursor]) map[cursor] = [];
        map[cursor].push({ block, timeRange, isoDate: cursor });
        if (cursor >= endIso) break;
        cursor = addDaysToIso(cursor, 1);
      }
    });
    return map;
  }, [unavailableBlocks, todayIso]);

  const monthCells = useMemo(
    () => getJalaliMonthGrid(selectedJalali.jy, selectedJalali.jm, todayIso),
    [selectedJalali.jy, selectedJalali.jm, todayIso]
  );

  const weekCells = useMemo(
    () => getJalaliWeekDays(selectedIso, todayIso),
    [selectedIso, todayIso]
  );

  const stepMonth = (delta: number) => {
    let jy = selectedJalali.jy;
    let jm = selectedJalali.jm + delta;
    if (jm > 12) {
      jm = 1;
      jy += 1;
    } else if (jm < 1) {
      jm = 12;
      jy -= 1;
    }
    const g = toGregorian(jy, jm, Math.min(selectedJalali.jd, 29));
    setSelectedIso(dateToIso(new Date(g.gy, g.gm - 1, g.gd, 12, 0, 0, 0)));
  };

  const handlePrev = () => {
    if (viewMode === 'month') stepMonth(-1);
    else if (viewMode === 'week') setSelectedIso((d) => addDaysToIso(d, -7));
    else setSelectedIso((d) => addDaysToIso(d, -1));
  };

  const handleNext = () => {
    if (viewMode === 'month') stepMonth(1);
    else if (viewMode === 'week') setSelectedIso((d) => addDaysToIso(d, 7));
    else setSelectedIso((d) => addDaysToIso(d, 1));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 3) {
      setCreateError('عنوان رویداد باید حداقل ۳ کاراکتر باشد.');
      return;
    }
    setCreateError(null);
    onAddEvent({
      title: newTitle.trim(),
      isoDate: newDateIso,
      startTime: toPersianDigits(toAsciiDigits(newStart)),
      endTime: toPersianDigits(toAsciiDigits(newEnd)),
      organizer: organizerName,
      room: newRoom.trim() || 'اتاق مجازی Meet',
      type: newType,
      isOnline: newOnline,
      meetUrl: newOnline ? 'https://meet.algonet.ir/algonet-room' : undefined,
      description: newDesc.trim() || 'رویداد ثبت‌شده از تقویم واحد پورتال الگونت',
    });
    setNewTitle('');
    setNewDesc('');
    setSelectedIso(newDateIso);
    setCreateOpen(false);
  };

  const openReminderModal = () => {
    setDraftReminders({
      channels: [...reminders.channels],
      leadMinutes: [...reminders.leadMinutes],
      customMinutes: [...reminders.customMinutes],
      dailyDigest: reminders.dailyDigest,
    });
    setCustomMinInput('15');
    setCustomMinError(null);
    setReminderOpen(true);
  };

  const toggleDraftChannel = (ch: ReminderChannel) => {
    setDraftReminders((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((item) => item !== ch)
        : [...prev.channels, ch],
    }));
  };

  const toggleDraftLeadMinute = (minutes: number) => {
    setDraftReminders((prev) => ({
      ...prev,
      leadMinutes: prev.leadMinutes.includes(minutes)
        ? prev.leadMinutes.filter((m) => m !== minutes)
        : [...prev.leadMinutes, minutes],
    }));
  };

  const handleAddCustomMinute = () => {
    const num = Number.parseInt(toAsciiDigits(customMinInput).trim(), 10);
    if (!Number.isFinite(num) || num < 1 || num > 10080) {
      setCustomMinError('لطفاً عددی بین ۱ تا ۱۰۰۸۰ دقیقه وارد کنید.');
      return;
    }
    setCustomMinError(null);
    const isPreset = REMINDER_PRESETS.some((p) => p.minutes === num);
    if (isPreset) {
      setDraftReminders((prev) => ({
        ...prev,
        leadMinutes: prev.leadMinutes.includes(num)
          ? prev.leadMinutes
          : [...prev.leadMinutes, num],
      }));
      return;
    }
    setDraftReminders((prev) => ({
      ...prev,
      customMinutes: prev.customMinutes.includes(num)
        ? prev.customMinutes
        : [...prev.customMinutes, num].sort((a, b) => a - b),
    }));
  };

  const handleSaveReminders = (e: React.FormEvent) => {
    e.preventDefault();
    setReminders(draftReminders);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(draftReminders));
    }
    setReminderOpen(false);
    const totalTriggers =
      draftReminders.leadMinutes.length + draftReminders.customMinutes.length;
    onNotify?.(
      'تنظیمات یادآوری ذخیره شد',
      `${toPersianDigits(draftReminders.channels.length)} روش دریافت و ${toPersianDigits(totalTriggers)} زمان هشدار فعال است`
    );
  };

  const openUnavailModal = () => {
    const anchorJalali = isoToJalaliSlash(selectedIso);
    setUnavailTitle('در دسترس نیستم');
    setUnavailStartDate(anchorJalali);
    setUnavailStartTime('08:00');
    setUnavailEndDate(anchorJalali);
    setUnavailEndTime('17:00');
    setUnavailError(null);
    setDatePickerTarget(null);
    setUnavailOpen(true);
  };

  const handleSaveUnavailable = (e: React.FormEvent) => {
    e.preventDefault();
    const startNorm = toAsciiDigits(unavailStartDate).trim();
    const endNorm = toAsciiDigits(unavailEndDate).trim();
    const startTimeNorm = toAsciiDigits(unavailStartTime).trim();
    const endTimeNorm = toAsciiDigits(unavailEndTime).trim();

    const parsedStart = parseJalaliString(startNorm);
    const parsedEnd = parseJalaliString(endNorm);
    if (!parsedStart || !parsedEnd) {
      setUnavailError('فرمت تاریخ شمسی را به صورت ۱۴۰۵/۰۹/۱۴ وارد کنید.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(startTimeNorm) || !/^\d{2}:\d{2}$/.test(endTimeNorm)) {
      setUnavailError('ساعت شروع و پایان باید با فرمت ۲۴ ساعته معتبر باشد.');
      return;
    }
    const startIso = jalaliSlashToIso(startNorm, todayIso);
    const endIso = jalaliSlashToIso(endNorm, todayIso);
    if (endIso < startIso || (endIso === startIso && endTimeNorm <= startTimeNorm)) {
      setUnavailError('تاریخ و ساعت پایان باید بعد از زمان شروع باشد.');
      return;
    }

    const newBlock: UnavailableBlock = {
      id: `unavail-${Date.now()}`,
      title: unavailTitle.trim() || 'در دسترس نیستم',
      startJalali: startNorm,
      startTime: startTimeNorm,
      endJalali: endNorm,
      endTime: endTimeNorm,
    };
    const nextBlocks = [newBlock, ...unavailableBlocks];
    setUnavailableBlocks(nextBlocks);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(UNAVAIL_STORAGE_KEY, JSON.stringify(nextBlocks));
    }
    setUnavailError(null);
    setSelectedIso(startIso);
    setUnavailOpen(false);
    onNotify?.(
      'زمان عدم دسترسی ثبت شد',
      `${newBlock.title} · ${toPersianDigits(newBlock.startJalali)} (${toPersianDigits(newBlock.startTime)})`
    );
  };

  const handleDeleteUnavailable = (id: string) => {
    const nextBlocks = unavailableBlocks.filter((b) => b.id !== id);
    setUnavailableBlocks(nextBlocks);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(UNAVAIL_STORAGE_KEY, JSON.stringify(nextBlocks));
    }
    onNotify?.('بازه عدم دسترسی حذف شد');
  };

  const renderEventCard = (ev: CalendarEvent) => {
    const meta = EVENT_TYPE_META[ev.type];
    const TypeIcon = meta.icon;

    return (
      <div
        key={ev.id}
        onClick={() => setActiveEvent(ev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setActiveEvent(ev);
          }
        }}
        className={cn(
          'p-4 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] hover:border-[var(--color-border-strong)] cursor-pointer space-y-3 ds-focus-ring',
          meta.cardAccentClass
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'h-6 px-2.5 rounded-full border text-xs leading-[18px] font-semibold inline-flex items-center gap-1.5',
                  meta.pillClass
                )}
              >
                <TypeIcon className="size-3" aria-hidden="true" />
                <span>{meta.label}</span>
              </span>
              <span className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
                {formatJalaliDayMonth(ev.isoDate)}
              </span>
            </div>
            <h4
              className={cn(
                'text-sm font-bold leading-[21px] text-[var(--color-text-primary)]',
                ev.completed && 'line-through opacity-70'
              )}
            >
              {ev.title}
            </h4>
          </div>

          <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] text-xs leading-[18px] font-semibold text-[var(--color-text-primary)] tabular-fa shrink-0">
            <Clock className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
            <span>
              {ev.startTime} - {ev.endTime}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs leading-[18px] text-[var(--color-text-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <User className="size-3.5" aria-hidden="true" />
              <span>{ev.organizer}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              <span>{ev.room}</span>
            </span>
          </div>

          {ev.isOnline && (
            <Button
              variant="primary"
              size="mini"
              icon={<Video className="size-3.5" aria-hidden="true" />}
              onClick={(e) => {
                e.stopPropagation();
                onJoinMeeting(ev);
              }}
            >
              ورود به جلسه
            </Button>
          )}
        </div>
      </div>
    );
  };

  const renderUnavailableCard = (
    block: UnavailableBlock,
    timeRange: string,
    jalaliDayLabel: string
  ) => (
    <div
      key={`unavail-${block.id}`}
      className="p-3.5 rounded-md border border-[var(--color-semantic-error-border)] bg-[var(--color-surface-card)] space-y-2 ds-event-shadow ds-event-shadow-unavailable"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="h-6 px-2.5 rounded-full border border-[var(--color-semantic-error-border)] bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] text-xs leading-[18px] font-semibold inline-flex items-center gap-1.5">
              <CalendarOff className="size-3" aria-hidden="true" />
              <span>عدم دسترسی</span>
            </span>
            <span className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              {jalaliDayLabel}
            </span>
          </div>
          <h4 className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
            {block.title}
          </h4>
        </div>

        <span className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] text-xs leading-[18px] font-semibold text-[var(--color-text-primary)] tabular-fa shrink-0">
          <Clock className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
          <span>{timeRange}</span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 text-xs leading-[18px]">
        <span className="text-[var(--color-text-muted)]">
          نمایش به صورت «مشغول» برای همکاران
        </span>
        <button
          type="button"
          onClick={() => handleDeleteUnavailable(block.id)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-semantic-error-text)] transition-colors ds-focus-ring rounded px-1.5 py-0.5"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          <span>حذف</span>
        </button>
      </div>
    </div>
  );

  const renderCompactUnavailableBar = () => (
    <Card className="px-3.5 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarOff
            className="size-3.5 text-[var(--color-text-muted)] shrink-0"
            aria-hidden="true"
          />
          <span className="text-xs font-bold leading-[18px] text-[var(--color-text-primary)]">
            زمان عدم دسترسی
          </span>
          {unavailableBlocks.length > 0 && (
            <span className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              ({toPersianDigits(unavailableBlocks.length)} مورد)
            </span>
          )}
        </div>

        <Button
          variant="outline"
          size="mini"
          icon={<Plus className="size-3" aria-hidden="true" />}
          onClick={openUnavailModal}
        >
          ثبت زمان عدم دسترسی
        </Button>
      </div>

      {unavailableBlocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {unavailableBlocks.map((block) => (
            <span
              key={block.id}
              className="inline-flex items-center gap-1.5 h-7 ps-2.5 pe-1 rounded-full border border-[var(--color-semantic-error-border)] bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] text-xs leading-[18px] tabular-fa"
            >
              <button
                type="button"
                onClick={() => setSelectedIso(jalaliSlashToIso(block.startJalali, todayIso))}
                className="inline-flex items-center gap-1.5 ds-focus-ring rounded-full"
              >
                <CalendarOff className="size-3 shrink-0" aria-hidden="true" />
                <span className="font-semibold">{block.title}</span>
                <span className="opacity-80">
                  {toPersianDigits(block.startJalali)} · {toPersianDigits(block.startTime)}–
                  {block.endJalali === block.startJalali
                    ? toPersianDigits(block.endTime)
                    : `${toPersianDigits(block.endJalali)} ${toPersianDigits(block.endTime)}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteUnavailable(block.id)}
                aria-label={`حذف ${block.title}`}
                className="relative after:content-[''] after:absolute after:-inset-2 size-5 rounded-full inline-flex items-center justify-center hover:bg-[var(--color-surface-card-translucent)] transition-colors ds-focus-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </Card>
  );

  const selectedDayEvents = eventsByDate[selectedIso] ?? [];
  const selectedDayUnavailable = unavailableByDate[selectedIso] ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
            تقویم واحد جلالی
          </h2>
          <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
            تقویم یکپارچه شمسی با زیرنویس میلادی و اتصال مستقیم به اتاق‌های جلسه آنلاین (Meet)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            icon={<Bell className="size-4" aria-hidden="true" />}
            onClick={openReminderModal}
          >
            تنظیمات یادآوری
          </Button>
          <Button
            variant="primary"
            icon={<Plus className="size-4" aria-hidden="true" />}
            onClick={() => {
              setNewDateIso(selectedIso);
              setCreateError(null);
              setCreateOpen(true);
            }}
          >
            رویداد جدید
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrev}
                aria-label="بازه قبلی"
                className="px-2.5"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedIso(todayIso)}
              >
                امروز
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNext}
                aria-label="بازه بعدی"
                className="px-2.5"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="px-2">
              <span className="text-base font-bold leading-6 text-[var(--color-text-primary)]">
                {JALALI_MONTH_NAMES[selectedJalali.jm - 1]} {toPersianDigits(selectedJalali.jy)}
              </span>
              <span dir="ltr" className="num-ltr text-xs text-[var(--color-text-muted)] ms-2">
                ({formatGregorianShortFromIso(selectedIso)})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SlidingTabs
              size="sm"
              ariaLabel="حالت نمایش تقویم"
              value={viewMode}
              onChange={setViewMode}
              items={[
                { id: 'month', label: 'ماهانه', icon: <CalendarDays className="size-3.5" aria-hidden="true" /> },
                { id: 'week', label: 'هفتگی', icon: <CalendarRange className="size-3.5" aria-hidden="true" /> },
                { id: 'day', label: 'روزانه', icon: <CalendarClock className="size-3.5" aria-hidden="true" /> },
                { id: 'schedule', label: 'برنامه', icon: <List className="size-3.5" aria-hidden="true" /> },
              ]}
            />

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={cn(
                  'h-7 px-3 rounded-full text-xs leading-[18px] border transition-colors ds-focus-ring',
                  typeFilter === 'all'
                    ? 'ds-active-glass border-[var(--color-accent-primary-border)] text-[var(--color-accent-primary)] font-semibold'
                    : 'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] font-medium hover:border-[var(--color-border-default)]'
                )}
              >
                همه
              </button>
              {(Object.keys(EVENT_TYPE_META) as CalendarEventType[]).map((key) => {
                const meta = EVENT_TYPE_META[key];
                const TypeIcon = meta.icon;
                const active = typeFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTypeFilter(key)}
                    className={cn(
                      'h-7 px-2.5 rounded-full text-xs leading-[18px] font-medium border inline-flex items-center gap-1.5 transition-colors ds-focus-ring',
                      active
                        ? meta.pillClass
                        : 'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-default)]'
                    )}
                  >
                    <TypeIcon className="size-3 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {viewMode === 'month' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            <div className="xl:col-span-8">
              <Card className="overflow-hidden h-full">
                <div className="grid grid-cols-7 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-soft)]">
                  {JALALI_WEEKDAYS.map((dayName, idx) => (
                    <div
                      key={dayName}
                      className={cn(
                        'py-2.5 px-2 text-center text-xs leading-[18px] font-bold',
                        idx === 6 ? 'text-[var(--color-semantic-error-text)]' : 'text-[var(--color-text-primary)]'
                      )}
                    >
                      <span className="hidden sm:inline">{dayName}</span>
                      <span className="sm:hidden">{dayName.slice(0, 1)}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 divide-x divide-y divide-x-reverse divide-[var(--color-border-subtle)]">
                  {monthCells.map((cell) => {
                    const dayEvents = eventsByDate[cell.isoDate] ?? [];
                    const dayUnavail = unavailableByDate[cell.isoDate] ?? [];
                    const totalDayItems = dayUnavail.length + dayEvents.length;
                    const isSelected = cell.isoDate === selectedIso;

                    return (
                      <button
                        key={cell.isoDate}
                        type="button"
                        onClick={() => setSelectedIso(cell.isoDate)}
                        className={cn(
                          'min-h-[82px] sm:min-h-[96px] p-1.5 sm:p-2 flex flex-col justify-between text-start transition-colors ds-focus-ring',
                          !cell.isCurrentMonth && 'opacity-45 bg-[var(--color-surface-nested-faint)]',
                          isSelected
                            ? 'ds-active-glass'
                            : 'bg-[var(--color-surface-card)] hover:bg-[var(--color-ghost-hover)]'
                        )}
                      >
                        <div className="w-full flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              'size-6 rounded-full text-xs font-bold flex items-center justify-center tabular-fa',
                              cell.isToday &&
                                'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]',
                              !cell.isToday && cell.isHoliday && 'text-[var(--color-semantic-error-text)]'
                            )}
                          >
                            {toPersianDigits(cell.jd)}
                          </span>
                          <span
                            dir="ltr"
                            className="num-ltr text-xs leading-[18px] hidden sm:inline text-[var(--color-text-muted)]"
                          >
                            {cell.gd} {cell.gregorianMonthShort}
                          </span>
                        </div>

                        {totalDayItems > 0 && (
                          <div className="w-full space-y-1 pt-1">
                            {dayUnavail.slice(0, 2).map((u) => (
                              <div
                                key={u.block.id}
                                className="flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-[var(--color-semantic-error-border)] bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] text-xs leading-[18px] truncate"
                              >
                                <CalendarOff className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate hidden md:inline">{u.block.title}</span>
                                <span className="md:hidden tabular-fa">
                                  {toPersianDigits(u.block.startTime)}
                                </span>
                              </div>
                            ))}
                            {dayEvents
                              .slice(0, Math.max(0, 2 - dayUnavail.length))
                              .map((ev) => (
                                <div
                                  key={ev.id}
                                  className={cn(
                                    'flex items-center gap-1 px-2 py-0.5 rounded-sm border text-xs leading-[18px] truncate',
                                    EVENT_TYPE_META[ev.type].chipClass
                                  )}
                                >
                                  {ev.completed ? (
                                    <Check
                                      className="size-3 shrink-0"
                                      strokeWidth={2}
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        'size-1.5 rounded-full shrink-0',
                                        EVENT_TYPE_META[ev.type].dotClass
                                      )}
                                    />
                                  )}
                                  <span
                                    className={cn(
                                      'truncate hidden md:inline',
                                      ev.completed && 'opacity-85 line-through decoration-current/50'
                                    )}
                                  >
                                    {ev.title}
                                  </span>
                                  <span className="md:hidden tabular-fa">{ev.startTime}</span>
                                </div>
                              ))}
                            {totalDayItems > 2 && (
                              <span className="block text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa px-1">
                                +{toPersianDigits(totalDayItems - 2)} مورد دیگر
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>

            <div className="xl:col-span-4 xl:relative min-h-[340px] xl:min-h-0">
              <Card
                id="calendar-selected-day-card"
                className="h-full xl:absolute xl:inset-0 flex flex-col overflow-hidden"
              >
                <CardHeader className="pb-3 border-b border-[var(--color-border-subtle)] shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {formatJalaliDayMonth(selectedIso)}
                    </CardTitle>
                    <span dir="ltr" className="num-ltr text-xs text-[var(--color-text-muted)]">
                      {formatGregorianShortFromIso(selectedIso)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent
                  className={cn(
                    'flex-1 min-h-0 overflow-y-auto space-y-3 pt-4',
                    selectedDayEvents.length + selectedDayUnavailable.length > 2 &&
                      'pb-7 [mask-image:linear-gradient(to_bottom,black_calc(100%-30px),transparent_100%)]'
                  )}
                >
                  {selectedDayEvents.length === 0 && selectedDayUnavailable.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <CalendarDays
                        className="size-7 mx-auto text-[var(--color-text-muted)]"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-medium text-[var(--color-text-primary)]">
                        رویدادی در این روز ثبت نشده است
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setNewDateIso(selectedIso);
                          setCreateOpen(true);
                        }}
                      >
                        افزودن جلسه برای این روز
                      </Button>
                    </div>
                  ) : (
                    <>
                      {selectedDayUnavailable.map((u) =>
                        renderUnavailableCard(
                          u.block,
                          u.timeRange,
                          formatJalaliDayMonth(selectedIso)
                        )
                      )}
                      {selectedDayEvents.map((ev) => renderEventCard(ev))}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {renderCompactUnavailableBar()}
        </div>
      )}

      {viewMode === 'week' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
            {weekCells.map((day) => {
              const list = eventsByDate[day.isoDate] ?? [];
              const dayUnavail = unavailableByDate[day.isoDate] ?? [];
              return (
                <Card
                  key={day.isoDate}
                  className={cn(
                    'p-3.5 space-y-3',
                    day.isToday && 'border-[var(--color-border-strong)]'
                  )}
                >
                  <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
                    <div>
                      <p
                        className={cn(
                          'text-sm font-bold',
                          day.isHoliday
                            ? 'text-[var(--color-semantic-error-text)]'
                            : 'text-[var(--color-text-primary)]'
                        )}
                      >
                        {JALALI_WEEKDAYS[day.weekdayIndex]}
                      </p>
                      <p className="text-xs leading-[18px] text-[var(--color-text-secondary)] tabular-fa">
                        {toPersianDigits(day.jd)} {JALALI_MONTH_NAMES[day.jm - 1]}
                      </p>
                    </div>
                    <span dir="ltr" className="num-ltr text-xs text-[var(--color-text-muted)]">
                      {day.gd} {day.gregorianMonthShort}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {list.length === 0 && dayUnavail.length === 0 ? (
                      <p className="text-xs leading-[18px] text-[var(--color-text-muted)] py-4 text-center">
                        بدون جلسه
                      </p>
                    ) : (
                      <>
                        {dayUnavail.map((u) => (
                          <div
                            key={u.block.id}
                            className="p-2.5 rounded-md border border-[var(--color-semantic-error-border)] bg-[var(--color-surface-nested-soft)] space-y-1.5 ds-event-shadow ds-event-shadow-unavailable"
                          >
                            <span className="h-[22px] px-2 rounded-full border border-[var(--color-semantic-error-border)] bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                              <CalendarOff className="size-3 shrink-0" aria-hidden="true" />
                              <span>عدم دسترسی</span>
                            </span>
                            <p className="text-xs font-bold leading-[18px] text-[var(--color-text-primary)]">
                              {u.block.title}
                            </p>
                            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
                              {u.timeRange}
                            </p>
                          </div>
                        ))}
                        {list.map((ev) => {
                          const EvTypeIcon = EVENT_TYPE_META[ev.type].icon;
                          return (
                          <div
                            key={ev.id}
                            onClick={() => setActiveEvent(ev)}
                            className={cn(
                              'p-2.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-soft)] hover:border-[var(--color-border-default)] cursor-pointer space-y-1.5',
                              EVENT_TYPE_META[ev.type].cardAccentClass
                            )}
                          >
                            <span
                              className={cn(
                                'h-[22px] px-2 rounded-full border text-xs font-semibold inline-flex items-center gap-1',
                                EVENT_TYPE_META[ev.type].pillClass
                              )}
                            >
                              <EvTypeIcon className="size-3 shrink-0" aria-hidden="true" />
                              <span>{EVENT_TYPE_META[ev.type].label}</span>
                            </span>
                            <p
                              className={cn(
                                'text-xs font-bold leading-[18px] text-[var(--color-text-primary)]',
                                ev.completed && 'line-through opacity-70'
                              )}
                            >
                              {ev.title}
                            </p>
                            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
                              {ev.startTime} - {ev.endTime}
                            </p>
                            {ev.isOnline && (
                              <Button
                                variant="primary"
                                size="mini"
                                icon={<Video className="size-3" aria-hidden="true" />}
                                className="w-full"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onJoinMeeting(ev);
                                }}
                              >
                                ورود به Meet
                              </Button>
                            )}
                          </div>
                          );
                        })}
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {renderCompactUnavailableBar()}
        </div>
      )}

      {viewMode === 'day' && (
        <div className="space-y-3">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-border-subtle)]">
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                برنامه روز {formatJalaliDayMonth(selectedIso)}
              </h3>
              <span dir="ltr" className="num-ltr text-sm text-[var(--color-text-muted)]">
                {formatGregorianShortFromIso(selectedIso)}
              </span>
            </div>
            {selectedDayEvents.length === 0 && selectedDayUnavailable.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CalendarDays
                  className="size-7 mx-auto text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <p className="text-sm text-[var(--color-text-muted)]">
                  برای این روز رویدادی ثبت نشده است.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayUnavailable.map((u) =>
                  renderUnavailableCard(
                    u.block,
                    u.timeRange,
                    formatJalaliDayMonth(selectedIso)
                  )
                )}
                {selectedDayEvents.map((ev) => renderEventCard(ev))}
              </div>
            )}
          </Card>

          {renderCompactUnavailableBar()}
        </div>
      )}

      {viewMode === 'schedule' && (
        <div className="space-y-3">
          {filteredEvents.length === 0 &&
          (typeFilter !== 'all' || unavailableBlocks.length === 0) ? (
            <Card className="p-10 text-center space-y-2">
              <CalendarDays
                className="size-7 mx-auto text-[var(--color-text-muted)]"
                aria-hidden="true"
              />
              <p className="text-sm text-[var(--color-text-muted)]">
                رویدادی مطابق فیلتر انتخاب‌شده وجود ندارد.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {typeFilter === 'all' &&
                unavailableBlocks.map((block) =>
                  renderUnavailableCard(
                    block,
                    block.endJalali === block.startJalali
                      ? `${toPersianDigits(block.startTime)} - ${toPersianDigits(block.endTime)}`
                      : `${toPersianDigits(block.startJalali)} ${toPersianDigits(block.startTime)} تا ${toPersianDigits(block.endJalali)} ${toPersianDigits(block.endTime)}`,
                    formatJalaliDayMonth(jalaliSlashToIso(block.startJalali, todayIso))
                  )
                )}
              {filteredEvents.map((ev) => renderEventCard(ev))}
            </div>
          )}

          {renderCompactUnavailableBar()}
        </div>
      )}

      <Dialog
        open={Boolean(activeEvent)}
        onClose={() => setActiveEvent(null)}
        mobileSheet
        title={activeEvent?.title ?? 'جزئیات رویداد'}
        description={
          activeEvent
            ? `${formatJalaliDayMonth(activeEvent.isoDate)} · ${activeEvent.startTime} تا ${activeEvent.endTime}`
            : undefined
        }
      >
        {activeEvent && (() => {
          const ActiveTypeIcon = EVENT_TYPE_META[activeEvent.type].icon;
          return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'h-6 px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5',
                  EVENT_TYPE_META[activeEvent.type].pillClass
                )}
              >
                <ActiveTypeIcon className="size-3 shrink-0" aria-hidden="true" />
                <span>{EVENT_TYPE_META[activeEvent.type].label}</span>
              </span>
              <span dir="ltr" className="num-ltr text-xs text-[var(--color-text-muted)]">
                {formatGregorianShortFromIso(activeEvent.isoDate)}
              </span>
            </div>

            <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
              {activeEvent.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-soft)]">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <User className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>برگزارکننده</span>
                </p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {activeEvent.organizer}
                </p>
              </div>
              <div className="p-3 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-soft)]">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>محل / اتاق جلسه</span>
                </p>
                <p className="text-sm font-semibold text-[var(--color-text-primary)] mt-0.5">
                  {activeEvent.room}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
              <Button variant="outline" onClick={() => setActiveEvent(null)}>
                بستن
              </Button>
              {activeEvent.isOnline && (
                <Button
                  variant="primary"
                  icon={<Video className="size-4" aria-hidden="true" />}
                  onClick={() => {
                    onJoinMeeting(activeEvent);
                    setActiveEvent(null);
                  }}
                >
                  ورود مستقیم به جلسه (Meet)
                </Button>
              )}
            </div>
          </div>
          );
        })()}
      </Dialog>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        mobileSheet
        title="ثبت رویداد جدید در تقویم واحد"
        description="ایجاد جلسه آنلاین، اسپرینت یا دیپلوی در تقویم جلالی"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <Field id="ev-title" label="عنوان رویداد" required error={createError ?? undefined}>
            <Input
              id="ev-title"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (createError) setCreateError(null);
              }}
              error={Boolean(createError)}
              placeholder="مثلاً: جلسه هماهنگی نسخه ۴.۳"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field id="ev-date" label="تاریخ میلادی مرجع">
              <Input
                id="ev-date"
                type="date"
                dir="ltr"
                className="num-ltr text-start"
                value={newDateIso}
                onChange={(e) => setNewDateIso(e.target.value)}
              />
            </Field>
            <Field id="ev-start" label="ساعت شروع">
              <Input
                id="ev-start"
                dir="ltr"
                className="num-ltr text-start"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
              />
            </Field>
            <Field id="ev-end" label="ساعت پایان">
              <Input
                id="ev-end"
                dir="ltr"
                className="num-ltr text-start"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field id="ev-type" label="نوع رویداد">
              <Select
                id="ev-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as CalendarEventType)}
              >
                <option value="meeting">جلسه (Meeting)</option>
                <option value="sprint">اسپرینت (Sprint)</option>
                <option value="review">بازبینی (Review)</option>
                <option value="deploy">استقرار (Deploy)</option>
                <option value="task">تسک دست‌نویس (Task)</option>
              </Select>
            </Field>
            <Field id="ev-room" label="اتاق جلسه / محل">
              <Input
                id="ev-room"
                value={newRoom}
                onChange={(e) => setNewRoom(e.target.value)}
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={newOnline}
              onChange={(e) => setNewOnline(e.target.checked)}
              className="size-4 accent-[var(--color-brand-primary)] rounded"
            />
            <ServiceIcon iconKey="meet" className="size-4 shrink-0" />
            <span>ایجاد لینک مستقیم اتاق جلسه آنلاین (Algonet Meet)</span>
          </label>

          <Field id="ev-desc" label="توضیحات">
            <Textarea
              id="ev-desc"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="دستور جلسه یا نکات مرتبط..."
            />
          </Field>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ثبت در تقویم
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal 1: تنظیمات یادآوری من */}
      <Dialog
        open={reminderOpen}
        onClose={() => setReminderOpen(false)}
        mobileSheet
        maxWidthClass="md:max-w-[560px]"
        title="تنظیمات یادآوری من"
        description="همه تاریخ‌ها شمسی و ساعت‌ها به وقت تهران هستند."
      >
        <form onSubmit={handleSaveReminders} className="space-y-5">
          <p className="text-xs leading-[18px] text-[var(--color-text-secondary)]">
            این تنظیمات فقط برای حساب شماست و با بسته بودن مرورگر نیز اجرا می‌شود.
          </p>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
              روش دریافت
            </h3>
            <div className="flex flex-wrap items-center gap-4">
              {REMINDER_CHANNELS.map((ch) => (
                <PortalCheckbox
                  key={ch.id}
                  checked={draftReminders.channels.includes(ch.id)}
                  onToggle={() => toggleDraftChannel(ch.id)}
                  label={ch.label}
                  icon={ch.icon}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
              پیش از هر جلسه
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {REMINDER_PRESETS.map((preset) => (
                <PortalCheckbox
                  key={preset.minutes}
                  checked={draftReminders.leadMinutes.includes(preset.minutes)}
                  onToggle={() => toggleDraftLeadMinute(preset.minutes)}
                  label={preset.label}
                />
              ))}
            </div>

            {draftReminders.customMinutes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {draftReminders.customMinutes.map((mins) => (
                  <span
                    key={mins}
                    className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-default)] text-xs font-medium text-[var(--color-text-primary)] tabular-fa"
                  >
                    <span>{toPersianDigits(mins)} دقیقه قبل</span>
                    <button
                      type="button"
                      aria-label={`حذف یادآور ${toPersianDigits(mins)} دقیقه قبل`}
                      onClick={() =>
                        setDraftReminders((prev) => ({
                          ...prev,
                          customMinutes: prev.customMinutes.filter((m) => m !== mins),
                        }))
                      }
                      className="text-[var(--color-text-muted)] hover:text-[var(--color-semantic-error-text)] transition-colors ds-focus-ring rounded-full"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <Field
            id="reminder-custom-min"
            label="زمان دلخواه به دقیقه"
            error={customMinError ?? undefined}
          >
            <div className="flex items-center gap-2">
              <Input
                id="reminder-custom-min"
                dir="ltr"
                className="num-ltr text-start"
                value={customMinInput}
                onChange={(e) => {
                  setCustomMinInput(e.target.value);
                  if (customMinError) setCustomMinError(null);
                }}
                error={Boolean(customMinError)}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddCustomMinute}
                className="shrink-0"
              >
                افزودن
              </Button>
            </div>
          </Field>

          <div className="rounded-md border border-[var(--color-border-default)] bg-[var(--color-surface-nested-soft)] p-3.5">
            <PortalCheckbox
              checked={draftReminders.dailyDigest}
              onToggle={() =>
                setDraftReminders((prev) => ({ ...prev, dailyDigest: !prev.dailyDigest }))
              }
              label="خلاصه روزانه جلسات"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button type="button" variant="outline" onClick={() => setReminderOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ذخیره تنظیمات
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal 2: ثبت زمان عدم دسترسی */}
      <Dialog
        open={unavailOpen}
        onClose={() => {
          if (datePickerTarget) return;
          setUnavailOpen(false);
        }}
        mobileSheet
        maxWidthClass="md:max-w-[580px]"
        title="ثبت زمان عدم دسترسی"
        description="همه تاریخ‌ها شمسی و ساعت‌ها به وقت تهران هستند."
      >
        <form onSubmit={handleSaveUnavailable} className="space-y-4">
          <p className="text-xs leading-[18px] text-[var(--color-text-secondary)]">
            در این بازه برای دیگران مشغول نمایش داده می‌شوید. این ثبت، درخواست یا تأیید مرخصی اداری نیست.
          </p>

          <Field id="unavail-title" label="عنوان خصوصی">
            <Input
              id="unavail-title"
              value={unavailTitle}
              onChange={(e) => setUnavailTitle(e.target.value)}
              placeholder="در دسترس نیستم"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <Field id="unavail-start-date" label="تاریخ شروع">
                <div className="flex items-center gap-2">
                  <Input
                    id="unavail-start-date"
                    dir="ltr"
                    className="num-ltr text-start"
                    value={unavailStartDate}
                    onChange={(e) => {
                      setUnavailStartDate(e.target.value);
                      if (unavailError) setUnavailError(null);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="انتخاب تاریخ شروع از تقویم شمسی"
                    className="px-2.5 shrink-0"
                    onClick={() => setDatePickerTarget('start')}
                  >
                    <CalendarDays className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </Field>
            </div>
            <div className="sm:col-span-5">
              <Field id="unavail-start-time" label="ساعت شروع">
                <Input
                  id="unavail-start-time"
                  type="time"
                  dir="ltr"
                  className="num-ltr text-start"
                  value={unavailStartTime}
                  onChange={(e) => {
                    setUnavailStartTime(e.target.value);
                    if (unavailError) setUnavailError(null);
                  }}
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <Field id="unavail-end-date" label="تاریخ پایان">
                <div className="flex items-center gap-2">
                  <Input
                    id="unavail-end-date"
                    dir="ltr"
                    className="num-ltr text-start"
                    value={unavailEndDate}
                    onChange={(e) => {
                      setUnavailEndDate(e.target.value);
                      if (unavailError) setUnavailError(null);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="انتخاب تاریخ پایان از تقویم شمسی"
                    className="px-2.5 shrink-0"
                    onClick={() => setDatePickerTarget('end')}
                  >
                    <CalendarDays className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </Field>
            </div>
            <div className="sm:col-span-5">
              <Field id="unavail-end-time" label="ساعت پایان">
                <Input
                  id="unavail-end-time"
                  type="time"
                  dir="ltr"
                  className="num-ltr text-start"
                  value={unavailEndTime}
                  onChange={(e) => {
                    setUnavailEndTime(e.target.value);
                    if (unavailError) setUnavailError(null);
                  }}
                />
              </Field>
            </div>
          </div>

          <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
            ساعت‌ها به صورت ۲۴ ساعته و به وقت تهران هستند؛ برای نمونه ۱۰:۰۰ تا ۱۱:۰۰.
          </p>

          {unavailError && (
            <p role="alert" className="text-xs font-semibold text-[var(--color-semantic-error-text)]">
              {unavailError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button type="button" variant="outline" onClick={() => setUnavailOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ثبت بازه
            </Button>
          </div>
        </form>
      </Dialog>

      <JalaliDateTimePicker
        open={datePickerTarget !== null}
        onClose={() => setDatePickerTarget(null)}
        title={datePickerTarget === 'start' ? 'انتخاب تاریخ و ساعت شروع' : 'انتخاب تاریخ و ساعت پایان'}
        todayIso={todayIso}
        initialDateIso={
          datePickerTarget === 'start'
            ? jalaliSlashToIso(unavailStartDate, selectedIso)
            : jalaliSlashToIso(unavailEndDate, selectedIso)
        }
        initialTime={datePickerTarget === 'start' ? unavailStartTime : unavailEndTime}
        onConfirm={(pickedIso, pickedTime) => {
          if (pickedIso) {
            const jStr = isoToJalaliSlash(pickedIso);
            if (datePickerTarget === 'start') {
              setUnavailStartDate(jStr);
            } else {
              setUnavailEndDate(jStr);
            }
          }
          if (pickedTime) {
            if (datePickerTarget === 'start') {
              setUnavailStartTime(pickedTime);
            } else {
              setUnavailEndTime(pickedTime);
            }
          }
          setUnavailError(null);
          setDatePickerTarget(null);
        }}
      />
    </div>
  );
};
