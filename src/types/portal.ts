export type UserRole = 'dev' | 'design' | 'pm' | 'hr';

export type UserPresenceStatus =
  | 'present'
  | 'remote'
  | 'meeting'
  | 'leave'
  | 'unregistered';

export type PortalNavId =
  | 'home'
  | 'portfolio'
  | 'projects'
  | 'calendar'
  | 'profile'
  | 'surveys'
  | 'policies';

export type ServiceCategoryId = 'all' | 'general' | 'idp' | 'data-ml' | 'projects';
export type ServiceStatusTab = 'all' | 'pinned' | 'attention';

export type TimeRangeId = 'week' | 'month' | 'quarter' | 'year' | 'custom';
export type ChartScale = 'daily' | 'weekly' | 'monthly';
export type CalendarViewMode = 'month' | 'week' | 'day' | 'schedule';
export type CalendarEventType = 'sprint' | 'review' | 'deploy' | 'meeting' | 'task';

export type ServiceIconKey =
  | 'mail'
  | 'chat'
  | 'meet'
  | 'wiki'
  | 'pm'
  | 'time'
  | 'desk'
  | 'nextcloud'
  | 'algoteria'
  | 'gitlab'
  | 'devslot'
  | 'headlamp'
  | 'nexus'
  | 'kubeflow'
  | 'airflow'
  | 'openmetadata';

export interface ServiceMetric {
  label: string;
  value: string;
}

export interface ServiceSubItem {
  id: string;
  title: string;
  subtitle: string;
  metric: string;
  statusLabel: string;
  tone: 'primary' | 'secondary' | 'neutral';
}

export interface PortalService {
  id: string;
  code: string;
  persianTitle: string;
  englishName: string;
  shortTitle: string;
  category: Exclude<ServiceCategoryId, 'all'>;
  categoryTitle: string;
  description: string;
  badgeText: string;
  unreadCount: number;
  defaultPinned: boolean;
  needsAttention: boolean;
  uptime: string;
  responseTime: string;
  ownerTeam: string;
  leadName: string;
  leadRole: string;
  url: string;
  ctaLabel: string;
  iconKey: ServiceIconKey;
  allowedRoles: UserRole[];
  hasAccountByRole: Record<UserRole, boolean>;
  accessGuide: {
    prerequisites: string;
    approvalOwner: string;
    estimatedProvisionTime: string;
  };
  metrics: [ServiceMetric, ServiceMetric, ServiceMetric];
  subItems: ServiceSubItem[];
}

export interface MealOption {
  id: string;
  name: string;
  side: string;
  calories: string;
  servingTime: string;
  category: 'سنتی' | 'رژیمی' | 'گیاهی';
}

export interface PersonalTask {
  id: string;
  title: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'normal';
  dueDateIso?: string;
  dueTime?: string; // ASCII HH:MM e.g. '16:00'
  dueLabel?: string; // Backwards-compatible legacy field
  pinned?: boolean;
  createdAt: number;
}

