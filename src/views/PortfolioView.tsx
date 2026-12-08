import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CalendarOff,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  Flame,
  LayoutGrid,
  PieChart,
  Plus,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  TimeRangeId,
  WorkLogEntry,
} from '../types/portal';
import { PORTFOLIO_BY_RANGE } from '../data/portalData';
import { formatHours, formatPercent, toPersianDigits } from '../utils/formatters';
import {
  addDaysToIso,
  dateToIso,
  getJalaliFromDate,
  getPersianWeekdayIndex,
  isoToDate,
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS,
  JALALI_WEEKDAYS_SHORT,
  jalaaliMonthLength,
  parseJalaliString,
  toGregorian,
} from '../utils/jalali';
import { cn } from '../utils/cn';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/FormControls';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { SlidingTabs } from '../components/ui/SlidingTabs';

interface PortfolioViewProps {
  worklogs: WorkLogEntry[];
  addedWorklogHours: number;
  onOpenQuickWorklog: () => void;
}

type PortfolioChartMode = 'trend' | 'heatmap';
type TrendScaleMode = 'weekly' | 'monthly';
type HeatmapScaleMode = 'season' | 'year';

interface TrendDayPoint {
  isoDate: string;
  shortLabel: string;
  fullLabel: string;
  showTick: boolean;
  attendance: number;
  worklog: number;
  meetings: number;
  isToday: boolean;
  isFuture: boolean;
}

interface HeatmapCell {
  isoDate: string;
  weekdayIndex: number;
  jalaliLabel: string;
  attendance: number;
  worklog: number;
  meetings: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
  isOutsideScope?: boolean;
}

interface HeatmapDayCell extends HeatmapCell {
  dayNum: number;
}

interface HeatmapMonthBucket {
  key: string;
  label: string;
  year: number;
  month: number;
  totalHours: number;
  activeDays: number;
  leadingEmpty: number;
  cells: HeatmapDayCell[];
}

const CHART_MODES: { id: PortfolioChartMode; label: string; icon: React.ReactNode }[] = [
  { id: 'trend', label: 'روند', icon: <TrendingUp className="size-3.5" aria-hidden="true" /> },
  { id: 'heatmap', label: 'تراکم', icon: <LayoutGrid className="size-3.5" aria-hidden="true" /> },
];

const TREND_SCALES: { id: TrendScaleMode; label: string }[] = [
  { id: 'weekly', label: 'هفتگی' },
  { id: 'monthly', label: 'ماهانه' },
];

const HEATMAP_SCALES: { id: HeatmapScaleMode; label: string }[] = [
  { id: 'season', label: 'فصل' },
  { id: 'year', label: 'سال' },
];

const JALALI_SEASON_NAMES = ['بهار', 'تابستان', 'پاییز', 'زمستان'] as const;

const HEATMAP_LEVEL_VARS: Record<HeatmapCell['level'], string> = {
  0: 'var(--heatmap-l0)',
  1: 'var(--heatmap-l1)',
  2: 'var(--heatmap-l2)',
  3: 'var(--heatmap-l3)',
  4: 'var(--heatmap-l4)',
};

const TREND_SVG_W = 640;
const TREND_SVG_H = 236;
const PLOT_LEFT = 42;
const PLOT_RIGHT = 598;
const PLOT_TOP = 16;
const PLOT_BOTTOM = 202;

/** Deterministic daily attendance/worklog/meeting values shared by Trend & 53-Week Heatmap */
function computeDayActivity(
  isoDate: string,
  todayIso: string,
  addedWorklogHours: number
): {
  weekdayIndex: number;
  jalaliLabel: string;
  attendance: number;
  worklog: number;
  meetings: number;
  level: HeatmapCell['level'];
  isToday: boolean;
  isFuture: boolean;
} {
  const dt = isoToDate(isoDate);
  const j = getJalaliFromDate(dt);
  const wd = getPersianWeekdayIndex(dt);
  const isToday = isoDate === todayIso;
  const isFuture = isoDate > todayIso;
  const jalaliLabel = `${JALALI_WEEKDAYS[wd]}، ${toPersianDigits(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]} ${toPersianDigits(j.jy)}`;

  if (isFuture) {
    return {
      weekdayIndex: wd,
      jalaliLabel,
      attendance: 0,
      worklog: 0,
      meetings: 0,
      level: 0,
      isToday,
      isFuture: true,
    };
  }

  // Deterministic pseudo-random wave per Jalali date
  const seed = j.jy * 31 + j.jm * 37 + j.jd * 17 + wd * 13;
  const hash = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  const hash2 = Math.abs(Math.sin(seed * 78.233) * 19341.123) % 1;

  let attendance = 0;
  let worklog = 0;
  let meetings = 0;

  if (wd === 6) {
    // Friday rest day
    attendance = 0;
    worklog = 0;
    meetings = 0;
  } else if (wd === 5) {
    // Thursday occasional half-day sprint support
    if (hash > 0.68) {
      attendance = Number((3.6 + hash2 * 1.4).toFixed(1));
      worklog = Number((attendance * 0.88).toFixed(1));
      meetings = 0.5;
    }
  } else if (hash < 0.06 && !isToday) {
    // Occasional leave / day off
    attendance = 0;
    worklog = 0;
    meetings = 0;
  } else if (hash < 0.17 && !isToday) {
    // Light day
    attendance = Number((4.8 + hash2 * 1.4).toFixed(1));
    worklog = Number((attendance * (0.76 + hash2 * 0.14)).toFixed(1));
    meetings = Number((0.5 + hash2 * 0.8).toFixed(1));
  } else {
    // Regular or high-focus workday
    attendance = Number((7.2 + hash * 2.5).toFixed(1));
    const cov = 0.78 + hash2 * 0.2;
    worklog = Number(Math.min(9.6, attendance * cov).toFixed(1));
    meetings = Number((0.5 + hash2 * 1.8).toFixed(1));
  }

  if (isToday && addedWorklogHours > 0) {
    worklog = Number((worklog + addedWorklogHours).toFixed(1));
    attendance = Math.max(attendance, Number(Math.min(10.5, worklog + 0.5).toFixed(1)));
  }

  const level: HeatmapCell['level'] =
    worklog <= 0
      ? 0
      : worklog <= 3.8
      ? 1
      : worklog <= 6.4
      ? 2
      : worklog <= 8.1
      ? 3
      : 4;

  return {
    weekdayIndex: wd,
    jalaliLabel,
    attendance,
    worklog,
    meetings,
    level,
    isToday,
    isFuture: false,
  };
}

