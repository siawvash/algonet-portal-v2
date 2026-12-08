import React from 'react';
import {
  BarChart3,
  CalendarDays,
  FolderKanban,
  Home,
  type LucideIcon,
  UserRound,
} from 'lucide-react';
import { PortalNavId } from '../../types/portal';
import { cn } from '../../utils/cn';

interface BottomNavigationProps {
  activeNav: PortalNavId;
  onSelectNav: (nav: PortalNavId) => void;
}

const MOBILE_TABS: {
  id: PortalNavId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 'home', label: 'صفحه اصلی', icon: Home },
  { id: 'portfolio', label: 'پورتفولیو', icon: BarChart3 },
  { id: 'projects', label: 'پروژه‌ها', icon: FolderKanban },
  { id: 'calendar', label: 'تقویم', icon: CalendarDays },
  { id: 'profile', label: 'اطلاعات من', icon: UserRound },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeNav,
  onSelectNav,
}) => {
  return (
    <div className="lg:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] inset-x-3 z-30">
      <nav
        aria-label="ناوبری پایین موبایل"
        className="ds-chrome-sidebar rounded-topbar h-16 px-2 grid grid-cols-5 items-center"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectNav(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 h-12 rounded-md transition-colors duration-150 ds-focus-ring',
                active
                  ? 'ds-sidebar-active text-[var(--color-sidebar-active-text)] font-semibold'
                  : 'text-[var(--color-sidebar-text-muted)] hover:text-[var(--color-sidebar-text)]'
              )}
            >
              <Icon className="size-4" strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
              <span className="text-xs leading-[18px] truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