export interface PersonalNote {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface NetworkDevice {
  id: string;
  name: string;
  type: 'لپ‌تاپ' | 'موبایل' | 'تبلت' | 'ایستگاه کاری';
  macAddress: string;
  ipAddress: string;
  status: 'active' | 'inactive';
  lastSeen: string;
}

export interface UserPersona {
  id: string;
  roleKey: UserRole;
  roleLabel: string;
  persianName: string;
  englishName: string;
  username: string;
  initials: string;
  positionTitle: string;
  department: string;
  bio: string;
  location: string;
  personnelCode: string;
  nationalId: string;
  birthDate: string;
  email: string;
  extension: string;
  mobile: string;
  basicInsurance: string;
  insuranceNumber: string;
  supplementaryPlan: string;
  insuranceExpiry: string;
  joinDate: string;
  devices: NetworkDevice[];
}

export interface ProjectTeamMember {
  name: string;
  initials: string;
  role: string;
  tone: 'primary' | 'secondary' | 'neutral';
}

export type ProjectLifecycle = 'active' | 'closed';

export interface ProjectMilestone {
  id: string;
  title: string;
  date: string;
  status: 'done' | 'current' | 'upcoming';
  deliverable: string;
}

export interface ProjectRiskItem {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high';
  owner: string;
  mitigation: string;
}

export interface ProjectImpactMetric {
  label: string;
  value: string;
  delta: string;
}

export interface ProjectExecutiveReport {
  sponsor: string;
  periodLabel: string;
  healthScore: number;
  plannedProgress: number;
  budgetUsedHours: number;
  budgetTotalHours: number;
  qualityRate: number;
  slaUptime: string;
  executiveSummary: string;
  businessImpacts: ProjectImpactMetric[];
  milestones: ProjectMilestone[];
  risks: ProjectRiskItem[];
  managementNote: string;
}

export interface PortalProject {
  id: string;
  code: string;
  title: string;
  englishTitle: string;
  category: string;
  roleForMember: string;
  manager: string;
  sprint: string;
  progress: number;
  openTasks: number;
  closedTasks: number;
  lifecycle: ProjectLifecycle;
  status: 'on-track' | 'review' | 'at-risk' | 'completed';
  isMemberByRole: Record<UserRole, boolean>;
  workspaceUrl: string;
  summary: string;
  goals: string[];
  techStack: string[];
  teamMembers: ProjectTeamMember[];
  executiveReport: ProjectExecutiveReport;
}

export interface CalendarEvent {
  id: string;
  title: string;
  isoDate: string;
  startTime: string;
  endTime: string;
  organizer: string;
  room: string;
  type: CalendarEventType;
  isOnline: boolean;
  meetUrl?: string;
  description: string;
  sourceTaskId?: string;
  completed?: boolean;
}

export interface NotificationAction {
  label: string;
  kind: 'checkin' | 'meet' | 'service' | 'worklog';
  targetId?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  serviceId?: string;
  serviceName: string;
  timeAgo: string;
  read: boolean;
  priority: 'critical' | 'high' | 'normal';
  primaryAction?: NotificationAction;
}

export interface WorkLogEntry {
  id: string;
  projectTitle: string;
  hours: number;
  jalaliDate: string;
  description: string;
  createdAtLabel: string;
}

export interface SupportTicket {
  id: string;
  code: string;
  category: 'سخت‌افزار' | 'شبکه' | 'نرم‌افزار';
  subject: string;
  description: string;
  createdAtLabel: string;
  status: 'باز' | 'در حال بررسی';
}

export interface PortfolioChartPoint {
  label: string;
  attendance: number;
  worklog: number;
  meetings: number;
}

export interface PortfolioProjectShare {
  projectId: string;
  projectTitle: string;
  role: string;
  hours: number;
  percentage: number;
  tone: 'primary' | 'secondary' | 'neutral';
}

export interface PortfolioDataset {
  attendanceHours: number;
  worklogHours: number;
  meetingHours: number;
  delayMinutes: number;
  remainingLeaveDays: number;
  series: Record<ChartScale, PortfolioChartPoint[]>;
  projectShares: PortfolioProjectShare[];
}

export interface SurveyQuestion {
  id: string;
  type: 'rating' | 'nps' | 'single' | 'multi' | 'text';
  title: string;
  subtitle?: string;
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

export type SurveyQuestionType = SurveyQuestion['type'];

export interface SurveyItem {
  id: string;
  title: string;
  department: string;
  deadline: string;
  questionsCount: number;
  estimatedMinutes: number;
  completed: boolean;
  description: string;
  questions: SurveyQuestion[];
}

export interface PolicySection {
  heading: string;
  clauses: string[];
}

export interface PolicyItem {
  id: string;
  code: string;
  title: string;
  category: string;
  updatedAt: string;
  summary: string;
  acknowledged: boolean;
  sections: PolicySection[];
}

export interface InsuranceCoverageRow {
  row: number;
  title: string;
  franchise: string;
  ceilingRial: string;
  ceilingToman: string;
  unit: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'primary' | 'secondary' | 'neutral' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}
