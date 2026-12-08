import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  Gauge,
  Info,
  Layers,
  Milestone,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { PortalProject, ServiceIconKey, UserRole } from '../types/portal';
import { formatPercent, toPersianDigits } from '../utils/formatters';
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
import { Input } from '../components/ui/FormControls';
import { SlidingTabs } from '../components/ui/SlidingTabs';
import { ServiceIcon } from '../components/ui/ServiceIcon';

interface ProjectsViewProps {
  projects: PortalProject[];
  role: UserRole;
  onEnterProjectWorkspace: (project: PortalProject) => void;
  initialPreviewProjectId?: string | null;
  onClearInitialPreview?: () => void;
}

type ProjectFilterTab = 'active' | 'closed';

const STATUS_BADGE: Record<
  PortalProject['status'],
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral'; icon: React.ReactNode }
> = {
  'on-track': {
    label: 'در مسیر',
    variant: 'success',
    icon: <CheckCircle2 className="size-3" aria-hidden="true" />,
  },
  review: {
    label: 'در حال بازبینی',
    variant: 'warning',
    icon: <Clock className="size-3" aria-hidden="true" />,
  },
  'at-risk': {
    label: 'نیازمند توجه',
    variant: 'danger',
    icon: <AlertTriangle className="size-3" aria-hidden="true" />,
  },
  completed: {
    label: 'تکمیل‌و‌بسته‌شده',
    variant: 'neutral',
    icon: <Archive className="size-3" aria-hidden="true" />,
  },
};

const RISK_SEVERITY_META: Record<
  'low' | 'medium' | 'high',
  { label: string; variant: 'neutral' | 'warning' | 'danger'; icon: React.ReactNode }
> = {
  low: {
    label: 'ریسک پایین',
    variant: 'neutral',
    icon: <Info className="size-3" aria-hidden="true" />,
  },
  medium: {
    label: 'ریسک متوسط',
    variant: 'warning',
    icon: <AlertCircle className="size-3" aria-hidden="true" />,
  },
  high: {
    label: 'ریسک بالا',
    variant: 'danger',
    icon: <AlertTriangle className="size-3" aria-hidden="true" />,
  },
};

const MILESTONE_STATUS_META: Record<
  'done' | 'current' | 'upcoming',
  { label: string; variant: 'success' | 'accent' | 'neutral'; icon: React.ReactNode }
> = {
  done: {
    label: 'تکمیل‌شده',
    variant: 'success',
    icon: <CheckCircle2 className="size-3" aria-hidden="true" />,
  },
  current: {
    label: 'در حال اجرا',
    variant: 'accent',
    icon: <Activity className="size-3" aria-hidden="true" />,
  },
  upcoming: {
    label: 'آتی',
    variant: 'neutral',
    icon: <Clock className="size-3" aria-hidden="true" />,
  },
};

