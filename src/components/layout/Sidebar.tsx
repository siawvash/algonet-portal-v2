import React from 'react';
import {
  BarChart3,
  BookCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Home,
  type LucideIcon,
  PanelRightClose,
  PanelRightOpen,
  UserRound,
  X,
} from 'lucide-react';
import { PortalNavId } from '../../types/portal';
import { toPersianDigits } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { AlgonetLogo } from '../ui/AlgonetLogo';

interface SidebarProps {
  activeNav: PortalNavId;
  onSelectNav: (nav: PortalNavId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  attentionCount: number;
  pendingSurveysCount: number;
  pendingPoliciesCount: number;
}

interface NavItemDef {
  id: PortalNavId;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  attentionCount,
  pendingSurveysCount,
  pendingPoliciesCount,
}) => {
  const primaryItems: NavItemDef[] = [
    { id: 'home', label: 'صفحه اصلی', icon: Home, badge: attentionCount || undefined },
    { id: 'portfolio', label: 'پورتفولیو من', icon: BarChart3 },
    { id: 'projects', label: 'پروژه‌های من', icon: FolderKanban },
    { id: 'calendar', label: 'تقویم من', icon: CalendarDays },
    { id: 'profile', label: 'اطلاعات من', icon: UserRound },
  ];

  const secondaryItems: NavItemDef[] = [
    {
      id: 'surveys',
      label: 'نظرسنجی',
      icon: ClipboardList,
      badge: pendingSurveysCount || undefined,
    },
    {
      id: 'policies',
      label: 'قوانین و آیین‌نامه',
      icon: BookCheck,
      badge: pendingPoliciesCount || undefined,
    },
  ];

  const handleNavClick = (id: PortalNavId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const renderNavItem = (item: NavItemDef, isCompact: boolean) => {
    const Icon = item.icon;
    const isActive = activeNav === item.id;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        aria-current={isActive ? 'page' : undefined}
        title={isCompact ? item.label : undefined}
        className={cn(
          'group relative w-full flex items-center rounded-full text-sm leading-[21px]',
          'transition-[background-color,color,box-shadow,border-color] duration-150 ease-standard ds-focus-ring',
          isCompact
            ? 'h-[48px] justify-center px-0'
            : isActive
            ? 'h-[48px] justify-between px-[14px] gap-2.5'
            : 'h-[46px] justify-between px-[14px] gap-2.5',
          isActive
            ? 'ds-sidebar-active font-semibold'
            : 'border border-transparent text-[var(--color-sidebar-text-secondary)] hover:bg-[var(--color-sidebar-surface-hover)] hover:text-[var(--color-sidebar-text)]'
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-1/2 -translate-y-1/2 w-[3px] h-[20px] rounded-[2px] ds-sidebar-active-indicator',
              isCompact ? '-start-[13px]' : '-start-[17px]'
            )}
          />
        )}

        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={cn(
              'size-[20px] shrink-0 transition-colors',
              isActive
                ? 'text-[var(--color-sidebar-active-text)]'
                : 'text-[var(--color-sidebar-text-muted)] group-hover:text-[var(--color-sidebar-text)]'
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {!isCompact && <span className="truncate">{item.label}</span>}
        </span>

        {!isCompact && item.badge !== undefined && item.badge > 0 && (
          <span
            className={cn(
              'h-[20px] min-w-[24px] px-[6px] rounded-full text-xs leading-[18px] font-medium inline-flex items-center justify-center tabular-fa border',
              isActive
                ? 'ds-sidebar-active-badge border-transparent'
                : 'bg-[var(--color-sidebar-surface)] text-[var(--color-sidebar-text-secondary)] border-[var(--color-sidebar-border)]'
            )}
          >
            {toPersianDigits(item.badge)}
          </span>
        )}

        {isCompact && item.badge !== undefined && item.badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-2.5 end-2.5 size-1.5 rounded-full ds-sidebar-active-indicator"
          />
        )}
      </button>
    );
  };

  const renderPanel = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div
        className={cn(
          'flex flex-col h-full ds-chrome-sidebar text-[var(--color-sidebar-text)]',
          isCompact
            ? 'rounded-[83px] px-[14px] py-[18px] gap-[20px]'
            : 'rounded-chrome p-[18px] gap-[20px]'
        )}
      >
        {/* Top Brand Block — Flat Figma Header (164:2196 / 164:2156) */}
        <div
          className={cn(
            'shrink-0 h-[60px] flex items-center',
            isCompact ? 'justify-center px-0' : 'justify-between gap-2 px-1'
          )}
        >
          <AlgonetLogo showText={!isCompact} compact={isCompact} tone="sidebar" />

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="بستن منو"
              className="size-8 inline-flex items-center justify-center rounded-full bg-[var(--color-sidebar-surface)] border border-[var(--color-sidebar-border)] text-[var(--color-sidebar-text-secondary)] hover:text-[var(--color-sidebar-text)] ds-focus-ring shrink-0"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Distinct Divider separating Brand from Workspace Navigation */}
        <div className="h-px w-full bg-[var(--color-sidebar-divider)] shrink-0" />

        {/* Navigation Links (negative mx + matching px prevents clipping the edge bar) */}
        <nav
          aria-label="ناوبری اصلی پورتال"
          className={cn(
            'flex-1 overflow-y-auto space-y-4',
            isCompact ? '-mx-[14px] px-[14px]' : '-mx-[18px] px-[18px]'
          )}
        >
          {/* Primary Workspace Links */}
          <div className="space-y-1.5">
            {!isCompact && (
              <div className="px-3 pb-1 text-xs leading-[18px] font-medium text-[var(--color-sidebar-text-muted)]">
                فضای کاری
              </div>
            )}
            <div className="space-y-1">
              {primaryItems.map((item) => renderNavItem(item, isCompact))}
            </div>
          </div>

          {/* Crisp Separator before Secondary Organization Links */}
          <div className="h-px w-full bg-[var(--color-sidebar-divider)] my-2" />

          {/* Secondary Links: نظرسنجی & قوانین و آیین‌نامه (Distinct from top links) */}
          <div className="space-y-1.5">
            {!isCompact && (
              <div className="px-3 pb-1 text-xs leading-[18px] font-medium text-[var(--color-sidebar-text-muted)]">
                سازمان و مقررات
              </div>
            )}
            <div className="space-y-1">
              {secondaryItems.map((item) => renderNavItem(item, isCompact))}
            </div>
          </div>
        </nav>

        {/* Bottom Organization Context & Collapse Trigger (Figma 164:2245 / 164:2251 / 164:2190) */}
        <div className="pt-1 shrink-0 space-y-3">
          {!isCompact && (
            <div className="rounded-md p-[14px] bg-[var(--color-sidebar-surface)] border border-[var(--color-sidebar-border)] space-y-1.5">
              <p className="text-sm font-medium leading-[20px] text-[var(--color-sidebar-text)] truncate">
                سازمان توسعه فناوری الگونت
              </p>
              <p className="flex items-center gap-1.5 text-xs leading-[18px] text-[var(--color-sidebar-text-muted)]">
                <CheckCircle2
                  className="size-3.5 shrink-0 text-[var(--color-sidebar-status-success)]"
                  aria-hidden="true"
                />
                <span className="truncate">همه سامانه‌ها در دسترس</span>
              </p>
            </div>
          )}

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCompact ? 'باز کردن منو' : 'جمع‌کردن منو'}
              title={isCompact ? 'باز کردن منو' : 'جمع‌کردن منو'}
              className={cn(
                'w-full flex items-center justify-center gap-2 rounded-full border border-[var(--color-sidebar-border)] bg-[var(--color-sidebar-surface)]',
                'text-xs leading-[18px] text-[var(--color-sidebar-text-secondary)] hover:bg-[var(--color-sidebar-surface-hover)] hover:text-[var(--color-sidebar-text)]',
                'transition-colors duration-150 ds-focus-ring',
                isCompact ? 'h-[60px] px-0' : 'h-[40px] px-4'
              )}
            >
              {isCompact ? (
                <PanelRightOpen className="size-[18px]" aria-hidden="true" />
              ) : (
                <>
                  <PanelRightClose className="size-[18px]" aria-hidden="true" />
                  <span>جمع‌کردن منو</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Floating Glass Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen p-4 transition-[width] duration-200 ease-standard z-30',
          collapsed ? 'w-[120px]' : 'w-[292px]'
        )}
      >
        {renderPanel(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex p-3 bg-[var(--color-backdrop)] backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="w-[276px] max-w-[85vw] h-full ds-animate-modal">
            {renderPanel(true)}
          </aside>
        </div>
      )}
    </>
  );
};