/** Builds a non-overshooting smooth cubic Bezier path through chart coordinates */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${(p.x - 24).toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 24).toFixed(1)} ${p.y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const dx = (p1.x - p0.x) * 0.45;
    d += ` C ${(p0.x + dx).toFixed(1)} ${p0.y.toFixed(1)}, ${(p1.x - dx).toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

/** Builds a closed area path under a smooth curve down to baselineY */
function buildSmoothAreaPath(points: { x: number; y: number }[], baselineY: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    const xStart = p.x - 24;
    const xEnd = p.x + 24;
    return `M ${xStart.toFixed(1)} ${p.y.toFixed(1)} L ${xEnd.toFixed(1)} ${p.y.toFixed(1)} L ${xEnd.toFixed(1)} ${baselineY.toFixed(1)} L ${xStart.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  }
  const curve = buildSmoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${curve} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
}

const TIME_RANGES: { id: TimeRangeId; label: string; icon: React.ReactNode }[] = [
  { id: 'week', label: 'این هفته', icon: <Calendar className="size-3.5" aria-hidden="true" /> },
  { id: 'month', label: 'این ماه', icon: <CalendarDays className="size-3.5" aria-hidden="true" /> },
  { id: 'custom', label: 'بازه دلخواه', icon: <CalendarRange className="size-3.5" aria-hidden="true" /> },
];

