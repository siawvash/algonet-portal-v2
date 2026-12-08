import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  Flag,
  Pencil,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { PersonalNote, PersonalTask, ToastMessage } from '../../types/portal';
import {
  createInitialPersonalTasks,
  INITIAL_PERSONAL_NOTES,
} from '../../data/portalData';
import {
  addDaysToIso,
  formatTaskDueDisplay,
} from '../../utils/jalali';
import { toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input, Textarea } from '../ui/FormControls';
import { JalaliDateTimePicker } from '../ui/JalaliDateTimePicker';
import { SlidingTabs } from '../ui/SlidingTabs';

interface PersonalWorkspaceWidgetProps {
  activeTab: 'tasks' | 'notes';
  onChangeTab: (tab: 'tasks' | 'notes') => void;
  todayIso: string;
  tasks?: PersonalTask[];
  onChangeTasks?: React.Dispatch<React.SetStateAction<PersonalTask[]>>;
  onNotify?: (title: string, description?: string, action?: ToastMessage['action']) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  compact?: boolean;
  className?: string;
}

type PickerTarget = 'new' | { taskId: string } | null;

const TASKS_STORAGE_KEY = 'algonet-dastyar-tasks';
const NOTES_STORAGE_KEY = 'algonet-dastyar-notes';

const PRIORITY_META: Record<
  PersonalTask['priority'],
  { label: string; badgeClass: string }
> = {
  high: {
    label: 'فوری',
    badgeClass:
      'bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-text)] border-[var(--color-semantic-error-border)]',
  },
  medium: {
    label: 'متوسط',
    badgeClass:
      'bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning)] border-[var(--color-semantic-warning-border)]',
  },
  normal: {
    label: 'عادی',
    badgeClass:
      'bg-[var(--color-surface-card)] text-[var(--color-text-secondary)] border-[var(--color-border-default)]',
  },
};

function resolveTaskDateIso(task: PersonalTask, todayIso: string): string | undefined {
  if (task.dueDateIso) return task.dueDateIso;
  if (task.dueLabel === 'امروز') return todayIso;
  if (task.dueLabel === 'فردا') return addDaysToIso(todayIso, 1);
  return undefined;
}