const getTechServiceIconKey = (tech: string): ServiceIconKey | null => {
  const lower = tech.toLowerCase();
  if (lower.includes('gitlab')) return 'gitlab';
  if (lower.includes('headlamp')) return 'headlamp';
  if (lower.includes('openmetadata')) return 'openmetadata';
  if (lower.includes('kubeflow')) return 'kubeflow';
  if (lower.includes('airflow')) return 'airflow';
  if (lower.includes('algodesk')) return 'desk';
  return null;
};

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  role,
  onEnterProjectWorkspace,
  initialPreviewProjectId,
  onClearInitialPreview,
}) => {
  const [filterTab, setFilterTab] = useState<ProjectFilterTab>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const memberProjects = useMemo(
    () => projects.filter((p) => p.isMemberByRole[role]),
    [projects, role]
  );

  useEffect(() => {
    if (!initialPreviewProjectId) return;
    const target = memberProjects.find((p) => p.id === initialPreviewProjectId) ?? null;
    if (target) {
      setFilterTab(target.lifecycle);
      setSelectedProjectId(target.id);
    }
    onClearInitialPreview?.();
  }, [initialPreviewProjectId, memberProjects, onClearInitialPreview]);

  // Reset selected report if active role changes and no longer owns the project
  useEffect(() => {
    if (selectedProjectId && !memberProjects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(null);
    }
  }, [memberProjects, selectedProjectId]);

  const activeCount = useMemo(
    () => memberProjects.filter((p) => p.lifecycle === 'active').length,
    [memberProjects]
  );
  const closedCount = useMemo(
    () => memberProjects.filter((p) => p.lifecycle === 'closed').length,
    [memberProjects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memberProjects.filter((p) => {
      if (p.lifecycle !== filterTab) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.englishTitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.manager.toLowerCase().includes(q)
      );
    });
  }, [memberProjects, filterTab, searchQuery]);

  const selectedProject = useMemo(
    () => memberProjects.find((p) => p.id === selectedProjectId) ?? null,
    [memberProjects, selectedProjectId]
  );

  const renderSegmentedProgress = (progress: number) => {
    const totalSegments = 10;
    const filled = Math.round((progress / 100) * totalSegments);

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs leading-[18px]">
          <span className="text-[var(--color-text-muted)]">پیشرفت اجرایی</span>
          <span className="font-bold text-[var(--color-text-primary)] tabular-fa">
            {formatPercent(progress)}
          </span>
        </div>
        <div
          className="grid grid-cols-10 gap-1"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {Array.from({ length: totalSegments }).map((_, idx) => (
            <span
              key={idx}
              className={cn(
                'h-2 rounded-full transition-colors',
                idx < filled
                  ? 'bg-[var(--color-brand-primary)]'
                  : 'bg-[var(--color-surface-muted)]'
              )}
            />
          ))}
        </div>
      </div>
    );
  };

  // --- Executive Project Report Card View (کارنامه مدیریتی پروژه) ---
  if (selectedProject) {
    const report = selectedProject.executiveReport;
    const statusMeta = STATUS_BADGE[selectedProject.status];
    const progressVariance = selectedProject.progress - report.plannedProgress;
    const budgetPct = Math.min(
      100,
      Math.round((report.budgetUsedHours / Math.max(1, report.budgetTotalHours)) * 100)
    );
    const totalTasks = selectedProject.openTasks + selectedProject.closedTasks;
    const doneMilestones = report.milestones.filter((m) => m.status === 'done').length;
    const ringRadius = 26;
    const ringCircumference = Number((2 * Math.PI * ringRadius).toFixed(2));
    const ringTarget = Number(
      (ringCircumference * (1 - report.healthScore / 100)).toFixed(2)
    );

    return (
      <div className="space-y-6 ds-animate-enter">
        {/* Top Navigation & Management Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 ds-print-hide">
          <Button
            variant="secondary"
            size="sm"
            icon={<ArrowRight className="size-4" aria-hidden="true" />}
            onClick={() => setSelectedProjectId(null)}
          >
            بازگشت به پروژه‌های من
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<Printer className="size-4" aria-hidden="true" />}
              onClick={() => window.print()}
            >
              چاپ کارنامه مدیریتی
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={
                <span className="inline-flex [&_img]:!invert-0 dark:[&_img]:!invert">
                  <ServiceIcon
                    iconKey={selectedProject.workspaceUrl.includes('git') ? 'gitlab' : 'pm'}
                    className="size-4"
                  />
                </span>
              }
              onClick={() => onEnterProjectWorkspace(selectedProject)}
            >
              <span>باز کردن فضای کاری پروژه</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Executive Report Card Banner */}
        <Card
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="p-6 sm:p-7 space-y-6 ds-cascade-item"
        >
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-5 border-b border-[var(--color-border-subtle)]">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={selectedProject.lifecycle === 'closed' ? 'neutral' : 'primary'}
                  icon={
                    selectedProject.lifecycle === 'closed' ? (
                      <Archive className="size-3" aria-hidden="true" />
                    ) : (
                      <Activity className="size-3" aria-hidden="true" />
                    )
                  }
                >
                  کارنامه اجرایی ·{' '}
                  {selectedProject.lifecycle === 'closed' ? 'پروژه بسته شده' : 'پروژه در جریان'}
                </Badge>
                <Badge variant={statusMeta.variant} icon={statusMeta.icon}>
                      {statusMeta.label}
                    </Badge>
                <span
                  dir="ltr"
                  className="num-ltr text-xs font-medium text-[var(--color-text-muted)] px-2 py-0.5 rounded-full bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)]"
                >
                  {selectedProject.code}
                </span>
              </div>

              <h2 className="text-xl font-bold leading-[32px] text-[var(--color-text-primary)]">
                {selectedProject.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs leading-[18px] text-[var(--color-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  <span>حامی اجرایی:</span>
                  <strong className="text-[var(--color-text-primary)]">{report.sponsor}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  <span>مدیر پروژه:</span>
                  <strong className="text-[var(--color-text-primary)]">
                    {selectedProject.manager}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarRange
                    className="size-3.5 text-[var(--color-text-muted)]"
                    aria-hidden="true"
                  />
                  <span>دوره گزارش:</span>
                  <strong className="text-[var(--color-text-primary)] tabular-fa">
                    {report.periodLabel}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  <span>حوزه:</span>
                  <strong className="text-[var(--color-text-primary)]">
                    {selectedProject.category}
                  </strong>
                </span>
              </div>
            </div>

            {/* Executive Health Score Box with Animated Progress Ring (#30) */}
            <div className="shrink-0 rounded-topbar px-5 py-4 bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-default)] flex sm:flex-col items-center justify-between sm:justify-center gap-2.5 text-center min-w-[175px]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
                <Gauge className="size-4" aria-hidden="true" />
                <span>شاخص سلامت پروژه</span>
              </div>

              <div className="relative size-[72px] flex items-center justify-center">
                <svg viewBox="0 0 68 68" className="size-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--color-progress-track)"
                    strokeWidth="5.5"
                  />
                  <circle
                    key={selectedProject.id}
                    cx="34"
                    cy="34"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--color-brand-primary)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    className="ds-progress-ring"
                    style={
                      {
                        '--ring-circumference': ringCircumference,
                        '--ring-target': ringTarget,
                      } as React.CSSProperties
                    }
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center tabular-fa">
                  <span className="text-xl font-bold leading-none text-[var(--color-text-primary)]">
                    {toPersianDigits(report.healthScore)}
                  </span>
                  <span className="text-xs leading-tight text-[var(--color-text-muted)]">
                    از ۱۰۰
                  </span>
                </div>
              </div>

              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                نقش شما: {selectedProject.roleForMember}
              </span>
            </div>
          </div>

          {/* Executive Summary + 3 Business Impact Highlights */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-5 p-4 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                  <Award className="size-4" aria-hidden="true" />
                  <span>خلاصه اجرایی برای مدیریت</span>
                </p>
                <p className="text-sm leading-[23px] text-[var(--color-text-secondary)]">
                  {report.executiveSummary}
                </p>
              </div>
              <div className="pt-2 border-t border-[var(--color-border-subtle)] flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>مرحله فعلی: {selectedProject.sprint}</span>
                <span dir="ltr" className="num-ltr">
                  {selectedProject.englishTitle}
                </span>
              </div>
            </div>

            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {report.businessImpacts.map((impact) => (
                <div
                  key={impact.label}
                  className="p-4 rounded-md bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] flex flex-col justify-between gap-2.5"
                >
                  <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                    {impact.label}
                  </span>
                  <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                    {impact.value}
                  </p>
                  <Badge variant="neutral" className="w-fit tabular-fa">
                    {impact.delta}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* 4 Core Management Scorecards */}
        <div
          style={{ '--stagger-i': 1 } as React.CSSProperties}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 ds-cascade-item"
        >
          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>تحقق پیشرفت در برابر برنامه</span>
              <TrendingUp className="size-4" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2 tabular-fa">
              <span className="text-xl font-bold leading-7 text-[var(--color-text-primary)]">
                {formatPercent(selectedProject.progress)}
              </span>
              <span
                className={cn(
                  'text-xs font-semibold',
                  progressVariance >= 0
                    ? 'text-[var(--color-semantic-success)]'
                    : 'text-[var(--color-semantic-warning)]'
                )}
              >
                {progressVariance >= 0
                  ? `+${toPersianDigits(progressVariance)}٪ جلوتر`
                  : `${toPersianDigits(Math.abs(progressVariance))}٪ انحراف`}
              </span>
            </div>
            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              برنامه مصوب تا امروز: {formatPercent(report.plannedProgress)}
            </p>
          </Card>

          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>مصرف بودجه نفر-ساعت</span>
              <Clock className="size-4" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2 tabular-fa">
              <span className="text-xl font-bold leading-7 text-[var(--color-text-primary)]">
                {toPersianDigits(report.budgetUsedHours)}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">ساعت</span>
              </span>
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                {formatPercent(budgetPct)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--color-progress-track)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--color-accent-primary-solid)] ds-progress-shimmer"
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              سقف بودجه مصوب: {toPersianDigits(report.budgetTotalHours)} نفر-ساعت
            </p>
          </Card>

          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>تحویل تسک‌ها و کیفیت QA</span>
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2 tabular-fa">
              <span className="text-xl font-bold leading-7 text-[var(--color-text-primary)]">
                {toPersianDigits(selectedProject.closedTasks)}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">
                  از {toPersianDigits(totalTasks)}
                </span>
              </span>
              <span className="text-xs font-semibold text-[var(--color-semantic-success)]">
                کیفیت {formatPercent(report.qualityRate)}
              </span>
            </div>
            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              {selectedProject.openTasks > 0
                ? `${toPersianDigits(selectedProject.openTasks)} تسک باز در جریان`
                : 'همه تسک‌ها تحویل و بسته شده'}
            </p>
          </Card>

          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>پایداری SLA و نقاط عطف</span>
              <ShieldCheck className="size-4" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2 tabular-fa">
              <span className="text-xl font-bold leading-7 text-[var(--color-text-primary)]">
                {report.slaUptime}
              </span>
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                {toPersianDigits(doneMilestones)} از {toPersianDigits(report.milestones.length)} فاز
              </span>
            </div>
            <p className="text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
              {toPersianDigits(report.risks.length)} مورد ریسک/نکته مدیریتی ثبت‌شده
            </p>
          </Card>
        </div>

        {/* Milestones Roadmap */}
        <Card
          style={{ '--stagger-i': 2 } as React.CSSProperties}
          className="ds-cascade-item"
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              <Milestone className="size-4 text-[var(--color-text-primary)]" aria-hidden="true" />
              <CardTitle className="text-base">نقاط عطف و زمان‌بندی تحویل (Milestones)</CardTitle>
            </div>
            <CardDescription>
              گزارش وضعیت مراحل کلیدی پروژه و خروجی قابل ارائه در هر فاز
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {report.milestones.map((ms, idx) => {
                const msMeta = MILESTONE_STATUS_META[ms.status];
                return (
                  <div
                    key={ms.id}
                    className={cn(
                      'p-4 rounded-md border space-y-2.5 flex flex-col justify-between',
                      ms.status === 'current'
                        ? 'ds-active-glass border-[var(--color-border-strong)]'
                        : 'bg-[var(--color-surface-nested-soft)] border-[var(--color-border-subtle)]'
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-fa">
                          فاز {toPersianDigits(idx + 1)}
                        </span>
                        <Badge variant={msMeta.variant} icon={msMeta.icon}>
                          {msMeta.label}
                        </Badge>
                      </div>
                      <h4 className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                        {ms.title}
                      </h4>
                      <p className="text-xs leading-[19px] text-[var(--color-text-secondary)]">
                        {ms.deliverable}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)] tabular-fa flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>موعد: {ms.date}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Goals & Risks / Management Decision Split */}
        <div
          style={{ '--stagger-i': 3 } as React.CSSProperties}
          className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch ds-cascade-item"
        >
          <Card className="xl:col-span-5 flex flex-col">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="size-4 text-[var(--color-text-primary)]" aria-hidden="true" />
                <CardTitle className="text-base">اهداف کلیدی و دستاوردها</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-5">
              <ul className="space-y-2.5">
                {selectedProject.goals.map((goal) => (
                  <li
                    key={goal}
                    className="flex items-start gap-2.5 p-3 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] text-sm leading-[21px] text-[var(--color-text-secondary)]"
                  >
                    <CheckCircle2
                      className="size-4 text-[var(--color-text-primary)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                  <Users className="size-3.5" aria-hidden="true" />
                  <span>اعضای تیم و پشته فناوری</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedProject.teamMembers.map((m) => (
                    <span
                      key={m.name}
                      className="h-7 ps-1.5 pe-2.5 rounded-full bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] text-xs inline-flex items-center gap-1.5"
                    >
                      <span className="size-6 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-nested)] text-[var(--color-text-primary)] text-xs font-bold flex items-center justify-center shrink-0">
                        {m.initials}
                      </span>
                      <strong className="text-[var(--color-text-primary)] font-medium">
                        {m.name}
                      </strong>
                      <span dir="ltr" className="num-ltr text-[var(--color-text-muted)]">
                        {m.role}
                      </span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProject.techStack.map((tech) => {
                    const techIconKey = getTechServiceIconKey(tech);
                    return (
                      <Badge
                        key={tech}
                        variant="outline"
                        className="num-ltr"
                        icon={
                          techIconKey ? (
                            <ServiceIcon iconKey={techIconKey} className="size-3.5" />
                          ) : undefined
                        }
                      >
                        {tech}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-7 flex flex-col">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="size-4 text-[var(--color-text-primary)]"
                  aria-hidden="true"
                />
                <CardTitle className="text-base">
                  ریسک‌ها، اقدامات کنترلی و جمع‌بندی مدیریت
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {report.risks.map((risk) => {
                  const rMeta = RISK_SEVERITY_META[risk.severity];
                  return (
                    <div
                      key={risk.id}
                      className="p-4 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
                          {risk.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[var(--color-text-muted)]">
                            مسئول: {risk.owner}
                          </span>
                          <Badge variant={rMeta.variant} icon={rMeta.icon}>
                            {rMeta.label}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs leading-[19px] text-[var(--color-text-secondary)]">
                        <strong>اقدام کنترلی:</strong> {risk.mitigation}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-md ds-active-glass border border-[var(--color-border-strong)] space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-primary)]">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  <span>جمع‌بندی و موضوع تصمیم‌گیری در جلسه مدیریت</span>
                </p>
                <p className="text-sm leading-[22px] text-[var(--color-text-primary)]">
                  {report.managementNote}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // --- Member Projects Grid View (Active vs Closed) ---
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
            پروژه‌های من
          </h2>
          <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
            فهرست پروژه‌های عضو شما؛ با ورود به هر پروژه، کارنامه مدیریتی و شاخص‌های کلیدی نمایش داده می‌شود
          </p>
        </div>

        <div className="w-full lg:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            startIcon={<Search className="size-4" aria-hidden="true" />}
            placeholder="جستجو بر اساس نام، کد یا مدیر پروژه..."
          />
        </div>
      </div>

      <SlidingTabs
        ariaLabel="فیلتر وضعیت پروژه"
        value={filterTab}
        onChange={setFilterTab}
        items={[
          {
            id: 'active',
            label: `پروژه در جریان (${toPersianDigits(activeCount)})`,
            icon: <Activity className="size-3.5" aria-hidden="true" />,
          },
          {
            id: 'closed',
            label: `پروژه بسته شده (${toPersianDigits(closedCount)})`,
            icon: <Archive className="size-3.5" aria-hidden="true" />,
          },
        ]}
      />

      {filteredProjects.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <FolderKanban
            className="size-8 mx-auto text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <p className="text-base font-bold text-[var(--color-text-primary)]">
            پروژه‌ای در این بخش یافت نشد
          </p>
          <p className="text-sm text-[var(--color-text-muted)]">
            عبارت جستجو را پاک کنید یا بین پروژه‌های در جریان و بسته شده جابه‌جا شوید.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const statusMeta = STATUS_BADGE[project.status];
            return (
              <Card
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedProjectId(project.id);
                  }
                }}
                className="flex flex-col justify-between cursor-pointer hover:border-[var(--color-border-strong)] transition-[border-color,box-shadow] ds-focus-ring"
              >
                <CardHeader className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      dir="ltr"
                      className="num-ltr text-xs font-medium text-[var(--color-text-muted)]"
                    >
                      {project.code}
                    </span>
                    <Badge variant={statusMeta.variant} icon={statusMeta.icon}>
                      {statusMeta.label}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg leading-[26px]">
                    {project.title}
                  </CardTitle>
                  <CardDescription>
                    نقش شما:{' '}
                    <strong className="text-[var(--color-text-primary)]">
                      {project.roleForMember}
                    </strong>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {renderSegmentedProgress(project.progress)}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)]">
                      <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                        {project.lifecycle === 'closed' ? 'شاخص سلامت' : 'تسک‌های باز'}
                      </p>
                      <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)] tabular-fa">
                        {project.lifecycle === 'closed'
                          ? `${toPersianDigits(project.executiveReport.healthScore)} از ۱۰۰`
                          : `${toPersianDigits(project.openTasks)} مورد`}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)]">
                      <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                        تسک‌های بسته‌شده
                      </p>
                      <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)] tabular-fa">
                        {toPersianDigits(project.closedTasks)} مورد
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="ds-avatar-stack flex items-center -space-x-2 space-x-reverse">
                      {project.teamMembers.map((member) => (
                        <span
                          key={member.name}
                          title={`${member.name} (${member.role})`}
                          className="size-7 rounded-full border-[1.5px] border-[var(--color-border-strong)] ring-2 ring-[var(--color-surface-card)] bg-[var(--color-surface-nested)] text-[var(--color-text-primary)] text-xs font-semibold flex items-center justify-center shadow-xs"
                        >
                          {member.initials}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                      {project.sprint}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="py-3.5">
                  <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                    مدیر پروژه: {project.manager}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-primary)]">
                    <span>ورود به پروژه</span>
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </span>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