const DONUT_PALETTE = [
  'var(--color-accent-primary-solid)',
  'var(--color-accent-secondary-solid)',
  'var(--color-semantic-success-solid)',
  'var(--color-semantic-warning-solid)',
  'var(--color-semantic-info-solid)',
] as const;

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  worklogs,
  addedWorklogHours,
  onOpenQuickWorklog,
}) => {
  const [range, setRange] = useState<TimeRangeId>('month');
  const [scale, setScale] = useState<TrendScaleMode>('weekly');
  const [heatmapScale, setHeatmapScale] = useState<HeatmapScaleMode>('year');
  const [chartMode, setChartMode] = useState<PortfolioChartMode>('trend');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [seasonOffset, setSeasonOffset] = useState(0);
  const [customStart, setCustomStart] = useState('۱۴۰۵/۰۸/۰۱');
  const [customEnd, setCustomEnd] = useState('۱۴۰۵/۰۹/۰۱');
  const [customError, setCustomError] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [hoveredHeatCell, setHoveredHeatCell] = useState<HeatmapCell | null>(null);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);

  const triggerRangeChange = (nextRange: TimeRangeId) => {
    setRange(nextRange);
    setCustomError(null);
    setHoveredPointIdx(null);
    setHoveredHeatCell(null);
  };

  useEffect(() => {
    if (range === 'week') {
      setScale('weekly');
      setWeekOffset(0);
    } else if (range === 'month') {
      setScale('monthly');
      setMonthOffset(0);
    }
  }, [range]);

  const handleApplyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parseJalaliString(customStart) || !parseJalaliString(customEnd)) {
      setCustomError('تاریخ شروع و پایان را با فرمت معتبر جلالی (۱۴۰۵/۰۸/۰۱) وارد کنید.');
      return;
    }
    setCustomError(null);
  };

  const dataset = PORTFOLIO_BY_RANGE[range];

  const effectiveWorklogHours = dataset.worklogHours + addedWorklogHours;
  const coveragePct = Math.min(
    100,
    Math.round((effectiveWorklogHours / dataset.attendanceHours) * 100)
  );

  // Weekly (Saturday -> Friday) or Full Jalali Monthly (Day 1 -> 29/30/31) Trend Dataset
  const trendPeriodData = useMemo(() => {
    const today = new Date();
    const todayIso = dateToIso(today);
    const todayWd = getPersianWeekdayIndex(today);
    const todayJ = getJalaliFromDate(today);

    const points: TrendDayPoint[] = [];
    let rangeTitle = '';
    let relativeBadge = '';

    if (scale === 'weekly') {
      const currentSatIso = addDaysToIso(todayIso, -todayWd);
      const satIso = addDaysToIso(currentSatIso, weekOffset * 7);
      const friIso = addDaysToIso(satIso, 6);
      const sJ = getJalaliFromDate(isoToDate(satIso));
      const eJ = getJalaliFromDate(isoToDate(friIso));

      rangeTitle =
        sJ.jy === eJ.jy && sJ.jm === eJ.jm
          ? `${toPersianDigits(sJ.jd)} تا ${toPersianDigits(eJ.jd)} ${JALALI_MONTH_NAMES[eJ.jm - 1]} ${toPersianDigits(eJ.jy)}`
          : `${toPersianDigits(sJ.jd)} ${JALALI_MONTH_NAMES[sJ.jm - 1]} تا ${toPersianDigits(eJ.jd)} ${JALALI_MONTH_NAMES[eJ.jm - 1]} ${toPersianDigits(eJ.jy)}`;

      relativeBadge =
        weekOffset === 0 ? 'هفته جاری' : `${toPersianDigits(Math.abs(weekOffset))} هفته قبل`;

      for (let d = 0; d < 7; d += 1) {
        const isoDate = addDaysToIso(satIso, d);
        const act = computeDayActivity(isoDate, todayIso, addedWorklogHours);
        points.push({
          isoDate,
          shortLabel: JALALI_WEEKDAYS[d],
          fullLabel: act.jalaliLabel,
          showTick: true,
          attendance: act.attendance,
          worklog: act.worklog,
          meetings: act.meetings,
          isToday: act.isToday,
          isFuture: act.isFuture,
        });
      }
    } else {
      const totalMonths = todayJ.jy * 12 + (todayJ.jm - 1) + monthOffset;
      const targetJy = Math.floor(totalMonths / 12);
      const targetJm = (totalMonths % 12) + 1;
      const daysInMonth = jalaaliMonthLength(targetJy, targetJm);
      const firstGreg = toGregorian(targetJy, targetJm, 1);
      const firstIso = dateToIso(new Date(firstGreg.gy, firstGreg.gm - 1, firstGreg.gd, 12, 0, 0, 0));

      rangeTitle = `${JALALI_MONTH_NAMES[targetJm - 1]} ${toPersianDigits(targetJy)} · ۱ تا ${toPersianDigits(daysInMonth)} ${JALALI_MONTH_NAMES[targetJm - 1]}`;
      relativeBadge =
        monthOffset === 0 ? 'ماه جاری' : `${toPersianDigits(Math.abs(monthOffset))} ماه قبل`;

      for (let day = 1; day <= daysInMonth; day += 1) {
        const isoDate = addDaysToIso(firstIso, day - 1);
        const act = computeDayActivity(isoDate, todayIso, addedWorklogHours);
        const showTick =
          day === 1 || day === 5 || day === 10 || day === 15 || day === 20 || day === 25 || day === daysInMonth;
        points.push({
          isoDate,
          shortLabel: toPersianDigits(day),
          fullLabel: act.jalaliLabel,
          showTick,
          attendance: act.attendance,
          worklog: act.worklog,
          meetings: act.meetings,
          isToday: act.isToday,
          isFuture: act.isFuture,
        });
      }
    }

    const activePoints = points.filter((p) => !p.isFuture);
    const rawMax = activePoints.reduce(
      (acc, pt) => Math.max(acc, pt.attendance, pt.worklog, pt.meetings),
      10
    );
    const maxChartVal = Math.max(10, Math.ceil(rawMax * 1.15));

    const plotW = PLOT_RIGHT - PLOT_LEFT;
    const plotH = PLOT_BOTTOM - PLOT_TOP;
    const n = points.length;
    const toY = (val: number) =>
      Math.max(PLOT_TOP, Math.min(PLOT_BOTTOM, PLOT_BOTTOM - (val / maxChartVal) * plotH));

    const coords = points.map((pt, idx) => {
      // RTL chronological: index 0 (شنبه / ۱) at right -> latest at left
      const x = n <= 1 ? (PLOT_LEFT + PLOT_RIGHT) / 2 : PLOT_RIGHT - (idx / (n - 1)) * plotW;
      return {
        x,
        attY: toY(pt.attendance),
        wlY: toY(pt.worklog),
        mtY: toY(pt.meetings),
        point: pt,
      };
    });

    const drawnCoords = coords.filter((c) => !c.point.isFuture);
    const attPts = drawnCoords.map((c) => ({ x: c.x, y: c.attY }));
    const wlPts = drawnCoords.map((c) => ({ x: c.x, y: c.wlY }));
    const mtPts = drawnCoords.map((c) => ({ x: c.x, y: c.mtY }));

    const sumAtt = activePoints.reduce((s, p) => s + p.attendance, 0);
    const sumWl = activePoints.reduce((s, p) => s + p.worklog, 0);
    const sumMt = activePoints.reduce((s, p) => s + p.meetings, 0);
    const peakAtt = activePoints.reduce((m, p) => Math.max(m, p.attendance), 0);
    const workdaysCount = activePoints.filter((p) => p.attendance > 0).length;
    const avgWl = workdaysCount > 0 ? sumWl / workdaysCount : 0;
    const periodCoverage = sumAtt > 0 ? Math.min(100, Math.round((sumWl / sumAtt) * 100)) : 0;

    return {
      points,
      coords,
      maxChartVal,
      rangeTitle,
      relativeBadge,
      periodCoverage,
      attPath: buildSmoothPath(attPts),
      attArea: buildSmoothAreaPath(attPts, PLOT_BOTTOM),
      wlPath: buildSmoothPath(wlPts),
      mtPath: buildSmoothPath(mtPts),
      peakAtt,
      avgWl,
      sumMt,
    };
  }, [scale, weekOffset, monthOffset, addedWorklogHours]);

  // Yearly (12 separated Jalali months) & Seasonal (3 separated Jalali months) Contribution Heatmap
  const heatmapData = useMemo(() => {
    const today = new Date();
    const todayIso = dateToIso(today);
    const todayJ = getJalaliFromDate(today);

    const monthTargets: { jy: number; jm: number }[] = [];
    const months: HeatmapMonthBucket[] = [];
    let activeDays = 0;
    let currentStreak = 0;
    let maxStreak = 0;
    let totalWorklog = 0;
    let seasonTitle = '';
    let seasonBadge = '';

    if (heatmapScale === 'season') {
      const totalSeasons =
        todayJ.jy * 4 + Math.floor((todayJ.jm - 1) / 3) + seasonOffset;
      const targetJy = Math.floor(totalSeasons / 4);
      const seasonIdx = ((totalSeasons % 4) + 4) % 4;
      const startMonth = seasonIdx * 3 + 1;
      const endMonth = startMonth + 2;

      seasonTitle = `${JALALI_SEASON_NAMES[seasonIdx]} ${toPersianDigits(targetJy)} · ${JALALI_MONTH_NAMES[startMonth - 1]} تا ${JALALI_MONTH_NAMES[endMonth - 1]}`;
      seasonBadge =
        seasonOffset === 0
          ? 'فصل جاری'
          : `${toPersianDigits(Math.abs(seasonOffset))} فصل قبل`;

      for (let jm = startMonth; jm <= endMonth; jm += 1) {
        monthTargets.push({ jy: targetJy, jm });
      }
    } else {
      const currentAbsMonth = todayJ.jy * 12 + (todayJ.jm - 1);
      for (let i = 11; i >= 0; i -= 1) {
        const mIdx = currentAbsMonth - i;
        const jy = Math.floor(mIdx / 12);
        const jm = (mIdx % 12) + 1;
        monthTargets.push({ jy, jm });
      }
    }

    for (const { jy, jm } of monthTargets) {
      const daysInMonth = jalaaliMonthLength(jy, jm);
      const firstGreg = toGregorian(jy, jm, 1);
      const firstDate = new Date(firstGreg.gy, firstGreg.gm - 1, firstGreg.gd, 12, 0, 0, 0);
      const leadingEmpty = getPersianWeekdayIndex(firstDate);
      const cells: HeatmapDayCell[] = [];
      let monthHours = 0;
      let monthActiveDays = 0;

      for (let d = 1; d <= daysInMonth; d += 1) {
        const greg = toGregorian(jy, jm, d);
        const dt = new Date(greg.gy, greg.gm - 1, greg.gd, 12, 0, 0, 0);
        const isoDate = dateToIso(dt);
        const act = computeDayActivity(isoDate, todayIso, addedWorklogHours);

        if (!act.isFuture && act.worklog > 0) {
          activeDays += 1;
          monthActiveDays += 1;
          totalWorklog += act.worklog;
          monthHours += act.worklog;
          currentStreak += 1;
          if (currentStreak > maxStreak) maxStreak = currentStreak;
        } else if (!act.isFuture && act.weekdayIndex < 5) {
          currentStreak = 0;
        }

        cells.push({
          ...act,
          isoDate,
          dayNum: d,
        });
      }

      months.push({
        key: `${jy}-${jm}`,
        label: JALALI_MONTH_NAMES[jm - 1],
        year: jy,
        month: jm,
        totalHours: Number(monthHours.toFixed(1)),
        activeDays: monthActiveDays,
        leadingEmpty,
        cells,
      });
    }

    return {
      months,
      activeDays,
      maxStreak,
      avgWorklogHours: activeDays > 0 ? Number((totalWorklog / activeDays).toFixed(1)) : 0,
      seasonTitle,
      seasonBadge,
    };
  }, [heatmapScale, seasonOffset, addedWorklogHours]);

  const donutSlices = useMemo(() => {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return dataset.projectShares.map((item, idx) => {
      const length = (item.percentage / 100) * circumference;
      const slice = {
        ...item,
        radius,
        circumference,
        dashArray: `${Math.max(0, length - 3)} ${circumference}`,
        dashOffset: -cumulative,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      };
      cumulative += length;
      return slice;
    });
  }, [dataset.projectShares]);

  const activeShare =
    dataset.projectShares.find((p) => p.projectId === hoveredProjectId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
            پورتفولیو و تحلیل عملکرد
          </h2>
          <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
            پایش تجمیعی ساعات حضور، پوشش وورک‌لاگ، جلسات و سهم مشارکت در پروژه‌ها
          </p>
        </div>

        <SlidingTabs
          items={TIME_RANGES}
          value={range}
          onChange={triggerRangeChange}
          ariaLabel="بازه زمانی پورتفولیو"
        />
      </div>

      {range === 'custom' && (
        <Card className="p-5">
          <form
            onSubmit={handleApplyCustomRange}
            className="flex flex-col sm:flex-row sm:items-end gap-3"
          >
            <div className="flex-1 space-y-1">
              <label
                htmlFor="pf-start"
                className="text-xs leading-[18px] font-medium text-[var(--color-text-primary)]"
              >
                از تاریخ (جلالی)
              </label>
              <Input
                id="pf-start"
                dir="ltr"
                className="num-ltr text-start"
                startIcon={<CalendarDays className="size-4" aria-hidden="true" />}
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                error={Boolean(customError)}
              />
            </div>
            <div className="flex-1 space-y-1">
              <label
                htmlFor="pf-end"
                className="text-xs leading-[18px] font-medium text-[var(--color-text-primary)]"
              >
                تا تاریخ (جلالی)
              </label>
              <Input
                id="pf-end"
                dir="ltr"
                className="num-ltr text-start"
                startIcon={<CalendarDays className="size-4" aria-hidden="true" />}
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                error={Boolean(customError)}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              icon={<CalendarRange className="size-4" aria-hidden="true" />}
            >
              اعمال بازه
            </Button>
          </form>
          {customError && (
            <p className="text-xs leading-[18px] font-medium text-[var(--color-semantic-error-text)] mt-2">
              {customError}
            </p>
          )}
        </Card>
      )}

      {/* 6 KPI Cards — Monochrome with Progressive Blur-Fade Cascade */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            <Card
              style={{ '--stagger-i': 0 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>ساعات حضور</span>
                <Clock className="size-4" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {formatHours(dataset.attendanceHours)}
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                ثبت‌شده در گیت تردد
              </p>
            </Card>

            <Card
              style={{ '--stagger-i': 1 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>ساعات وورک‌لاگ</span>
                <FileCheck2 className="size-4" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {formatHours(effectiveWorklogHours)}
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                ثبت‌شده روی پروژه‌ها
              </p>
            </Card>

            <Card
              style={{ '--stagger-i': 2 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>پوشش وورک‌لاگ</span>
                <CheckCircle2
                  className={cn(
                    'size-4',
                    coveragePct >= 85
                      ? 'text-[var(--color-semantic-success)]'
                      : 'text-[var(--color-semantic-warning)]'
                  )}
                  aria-hidden="true"
                />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {formatPercent(coveragePct)}
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                درصد ثبت وورک‌لاگ
              </p>
            </Card>

            <Card
              style={{ '--stagger-i': 3 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>ساعات جلسات</span>
                <Users className="size-4" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {formatHours(dataset.meetingHours)}
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                جلسات حضوری و آنلاین
              </p>
            </Card>

            <Card
              style={{ '--stagger-i': 4 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>میزان تأخیر</span>
                <Timer
                  className={cn(
                    'size-4',
                    dataset.delayMinutes > 15
                      ? 'text-[var(--color-semantic-warning)]'
                      : 'text-[var(--color-semantic-success)]'
                  )}
                  aria-hidden="true"
                />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {toPersianDigits(dataset.delayMinutes)}{' '}
                <span className="text-xs font-medium text-[var(--color-text-muted)]">دقیقه</span>
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                در بازه انتخاب‌شده
              </p>
            </Card>

            <Card
              style={{ '--stagger-i': 5 } as React.CSSProperties}
              className="p-4 space-y-2 ds-cascade-item"
            >
              <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                <span>مانده مرخصی</span>
                <CalendarOff className="size-4" aria-hidden="true" />
              </div>
              <p className="text-xl font-bold leading-7 text-[var(--color-text-primary)] tabular-fa">
                {toPersianDigits(dataset.remainingLeaveDays)}{' '}
                <span className="text-xs font-medium text-[var(--color-text-muted)]">روز</span>
              </p>
              <p className="text-xs leading-[18px] text-[var(--color-text-muted)] truncate">
                سهمیه سال جاری
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            {/* Monochrome Attendance vs Worklog Trend / GitHub Density Heatmap Card */}
            <Card className="xl:col-span-7 flex flex-col h-full">
              <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>نمودار حضور در برابر وورک‌لاگ</CardTitle>
                  <CardDescription>
                    {chartMode === 'trend'
                      ? scale === 'weekly'
                        ? 'روند هفتگی (شنبه تا جمعه) با قابلیت مرور هفته‌های قبل'
                        : 'روند کامل ماه شمسی (روز ۱ تا پایان ماه) با مرور ماه‌های قبل'
                      : heatmapScale === 'season'
                      ? 'نمای تراکم فصلی فعالیت و روزهای کاری به تفکیک ماه‌های فصل'
                      : 'نمای تراکم فعالیت تفکیک‌شده ۱۲ ماه اخیر'}
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start">
                  {/* Trend vs Density Heatmap Switcher (#19 Tab Switch) */}
                  <SlidingTabs
                    size="sm"
                    ariaLabel="نوع نمودار"
                    items={CHART_MODES}
                    value={chartMode}
                    onChange={(m) => {
                      setChartMode(m);
                      setHoveredPointIdx(null);
                      setHoveredHeatCell(null);
                    }}
                  />

                  {/* Weekly / Monthly Scale Switcher (Trend mode) or Season / Year Switcher (Heatmap mode) */}
                  {chartMode === 'trend' ? (
                    <SlidingTabs
                      size="sm"
                      ariaLabel="بازه روند"
                      items={TREND_SCALES}
                      value={scale}
                      onChange={(sc) => {
                        setScale(sc);
                        setHoveredPointIdx(null);
                      }}
                    />
                  ) : (
                    <SlidingTabs
                      size="sm"
                      ariaLabel="بازه تراکم"
                      items={HEATMAP_SCALES}
                      value={heatmapScale}
                      onChange={(hs) => {
                        setHeatmapScale(hs);
                        setHoveredHeatCell(null);
                      }}
                    />
                  )}
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between gap-3.5">
                {chartMode === 'trend' ? (
                  <>
                    {/* Period Navigation Strip (Saturday-Friday Week / Full Jalali Month) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)]">
                      <button
                        type="button"
                        onClick={() => {
                          setHoveredPointIdx(null);
                          if (scale === 'weekly') setWeekOffset((v) => Math.max(-52, v - 1));
                          else setMonthOffset((v) => Math.max(-12, v - 1));
                        }}
                        aria-label={scale === 'weekly' ? 'هفته قبل' : 'ماه قبل'}
                        className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] hover:border-[var(--color-border-default)] text-xs font-medium text-[var(--color-text-primary)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                      >
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                        <span>{scale === 'weekly' ? 'هفته قبل' : 'ماه قبل'}</span>
                      </button>

                      <div className="flex items-center gap-2 text-xs tabular-fa">
                        <span className="font-bold text-[var(--color-text-primary)]">
                          {trendPeriodData.rangeTitle}
                        </span>
                        <Badge variant="neutral" className="text-xs">
                          {trendPeriodData.relativeBadge}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(scale === 'weekly' ? weekOffset < 0 : monthOffset < 0) && (
                          <button
                            type="button"
                            onClick={() => {
                              setHoveredPointIdx(null);
                              if (scale === 'weekly') setWeekOffset(0);
                              else setMonthOffset(0);
                            }}
                            className="h-7 px-2.5 rounded-full bg-[var(--color-surface-nested)] hover:bg-[var(--color-ghost-hover)] text-xs font-medium text-[var(--color-text-secondary)] transition-colors ds-focus-ring"
                          >
                            امروز
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={scale === 'weekly' ? weekOffset >= 0 : monthOffset >= 0}
                          onClick={() => {
                            setHoveredPointIdx(null);
                            if (scale === 'weekly') setWeekOffset((v) => Math.min(0, v + 1));
                            else setMonthOffset((v) => Math.min(0, v + 1));
                          }}
                          aria-label={scale === 'weekly' ? 'هفته بعد' : 'ماه بعد'}
                          className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] hover:border-[var(--color-border-default)] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-[var(--color-text-primary)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                        >
                          <span>{scale === 'weekly' ? 'هفته بعد' : 'ماه بعد'}</span>
                          <ChevronLeft className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Fixed-Height Interactive Legend / Readout Bar */}
                    {hoveredPointIdx !== null && trendPeriodData.points[hoveredPointIdx] ? (
                      <div className="min-h-[40px] px-3.5 py-2 rounded-md bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] flex flex-wrap items-center justify-between gap-3 text-xs leading-[18px] shadow-md">
                        <span className="font-bold">
                          {trendPeriodData.points[hoveredPointIdx].fullLabel}
                          {trendPeriodData.points[hoveredPointIdx].isFuture && ' (روز آتی)'}
                        </span>
                        <div className="flex flex-wrap items-center gap-4 tabular-fa">
                          <span>
                            حضور: <strong>{formatHours(trendPeriodData.points[hoveredPointIdx].attendance)}</strong>
                          </span>
                          <span>
                            وورک‌لاگ: <strong>{formatHours(trendPeriodData.points[hoveredPointIdx].worklog)}</strong>
                          </span>
                          <span>
                            جلسات: <strong>{formatHours(trendPeriodData.points[hoveredPointIdx].meetings)}</strong>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="min-h-[40px] px-3.5 py-2 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs leading-[18px]">
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="inline-flex items-center gap-2 text-[var(--color-accent-primary)] font-medium">
                            <span className="w-4 h-0.5 rounded-full bg-[var(--color-accent-primary-solid)]" />
                            ساعات حضور
                          </span>
                          <span className="inline-flex items-center gap-2 text-[var(--color-semantic-success)] font-medium">
                            <span className="w-4 h-0.5 rounded-full bg-[var(--color-semantic-success-solid)]" />
                            ساعات وورک‌لاگ
                          </span>
                          <span className="inline-flex items-center gap-2 text-[var(--color-accent-secondary)] font-medium">
                            <span className="w-4 border-t-2 border-dashed border-[var(--color-accent-secondary-solid)]" />
                            ساعات جلسات
                          </span>
                        </div>
                        <span className="text-[var(--color-text-muted)] tabular-fa">
                          پوشش بازه: <strong className="text-[var(--color-text-primary)]">{formatPercent(trendPeriodData.periodCoverage)}</strong>
                        </span>
                      </div>
                    )}

                    {/* Responsive SVG Smooth Trend Chart */}
                    <div dir="ltr" className="flex-1 flex flex-col justify-center min-h-[230px]">
                      <svg
                        viewBox={`0 0 ${TREND_SVG_W} ${TREND_SVG_H}`}
                        className="w-full h-full min-h-[225px] max-h-[280px] overflow-visible select-none"
                        role="img"
                        aria-label="نمودار روند ساعات حضور، وورک‌لاگ و جلسات"
                      >
                        <defs>
                          <linearGradient id="pfAttAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-accent-primary-solid)" stopOpacity="0.18" />
                            <stop offset="100%" stopColor="var(--color-accent-primary-solid)" stopOpacity="0.01" />
                          </linearGradient>
                        </defs>

                        {/* Horizontal dashed gridlines & right Y-axis labels */}
                        {[0, 0.33, 0.66, 1].map((frac) => {
                          const y = PLOT_BOTTOM - frac * (PLOT_BOTTOM - PLOT_TOP);
                          const val = Math.round(frac * trendPeriodData.maxChartVal);
                          return (
                            <g key={frac}>
                              <line
                                x1={PLOT_LEFT}
                                y1={y}
                                x2={PLOT_RIGHT}
                                y2={y}
                                stroke="var(--color-border-subtle)"
                                strokeDasharray={frac === 0 ? undefined : '4 4'}
                                strokeWidth={1}
                              />
                              <text
                                x={PLOT_RIGHT + 10}
                                y={y + 4}
                                textAnchor="start"
                                fontSize={11}
                                fontFamily="Vazirmatn, Inter, sans-serif"
                                fill="var(--color-text-muted)"
                              >
                                {toPersianDigits(val)}
                              </text>
                            </g>
                          );
                        })}

                        {/* Subtle area fill under Attendance curve */}
                        <path d={trendPeriodData.attArea} fill="url(#pfAttAreaGrad)" />

                        {/* Hover vertical crosshair */}
                        {hoveredPointIdx !== null && trendPeriodData.coords[hoveredPointIdx] && (
                          <line
                            x1={trendPeriodData.coords[hoveredPointIdx].x}
                            y1={PLOT_TOP}
                            x2={trendPeriodData.coords[hoveredPointIdx].x}
                            y2={PLOT_BOTTOM}
                            stroke="var(--color-border-strong)"
                            strokeDasharray="3 3"
                            strokeWidth={1.25}
                          />
                        )}

                        {/* Trend curves (#42 Bar/Chart draw entrance) */}
                        <g key={`${scale}-${weekOffset}-${monthOffset}`}>
                          <path
                            d={trendPeriodData.mtPath}
                            fill="none"
                            stroke="var(--color-accent-secondary-solid)"
                            strokeWidth={1.75}
                            strokeDasharray="5 4"
                            strokeLinecap="round"
                          />
                          <path
                            d={trendPeriodData.wlPath}
                            pathLength={100}
                            strokeDasharray={100}
                            fill="none"
                            stroke="var(--color-semantic-success-solid)"
                            strokeWidth={2.25}
                            strokeLinecap="round"
                            className="ds-chart-line"
                          />
                          <path
                            d={trendPeriodData.attPath}
                            pathLength={100}
                            strokeDasharray={100}
                            fill="none"
                            stroke="var(--color-accent-primary-solid)"
                            strokeWidth={2.5}
                            strokeLinecap="round"
                            className="ds-chart-line"
                          />
                        </g>

                        {/* Data point dots, X-axis labels & hover targets */}
                        {trendPeriodData.coords.map((c, idx) => {
                          const isHovered = hoveredPointIdx === idx;
                          const hitWidth =
                            trendPeriodData.coords.length <= 1
                              ? PLOT_RIGHT - PLOT_LEFT
                              : (PLOT_RIGHT - PLOT_LEFT) / trendPeriodData.coords.length;
                          const showDots =
                            !c.point.isFuture &&
                            (scale === 'weekly' || isHovered || c.point.isToday);
                          return (
                            <g
                              key={c.point.isoDate}
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredPointIdx(idx)}
                              onMouseLeave={() => setHoveredPointIdx(null)}
                            >
                              {showDots && (
                                <>
                                  <circle
                                    cx={c.x}
                                    cy={c.mtY}
                                    r={isHovered ? 4 : 2.5}
                                    fill="var(--color-accent-secondary-solid)"
                                    stroke="var(--color-surface-card)"
                                    strokeWidth={1.5}
                                  />
                                  <circle
                                    cx={c.x}
                                    cy={c.wlY}
                                    r={isHovered ? 5 : 3.25}
                                    fill="var(--color-semantic-success-solid)"
                                    stroke="var(--color-surface-card)"
                                    strokeWidth={1.75}
                                  />
                                  <circle
                                    cx={c.x}
                                    cy={c.attY}
                                    r={isHovered ? 5.5 : 3.5}
                                    fill="var(--color-accent-primary-solid)"
                                    stroke="var(--color-surface-card)"
                                    strokeWidth={1.75}
                                  />
                                </>
                              )}

                              {(c.point.showTick || isHovered) && (
                                <text
                                  x={c.x}
                                  y={224}
                                  textAnchor="middle"
                                  fontSize={11}
                                  fontWeight={isHovered || c.point.isToday ? 700 : 400}
                                  fontFamily="Vazirmatn, Inter, sans-serif"
                                  fill={
                                    isHovered || c.point.isToday
                                      ? 'var(--color-text-primary)'
                                      : 'var(--color-text-muted)'
                                  }
                                  opacity={c.point.isFuture ? 0.45 : 1}
                                >
                                  {c.point.shortLabel}
                                </text>
                              )}

                              <rect
                                x={c.x - hitWidth / 2}
                                y={PLOT_TOP - 6}
                                width={hitWidth}
                                height={PLOT_BOTTOM - PLOT_TOP + 34}
                                fill="transparent"
                              />
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Trend Summary Footer Metrics */}
                    <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[var(--color-border-subtle)] text-xs leading-[18px] tabular-fa">
                      <div className="p-2.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-2">
                        <span className="text-[var(--color-text-muted)]">بیشترین حضور</span>
                        <strong className="text-[var(--color-text-primary)]">{formatHours(trendPeriodData.peakAtt)}</strong>
                      </div>
                      <div className="p-2.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-2">
                        <span className="text-[var(--color-text-muted)]">میانگین وورک‌لاگ</span>
                        <strong className="text-[var(--color-text-primary)]">{formatHours(Number(trendPeriodData.avgWl.toFixed(1)))}</strong>
                      </div>
                      <div className="p-2.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-2">
                        <span className="text-[var(--color-text-muted)]">کل جلسات بازه</span>
                        <strong className="text-[var(--color-text-primary)]">{formatHours(Number(trendPeriodData.sumMt.toFixed(1)))}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Season Navigation Strip when Heatmap is in 'season' mode */}
                    {heatmapScale === 'season' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)]">
                        <button
                          type="button"
                          onClick={() => {
                            setHoveredHeatCell(null);
                            setSeasonOffset((v) => Math.max(-4, v - 1));
                          }}
                          aria-label="فصل قبل"
                          className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] hover:border-[var(--color-border-default)] text-xs font-medium text-[var(--color-text-primary)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                        >
                          <ChevronRight className="size-3.5" aria-hidden="true" />
                          <span>فصل قبل</span>
                        </button>

                        <div className="flex items-center gap-2 text-xs tabular-fa">
                          <span className="font-bold text-[var(--color-text-primary)]">
                            {heatmapData.seasonTitle}
                          </span>
                          <Badge variant="neutral" className="text-xs">
                            {heatmapData.seasonBadge}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {seasonOffset < 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setHoveredHeatCell(null);
                                setSeasonOffset(0);
                              }}
                              className="h-7 px-2.5 rounded-full bg-[var(--color-surface-nested)] hover:bg-[var(--color-ghost-hover)] text-xs font-medium text-[var(--color-text-secondary)] transition-colors ds-focus-ring"
                            >
                              فصل جاری
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={seasonOffset >= 0}
                            onClick={() => {
                              setHoveredHeatCell(null);
                              setSeasonOffset((v) => Math.min(0, v + 1));
                            }}
                            aria-label="فصل بعد"
                            className="h-7 px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] hover:border-[var(--color-border-default)] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-[var(--color-text-primary)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                          >
                            <span>فصل بعد</span>
                            <ChevronLeft className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Fixed-Height Interactive Readout Bar (Heatmap Mode) */}
                    {hoveredHeatCell ? (
                      <div className="min-h-[42px] px-3.5 py-2.5 rounded-md bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] flex flex-wrap items-center justify-between gap-3 text-xs leading-[18px] shadow-md">
                        <span className="font-bold">{hoveredHeatCell.jalaliLabel}</span>
                        <div className="flex flex-wrap items-center gap-4 tabular-fa">
                          <span>
                            حضور: <strong>{formatHours(hoveredHeatCell.attendance)}</strong>
                          </span>
                          <span>
                            وورک‌لاگ: <strong>{formatHours(hoveredHeatCell.worklog)}</strong>
                          </span>
                          <span>
                            جلسات: <strong>{formatHours(hoveredHeatCell.meetings)}</strong>
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="min-h-[42px] px-3.5 py-2.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs leading-[18px] tabular-fa">
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                          <span className="text-[var(--color-text-secondary)]">
                            {heatmapScale === 'season' ? 'روزهای فعال فصل:' : 'روزهای فعال:'}{' '}
                            <strong className="text-[var(--color-text-primary)]">
                              {toPersianDigits(heatmapData.activeDays)} روز
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                            <Flame className="size-3.5 text-[var(--color-accent-secondary-solid)]" aria-hidden="true" />
                            بیشترین استمرار:{' '}
                            <strong className="text-[var(--color-text-primary)]">
                              {toPersianDigits(heatmapData.maxStreak)} روز متوالی
                            </strong>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3.5">
                          <span className="text-[var(--color-text-muted)]">
                            میانگین روزانه:{' '}
                            <strong className="text-[var(--color-text-primary)]">
                              {formatHours(heatmapData.avgWorklogHours)}
                            </strong>
                          </span>
                          <div
                            className="inline-flex items-center gap-1.5 text-[var(--color-text-muted)]"
                            aria-label="راهنمای شدت رنگ تراکم وورک‌لاگ از کم به زیاد"
                          >
                            <span>کم</span>
                            {([0, 1, 2, 3, 4] as const).map((lvl) => (
                              <span
                                key={lvl}
                                aria-hidden="true"
                                style={{ backgroundColor: HEATMAP_LEVEL_VARS[lvl] }}
                                className="size-[11px] rounded-[2px] border border-[var(--heatmap-cell-border)]"
                              />
                            ))}
                            <span>زیاد</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Inner Framed Density Box (Separated Jalali Months · Year 12m OR Season 3m) */}
                    <div className="flex-1 flex flex-col">
                      <div className="flex-1 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card-translucent)] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
                        {heatmapScale === 'year' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 flex-1 content-between">
                            {heatmapData.months.map((m) => (
                              <div
                                key={m.key}
                                className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-faint)] p-2 flex flex-col gap-1.5"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-bold leading-[18px] text-[var(--color-text-primary)] whitespace-nowrap">
                                    {m.label}
                                  </span>
                                  <span className="text-[11px] leading-[16px] text-[var(--color-text-muted)] tabular-fa shrink-0">
                                    {formatHours(m.totalHours)}
                                  </span>
                                </div>

                                <div className="grid grid-cols-7 gap-[3px]">
                                  {Array.from({ length: m.leadingEmpty }).map((_, idx) => (
                                    <span key={`empty-${m.key}-${idx}`} aria-hidden="true" />
                                  ))}
                                  {m.cells.map((cell) => {
                                    const isHovered = hoveredHeatCell?.isoDate === cell.isoDate;
                                    return (
                                      <button
                                        key={cell.isoDate}
                                        type="button"
                                        disabled={cell.isFuture}
                                        onMouseEnter={() => !cell.isFuture && setHoveredHeatCell(cell)}
                                        onMouseLeave={() => setHoveredHeatCell(null)}
                                        onFocus={() => !cell.isFuture && setHoveredHeatCell(cell)}
                                        onBlur={() => setHoveredHeatCell(null)}
                                        aria-label={
                                          cell.isFuture
                                            ? cell.jalaliLabel
                                            : `${cell.jalaliLabel} — وورک‌لاگ ${formatHours(cell.worklog)} ساعت`
                                        }
                                        style={{ backgroundColor: HEATMAP_LEVEL_VARS[cell.level] }}
                                        className={cn(
                                          'aspect-square w-full rounded-[3px] border border-[var(--heatmap-cell-border)] transition-transform ds-focus-ring',
                                          cell.isToday && 'ring-1 ring-[var(--color-text-primary)]',
                                          isHovered && 'ring-1 ring-[var(--color-text-primary)] scale-125 relative z-10',
                                          cell.isFuture && 'opacity-30 pointer-events-none'
                                        )}
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1 items-stretch">
                            {heatmapData.months.map((m) => (
                              <div
                                key={m.key}
                                className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested-faint)] p-3 flex flex-col justify-between gap-2.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold leading-[18px] text-[var(--color-text-primary)]">
                                    {m.label} {toPersianDigits(m.year)}
                                  </span>
                                  <span className="text-xs font-semibold text-[var(--color-text-secondary)] tabular-fa">
                                    {formatHours(m.totalHours)} ساعت
                                  </span>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] leading-[15px] text-[var(--color-text-muted)] select-none">
                                    {JALALI_WEEKDAYS_SHORT.map((wdLabel) => (
                                      <span key={`${m.key}-${wdLabel}`}>{wdLabel}</span>
                                    ))}
                                  </div>

                                  <div className="grid grid-cols-7 gap-1">
                                    {Array.from({ length: m.leadingEmpty }).map((_, idx) => (
                                      <span key={`empty-${m.key}-${idx}`} aria-hidden="true" />
                                    ))}
                                    {m.cells.map((cell) => {
                                      const isHovered = hoveredHeatCell?.isoDate === cell.isoDate;
                                      return (
                                        <button
                                          key={cell.isoDate}
                                          type="button"
                                          disabled={cell.isFuture}
                                          onMouseEnter={() => !cell.isFuture && setHoveredHeatCell(cell)}
                                          onMouseLeave={() => setHoveredHeatCell(null)}
                                          onFocus={() => !cell.isFuture && setHoveredHeatCell(cell)}
                                          onBlur={() => setHoveredHeatCell(null)}
                                          aria-label={
                                            cell.isFuture
                                              ? cell.jalaliLabel
                                              : `${cell.jalaliLabel} — وورک‌لاگ ${formatHours(cell.worklog)} ساعت`
                                          }
                                          style={{ backgroundColor: HEATMAP_LEVEL_VARS[cell.level] }}
                                          className={cn(
                                            'aspect-square w-full rounded-sm border border-[var(--heatmap-cell-border)] flex items-center justify-center text-[11px] font-medium tabular-fa transition-transform ds-focus-ring',
                                            cell.level >= 3
                                              ? 'text-[var(--color-text-on-accent)]'
                                              : 'text-[var(--color-text-primary)]',
                                            cell.isToday && 'ring-1 ring-[var(--color-text-primary)]',
                                            isHovered && 'ring-1 ring-[var(--color-text-primary)] scale-110 relative z-10',
                                            cell.isFuture && 'opacity-30 pointer-events-none'
                                          )}
                                        >
                                          {toPersianDigits(cell.dayNum)}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="pt-1.5 border-t border-[var(--color-border-subtle)] flex items-center justify-between text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa">
                                  <span>روزهای فعال</span>
                                  <strong className="text-[var(--color-text-primary)]">
                                    {toPersianDigits(m.activeDays)} روز
                                  </strong>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Calculation Caption Footer Inside Framed Box (Scale Legend sits above-the-fold in header readout bar) */}
                        <div className="pt-2 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs leading-[18px] text-[var(--color-text-muted)]">
                          <span>
                            {heatmapScale === 'season'
                              ? `محاسبه بر اساس ساعات وورک‌لاگ روزانه (${heatmapData.seasonTitle})`
                              : 'نحوه محاسبه بر اساس ساعات وورک‌لاگ روزانه (۱۲ ماه اخیر)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Merged Project Contribution Donut (Matching Height) */}
            <Card className="xl:col-span-5 flex flex-col h-full">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <PieChart className="size-4 text-[var(--color-text-muted)]" aria-hidden="true" />
                  <CardTitle>سهم مشارکت و پروژه‌های من</CardTitle>
                </div>
                <CardDescription>
                  تلفیق سهم زمان صرف‌شده و نقش شما در پروژه‌های بازه انتخاب‌شده
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)]">
                  <div className="relative size-36 shrink-0">
                    <svg viewBox="0 0 140 140" className="size-full -rotate-90">
                      <circle
                        cx="70"
                        cy="70"
                        r="56"
                        fill="none"
                        stroke="var(--color-surface-muted)"
                        strokeWidth="16"
                      />
                      {donutSlices.map((slice) => {
                        const isHighlighted = hoveredProjectId === slice.projectId;
                        return (
                          <circle
                            key={slice.projectId}
                            cx="70"
                            cy="70"
                            r={slice.radius}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth={isHighlighted ? 20 : 16}
                            strokeDasharray={slice.dashArray}
                            strokeDashoffset={slice.dashOffset}
                            strokeLinecap="butt"
                            className="transition-[stroke-width,opacity] duration-150 cursor-pointer"
                            onMouseEnter={() => setHoveredProjectId(slice.projectId)}
                            onMouseLeave={() => setHoveredProjectId(null)}
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                      <span className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                        {activeShare ? `${toPersianDigits(activeShare.percentage)}٪` : 'کل وورک‌لاگ'}
                      </span>
                      <span className="text-base font-bold leading-6 text-[var(--color-text-primary)] tabular-fa">
                        {formatHours(
                          activeShare ? activeShare.hours : effectiveWorklogHours
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5 text-center sm:text-start">
                    <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                      پروژه کانونی این بازه
                    </p>
                    <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                      {activeShare
                        ? activeShare.projectTitle
                        : dataset.projectShares[0]?.projectTitle}
                    </p>
                    <p className="text-xs leading-[18px] text-[var(--color-text-secondary)]">
                      نقش:{' '}
                      {activeShare
                        ? activeShare.role
                        : dataset.projectShares[0]?.role}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {dataset.projectShares.map((item, idx) => {
                    const isHighlighted = hoveredProjectId === item.projectId;
                    const sliceColor = DONUT_PALETTE[idx % DONUT_PALETTE.length];
                    return (
                      <div
                        key={item.projectId}
                        onMouseEnter={() => setHoveredProjectId(item.projectId)}
                        onMouseLeave={() => setHoveredProjectId(null)}
                        className={cn(
                          'p-3.5 rounded-md border transition-colors cursor-default space-y-2',
                          isHighlighted
                            ? 'ds-active-glass border-[var(--color-border-strong)]'
                            : 'bg-[var(--color-surface-card)] border-[var(--color-border-subtle)]'
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              aria-hidden="true"
                              style={{ backgroundColor: sliceColor }}
                              className="mt-1.5 size-2.5 rounded-full shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold leading-[21px] truncate text-[var(--color-text-primary)]">
                                {item.projectTitle}
                              </p>
                              <p className="text-xs leading-[18px] truncate text-[var(--color-text-secondary)]">
                                نقش: {item.role}
                              </p>
                            </div>
                          </div>

                          <div className="text-end shrink-0 tabular-fa">
                            <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                              {formatPercent(item.percentage)}
                            </p>
                            <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                              {formatHours(item.hours)} ساعت
                            </p>
                          </div>
                        </div>

                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-[var(--color-surface-muted)]">
                          <div
                            style={{
                              width: `${item.percentage}%`,
                              backgroundColor: sliceColor,
                            }}
                            className="h-full rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ServiceIcon iconKey="time" className="size-4" />
                  <CardTitle>گزارش‌های اخیر کارکرد (Worklogs)</CardTitle>
                </div>
                <CardDescription>
                  آخرین فعالیت‌های ثبت‌شده شما در تایم‌شیت سازمانی
                </CardDescription>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="size-3.5" aria-hidden="true" />}
                onClick={onOpenQuickWorklog}
              >
                ثبت کارکرد جدید
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto border border-[var(--color-border-subtle)] rounded-md">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="bg-[var(--color-surface-nested-soft)] border-b border-[var(--color-border-subtle)] text-xs leading-[18px] text-[var(--color-text-muted)]">
                      <th className="py-3 px-4 text-start font-medium">پروژه</th>
                      <th className="py-3 px-4 text-start font-medium">شرح فعالیت</th>
                      <th className="py-3 px-4 text-start font-medium">تاریخ جلالی</th>
                      <th className="py-3 px-4 text-end font-medium">ساعت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {worklogs.map((wl) => (
                      <tr key={wl.id} className="bg-[var(--color-surface-card)]">
                        <td className="py-3 px-4 text-sm font-semibold leading-[21px] text-[var(--color-text-primary)]">
                          {wl.projectTitle}
                        </td>
                        <td className="py-3 px-4 text-xs leading-[18px] text-[var(--color-text-secondary)]">
                          {wl.description}
                        </td>
                        <td className="py-3 px-4 text-xs leading-[18px] text-[var(--color-text-muted)] tabular-fa whitespace-nowrap">
                          {wl.jalaliDate}
                        </td>
                        <td className="py-3 px-4 text-end whitespace-nowrap">
                          <Badge variant="primary" className="tabular-fa">
                            {formatHours(wl.hours)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
    </div>
  );
};