export const PersonalWorkspaceWidget: React.FC<PersonalWorkspaceWidgetProps> = ({
  activeTab,
  onChangeTab,
  todayIso,
  tasks: controlledTasks,
  onChangeTasks,
  onNotify,
  collapsed = false,
  onToggleCollapse,
  compact = false,
  className,
}) => {
  // --- Tasks State (Dastyar To-Do List, controlled by App when provided for Calendar sync) ---
  const [internalTasks, setInternalTasks] = useState<PersonalTask[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((t: PersonalTask) => ({
            ...t,
            dueDateIso: resolveTaskDateIso(t, todayIso),
          }));
        }
      }
    } catch {
      // fallback
    }
    return createInitialPersonalTasks(todayIso);
  });

  const tasks = controlledTasks ?? internalTasks;
  const setTasks = onChangeTasks ?? setInternalTasks;

  useEffect(() => {
    if (controlledTasks !== undefined) return;
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(internalTasks));
    } catch {
      // ignore
    }
  }, [controlledTasks, internalTasks]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newPriority, setNewPriority] = useState<PersonalTask['priority']>('normal');
  const [newDueDateIso, setNewDueDateIso] = useState<string | undefined>(todayIso);
  const [newDueTime, setNewDueTime] = useState<string | undefined>(undefined);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    const item: PersonalTask = {
      id: `pt-${Date.now()}`,
      title: trimmed,
      completed: false,
      priority: newPriority,
      dueDateIso: newDueDateIso,
      dueTime: newDueTime,
      pinned: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [item, ...prev]);
    setNewTaskTitle('');
    const dueText = formatTaskDueDisplay(item.dueDateIso, item.dueTime, todayIso);
    if (item.dueDateIso) {
      onNotify?.('تسک در دست‌نویس و تقویم ثبت شد', dueText ?? undefined);
    } else {
      onNotify?.('تسک جدید اضافه شد', trimmed);
    }
  };

  const cyclePriority = () => {
    setNewPriority((prev) =>
      prev === 'normal' ? 'medium' : prev === 'medium' ? 'high' : 'normal'
    );
  };

  const toggleTaskComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const toggleTaskPin = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t))
    );
  };

  const deleteTask = (id: string) => {
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const target = tasks[idx];
    setTasks((prev) => prev.filter((t) => t.id !== id));
    onNotify?.('تسک حذف شد', target.title, {
      label: 'بازگردانی',
      onClick: () => {
        setTasks((prev) => {
          if (prev.some((t) => t.id === target.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(idx, next.length), 0, target);
          return next;
        });
      },
    });
  };

  const clearCompletedTasks = () => {
    const snapshot = tasks;
    const removedCount = snapshot.filter((t) => t.completed).length;
    if (removedCount === 0) return;
    setTasks((prev) => prev.filter((t) => !t.completed));
    onNotify?.(
      'کارهای انجام‌شده پاک‌سازی شدند',
      `${toPersianDigits(removedCount)} تسک حذف شد`,
      {
        label: 'بازگردانی',
        onClick: () => setTasks(snapshot),
      }
    );
  };

  const startEditTask = (task: PersonalTask) => {
    setEditingTaskId(task.id);
    setEditingTitle(task.title);
  };

  const saveEditTask = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t))
      );
    }
    setEditingTaskId(null);
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const remainingCount = Math.max(0, tasks.length - completedCount);
  const completionPct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((t) => {
      if (taskFilter === 'pending') return !t.completed;
      if (taskFilter === 'done') return t.completed;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return 0;
    });
  }, [tasks, taskFilter]);

  const pickerInitialValues = useMemo(() => {
    if (pickerTarget === 'new') {
      return {
        title: 'تنظیم تاریخ و ساعت تسک جدید',
        dateIso: newDueDateIso,
        time: newDueTime,
      };
    }
    if (pickerTarget && typeof pickerTarget === 'object') {
      const found = tasks.find((t) => t.id === pickerTarget.taskId);
      if (found) {
        return {
          title: 'تنظیم زمان از تقویم',
          dateIso: resolveTaskDateIso(found, todayIso),
          time: found.dueTime,
        };
      }
    }
    return {
      title: 'تنظیم تاریخ و ساعت',
      dateIso: todayIso,
      time: undefined,
    };
  }, [pickerTarget, newDueDateIso, newDueTime, tasks, todayIso]);

  // --- Notes State (Dastyar Scratchpad Tabs) ---
  const [notes, setNotes] = useState<PersonalNote[]>(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_PERSONAL_NOTES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  const [activeNoteId, setActiveNoteId] = useState<string>(() => notes[0]?.id ?? 'pn-1');
  const [renamingNoteId, setRenamingNoteId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0];

  const handleUpdateNoteContent = (content: string) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, content, updatedAt: 'ذخیره شد' } : n
      )
    );
  };

  const handleAddNoteTab = () => {
    const nextNum = notes.length + 1;
    const created: PersonalNote = {
      id: `pn-${Date.now()}`,
      title: `یادداشت ${toPersianDigits(nextNum)}`,
      content: '',
      updatedAt: 'جدید',
    };
    setNotes((prev) => [...prev, created]);
    setActiveNoteId(created.id);
  };

  const handleDeleteNoteTab = (id: string) => {
    if (notes.length <= 1) return;
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (activeNoteId === id && remaining[0]) {
      setActiveNoteId(remaining[0].id);
    }
  };

  const handleSaveRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, title: trimmed } : n))
      );
    }
    setRenamingNoteId(null);
  };

  const wordCount = activeNote
    ? activeNote.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const newDuePreview = formatTaskDueDisplay(newDueDateIso, newDueTime, todayIso);

  if (collapsed && onToggleCollapse) {
    return (
      <div
        className={cn(
          'ds-info-card-gradient rounded-lg py-3.5 px-2.5 flex flex-col items-center justify-between h-full w-full lg:w-[66px]',
          className
        )}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="باز کردن دست‌نویس"
          title="باز کردن دست‌نویس"
          className="size-9 rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-card)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-primary)] inline-flex items-center justify-center transition-colors ds-focus-ring shrink-0"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="باز کردن پنل دست‌نویس"
          className="bg-transparent border-none text-[var(--color-text-primary)] cursor-pointer flex flex-col items-center gap-3 py-2 ds-focus-ring rounded-xl"
        >
          <StickyNote className="size-[18px]" aria-hidden="true" />
          <span
            className="text-sm font-bold whitespace-nowrap"
            style={{ writingMode: 'vertical-rl' }}
          >
            دست‌نویس
          </span>
        </button>

        <span className="h-[26px] min-w-[28px] px-2 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-default)] text-xs font-bold text-[var(--color-text-secondary)] inline-flex items-center justify-center tabular-fa shrink-0">
          {toPersianDigits(remainingCount)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'ds-info-card-gradient flex flex-col h-full overflow-hidden',
        compact
          ? 'rounded-lg p-3.5 sm:p-4 gap-2.5 min-h-[380px] lg:min-h-0'
          : 'rounded-chrome p-5 gap-4 min-h-[520px]',
        className
      )}
    >
      {/* Integrated Header Inside Card */}
      <div
        className={cn(
          'flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] shrink-0',
          compact ? 'pb-2.5' : 'pb-3.5 gap-3'
        )}
      >
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <span
            className={cn(
              'bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-text-primary)] shrink-0',
              compact ? 'size-7 rounded-sm' : 'size-9 rounded-md'
            )}
          >
            <StickyNote className={compact ? 'size-3.5' : 'size-[18px]'} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              className={cn(
                'font-bold text-[var(--color-text-primary)] whitespace-nowrap',
                compact ? 'text-sm leading-[22px]' : 'text-lg leading-[26px]'
              )}
            >
              دست‌نویس
            </h2>
            {!compact && (
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                کارهای روزانه و یادداشت سریع
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <SlidingTabs
            size="sm"
            ariaLabel="حالت دست‌نویس"
            value={activeTab}
            onChange={onChangeTab}
            items={[
              { id: 'tasks', label: 'کارها' },
              { id: 'notes', label: 'یادداشت' },
            ]}
          />
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="بستن پنل دست‌نویس"
              title="جمع‌کردن دست‌نویس"
              className="hidden lg:inline-flex size-7 rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-card)] hover:bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] items-center justify-center transition-colors ds-focus-ring shrink-0"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {activeTab === 'tasks' ? (
        <div className={cn('flex-1 flex flex-col min-h-0', compact ? 'gap-2.5' : 'gap-3.5')}>
          {/* Quick Add Task Form */}
          <form onSubmit={handleAddTask} className="space-y-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <Input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="افزودن کار جدید…"
                aria-label="افزودن کار جدید"
                inputSize="sm"
                className="flex-1"
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                aria-label="افزودن کار"
                disabled={!newTaskTitle.trim()}
                className={cn(
                  'px-3 shrink-0',
                  newTaskTitle.trim() &&
                    'ds-active-glass border-[var(--color-border-default)] hover:border-[var(--color-border-strong)]'
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs leading-[18px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={cyclePriority}
                  className="min-h-[26px] py-0.5 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-medium inline-flex items-center gap-1 transition-colors ds-focus-ring"
                >
                  <Flag className="size-3" aria-hidden="true" />
                  <span>اولویت: {PRIORITY_META[newPriority].label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTarget('new')}
                  className="min-h-[26px] py-0.5 px-2.5 rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] font-medium inline-flex items-center gap-1.5 tabular-fa transition-colors ds-focus-ring"
                >
                  <CalendarClock className="size-3 text-[var(--color-text-secondary)]" aria-hidden="true" />
                  <span>{newDuePreview ?? 'تنظیم زمان از تقویم'}</span>
                </button>
              </div>
              <span className="text-[var(--color-text-secondary)] font-medium tabular-fa">
                {toPersianDigits(completedCount)}/{toPersianDigits(tasks.length)}
              </span>
            </div>
          </form>

          {/* Filter Strip (Roomy 3-pill strip; bulk clear lives in anchored footer) */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border-subtle)] shrink-0">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'همه' },
                  { id: 'pending', label: 'مانده' },
                  { id: 'done', label: 'انجام‌شده' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id)}
                  className={cn(
                    'h-7 px-3 rounded-full text-xs leading-[18px] border transition-colors ds-focus-ring',
                    taskFilter === f.id
                      ? 'ds-active-glass border-[var(--color-border-default)] text-[var(--color-text-primary)] font-semibold'
                      : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tasks List — Flex-1 fills entire column height with smooth bottom scroll fade */}
          <div
            className={cn(
              'flex-1 overflow-y-auto space-y-2.5 pe-0.5 min-h-0',
              visibleTasks.length > 2 &&
                'pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-26px),transparent_100%)]'
            )}
          >
            {visibleTasks.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-md border border-dashed border-[var(--color-border-default)] space-y-1.5">
                <p className="text-sm font-medium text-[var(--color-text-primary)]">
                  کاری برای نمایش وجود ندارد
                </p>
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                  از کادر بالا کارهای روزانه خود را سریع اضافه کنید.
                </p>
              </div>
            ) : (
              visibleTasks.map((task) => {
                const isEditing = editingTaskId === task.id;
                const pMeta = PRIORITY_META[task.priority];
                const dueDisplay = formatTaskDueDisplay(
                  task.dueDateIso,
                  task.dueTime,
                  todayIso,
                  task.dueLabel
                );

                return (
                  <div
                    key={task.id}
                    className={cn(
                      'group p-3 rounded-md transition-colors duration-200 space-y-2 ds-animate-enter',
                      task.completed
                        ? 'bg-[var(--color-surface-nested-faint)]'
                        : 'bg-[var(--color-surface-nested-faint)] hover:bg-[var(--color-surface-nested-soft)]'
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={task.completed ? 'برگرداندن به باقی‌مانده' : 'انجام شد'}
                        className={cn(
                          'relative after:content-[\'\'] after:absolute after:-inset-2 mt-0.5 size-5 rounded-full border flex items-center justify-center shrink-0 active:scale-90 transition-[background-color,border-color,color,transform] duration-200 ds-focus-ring',
                          task.completed
                            ? 'ds-check-pop bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success)]'
                            : 'border-[var(--color-border-strong)] hover:border-[var(--color-border-focus)] bg-[var(--color-surface-card)]'
                        )}
                      >
                        {task.completed && (
                          <svg
                            viewBox="0 0 14 14"
                            className="size-3.5"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M3 7.3L5.7 10L11 4.2"
                              stroke="currentColor"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="ds-check-path"
                            />
                          </svg>
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <input
                            autoFocus
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onBlur={() => saveEditTask(task.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditTask(task.id);
                              if (e.key === 'Escape') setEditingTaskId(null);
                            }}
                            className="w-full px-2 py-1 rounded-sm bg-[var(--color-surface-card)] border border-[var(--color-border-focus)] text-xs leading-[18px] text-[var(--color-text-primary)] ds-focus-ring"
                          />
                        ) : (
                          <p
                            onDoubleClick={() => startEditTask(task)}
                            className={cn(
                              'text-sm leading-[20px] break-words cursor-text',
                              task.completed
                                ? 'line-through text-[var(--color-text-muted)]'
                                : 'text-[var(--color-text-primary)]'
                            )}
                          >
                            {task.title}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 ps-7">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'min-h-[24px] py-0.5 px-2.5 rounded-full border text-xs font-medium leading-[18px] inline-flex items-center',
                            pMeta.badgeClass
                          )}
                        >
                          {pMeta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ taskId: task.id })}
                          title="تنظیم یا تغییر تاریخ و ساعت از تقویم"
                          className={cn(
                            'min-h-[24px] py-0.5 px-2.5 rounded-full border text-xs font-medium leading-[18px] inline-flex items-center gap-1 tabular-fa transition-colors ds-focus-ring',
                            dueDisplay
                              ? 'bg-[var(--color-surface-card)] border-[var(--color-border-default)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)]'
                              : 'bg-transparent border-dashed border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                          )}
                        >
                          <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                          <span>{dueDisplay ?? 'تنظیم زمان'}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => toggleTaskPin(task.id)}
                          aria-label={task.pinned ? 'برداشتن پین' : 'پین کردن در بالا'}
                          className={cn(
                            'size-8 max-md:size-11 inline-flex items-center justify-center rounded-md hover:bg-[var(--color-surface-hover)] ds-focus-ring',
                            task.pinned
                              ? 'text-[var(--color-text-primary)]'
                              : 'text-[var(--color-text-muted)]'
                          )}
                        >
                          <Pin
                            className={cn('size-3.5', task.pinned && 'fill-current')}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditTask(task)}
                          aria-label="ویرایش کار"
                          className="size-8 max-md:size-11 inline-flex items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] ds-focus-ring"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          aria-label="حذف کار"
                          className="size-8 max-md:size-11 inline-flex items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-semantic-error-bg)] hover:text-[var(--color-semantic-error-text)] transition-colors ds-focus-ring"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Anchored Progress Summary Footer (eliminates dead bottom space) */}
          <div className="mt-auto pt-3 border-t border-[var(--color-border-subtle)] space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs leading-[18px]">
              <span className="font-medium text-[var(--color-text-primary)] tabular-fa truncate">
                {toPersianDigits(completedCount)} از {toPersianDigits(tasks.length)} انجام‌شده
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[var(--color-text-secondary)] tabular-fa">
                  {toPersianDigits(remainingCount)} مانده
                </span>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearCompletedTasks}
                    aria-label="پاک‌سازی کارهای انجام‌شده"
                    title="پاک‌سازی کارهای انجام‌شده"
                    className="h-7 max-md:min-h-[36px] px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-xs leading-[16px] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-semantic-error-border)] hover:bg-[var(--color-semantic-error-bg)] hover:text-[var(--color-semantic-error-text)] transition-colors ds-focus-ring whitespace-nowrap"
                  >
                    پاک‌سازی ({toPersianDigits(completedCount)})
                  </button>
                )}
              </div>
            </div>
            <div
              className="h-1.5 w-full rounded-full bg-[var(--color-progress-track)] overflow-hidden"
              aria-hidden="true"
            >
              <div
                className={cn(
                  'h-full rounded-full transition-[width,background-color] duration-300 ease-out ds-progress-shimmer',
                  completionPct >= 100
                    ? 'bg-[var(--color-semantic-success)]'
                    : 'bg-[var(--color-brand-primary)]'
                )}
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Scratchpad / Notes (یادداشت‌ها) */
        <div className="flex-1 flex flex-col gap-3 min-h-0">
          {/* Note Tabs Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
            {notes.map((note) => {
              const isSelected = activeNote?.id === note.id;
              const isRenaming = renamingNoteId === note.id;

              return (
                <div
                  key={note.id}
                  className={cn(
                    'inline-flex items-center gap-1 h-7 px-2.5 rounded-full border text-xs leading-[18px] shrink-0 transition-colors',
                    isSelected
                      ? 'ds-active-glass border-[var(--color-border-default)] text-[var(--color-text-primary)] font-medium'
                      : 'bg-[var(--color-surface-nested-soft)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  )}
                >
                  {isRenaming ? (
                    <input
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => handleSaveRename(note.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(note.id);
                        if (e.key === 'Escape') setRenamingNoteId(null);
                      }}
                      className="w-24 bg-transparent outline-none text-xs"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveNoteId(note.id)}
                      onDoubleClick={() => {
                        setRenamingNoteId(note.id);
                        setRenameDraft(note.title);
                      }}
                      className="truncate max-w-[110px] ds-focus-ring rounded"
                    >
                      {note.title}
                    </button>
                  )}

                  {isSelected && notes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteNoteTab(note.id)}
                      aria-label="حذف یادداشت"
                      className="size-4 inline-flex items-center justify-center rounded-full opacity-90 hover:opacity-100"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddNoteTab}
              aria-label="یادداشت جدید"
              className="size-7 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] inline-flex items-center justify-center shrink-0 ds-focus-ring"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeNote && (
            <>
              <Textarea
                value={activeNote.content}
                onChange={(e) => handleUpdateNoteContent(e.target.value)}
                className={cn(
                  'flex-1 resize-none text-sm leading-[22px]',
                  compact ? 'min-h-[120px]' : 'min-h-[260px]'
                )}
                placeholder="چرک‌نویس، نکات جلسات یا یادآوری‌های فوری را اینجا بنویسید..."
              />

              <div className="mt-auto pt-2 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs leading-[18px] text-[var(--color-text-muted)] shrink-0">
                <span className="tabular-fa">
                  {toPersianDigits(wordCount)} کلمه · {toPersianDigits(activeNote.content.length)} کاراکتر · ذخیره خودکار
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeNote.content).catch(() => {});
                      setCopiedNote(true);
                      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
                      copyTimerRef.current = window.setTimeout(() => setCopiedNote(false), 1600);
                      onNotify?.('متن یادداشت کپی شد');
                    }}
                    className={cn(
                      'h-7 px-2 rounded-sm inline-flex items-center gap-1 active:scale-95 transition-[background-color,color,transform] duration-150 ds-focus-ring',
                      copiedNote
                        ? 'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success)] font-medium'
                        : 'hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]'
                    )}
                  >
                    {copiedNote ? (
                      <>
                        <Check className="size-3.5 ds-check-pop" aria-hidden="true" />
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>کپی</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateNoteContent('')}
                    className="h-7 px-2 rounded-sm hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                  >
                    <Eraser className="size-3.5" aria-hidden="true" />
                    <span>پاک</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Jalali Calendar & Time Picker Dialog for Tasks */}
      <JalaliDateTimePicker
        open={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        title={pickerInitialValues.title}
        initialDateIso={pickerInitialValues.dateIso}
        initialTime={pickerInitialValues.time}
        todayIso={todayIso}
        onConfirm={(dateIso, time) => {
          if (pickerTarget === 'new') {
            setNewDueDateIso(dateIso);
            setNewDueTime(time);
            return;
          }
          if (pickerTarget && typeof pickerTarget === 'object') {
            setTasks((prev) =>
              prev.map((t) =>
                t.id === pickerTarget.taskId
                  ? { ...t, dueDateIso: dateIso, dueTime: time, dueLabel: undefined }
                  : t
              )
            );
            const label = formatTaskDueDisplay(dateIso, time, todayIso);
            onNotify?.(
              'زمان تسک به‌روزرسانی شد',
              label ?? 'زمان تسک حذف شد'
            );
          }
        }}
      />
    </div>
  );
};
