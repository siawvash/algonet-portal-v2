import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarDays,
  Check,
  Contact,
  Copy,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Hash,
  Laptop,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { NetworkDevice, UserPersona } from '../types/portal';
import { INSURANCE_COVERAGE_SCHEDULE } from '../data/portalData';
import { toPersianDigits } from '../utils/formatters';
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
import { Dialog } from '../components/ui/Dialog';
import { Field, Input, Select, Textarea } from '../components/ui/FormControls';

interface ProfileViewProps {
  persona: UserPersona;
  bioOverride?: string;
  avatarToneOverride?: 'inverted' | 'nested' | 'glass';
  locationOverride?: string;
  devices: NetworkDevice[];
  onUpdateProfileMeta: (bio: string, avatarTone: 'inverted' | 'nested' | 'glass') => void;
  onUpdateLocation: (location: string) => void;
  onAddDevice: (device: Omit<NetworkDevice, 'id' | 'status' | 'lastSeen'>) => void;
  onNotify: (title: string, description?: string) => void;
}

const DEVICE_ICONS: Record<NetworkDevice['type'], React.FC<{ className?: string }>> = {
  لپ‌تاپ: Laptop,
  موبایل: Smartphone,
  تبلت: Tablet,
  'ایستگاه کاری': Monitor,
};

const LOCATION_PRESETS = [
  'تهران، ساختمان مرکزی الگونت · طبقه ۴ · ایستگاه A-14',
  'تهران، ساختمان مرکزی الگونت · طبقه ۳ · استودیو محصول',
  'تهران، ساختمان مرکزی الگونت · طبقه ۵ · مدیریت پروژه',
  'دورکاری (فعال از خارج سازمان)',
] as const;

export const ProfileView: React.FC<ProfileViewProps> = ({
  persona,
  bioOverride,
  avatarToneOverride = 'nested',
  locationOverride,
  devices,
  onUpdateProfileMeta,
  onUpdateLocation,
  onAddDevice,
  onNotify,
}) => {
  const [showSensitive, setShowSensitive] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [draftBio, setDraftBio] = useState(bioOverride ?? persona.bio);
  const [draftTone, setDraftTone] = useState<'inverted' | 'nested' | 'glass'>(
    avatarToneOverride
  );
  const [bioError, setBioError] = useState<string | undefined>();

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [draftLocation, setDraftLocation] = useState(locationOverride ?? persona.location);
  const [locationError, setLocationError] = useState<string | undefined>();

  const [insuranceModalOpen, setInsuranceModalOpen] = useState(false);
  const [coverageQuery, setCoverageQuery] = useState('');

  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [devName, setDevName] = useState('');
  const [devType, setDevType] = useState<NetworkDevice['type']>('لپ‌تاپ');
  const [devMac, setDevMac] = useState('');
  const [devIp, setDevIp] = useState('10.24.18.145');
  const [devErrors, setDevErrors] = useState<{ name?: string; mac?: string; ip?: string }>({});

  const activeBio = bioOverride ?? persona.bio;
  const activeLocation = locationOverride ?? persona.location;

  const filteredCoverageRows = INSURANCE_COVERAGE_SCHEDULE.rows.filter((row) => {
    const q = coverageQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.title.toLowerCase().includes(q) ||
      row.ceilingRial.includes(q) ||
      row.ceilingToman.toLowerCase().includes(q)
    );
  });

  const copyValue = (key: string, value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(key);
    onNotify(`کپی شد: ${label}`, value);
    window.setTimeout(() => setCopiedField(null), 1500);
  };

  const maskValue = (val: string) => {
    if (showSensitive) return val;
    if (val.length <= 4) return '••••';
    return `${val.slice(0, 3)}••••${val.slice(-2)}`;
  };

  const handleOpenEdit = () => {
    setDraftBio(activeBio);
    setDraftTone(avatarToneOverride);
    setBioError(undefined);
    setEditOpen(true);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftBio.trim().length < 10) {
      setBioError('بیوگرافی کوتاه باید حداقل ۱۰ کاراکتر باشد.');
      return;
    }
    onUpdateProfileMeta(draftBio.trim(), draftTone);
    setEditOpen(false);
  };

  const handleOpenLocationEdit = () => {
    setDraftLocation(activeLocation);
    setLocationError(undefined);
    setLocationModalOpen(true);
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftLocation.trim().length < 4) {
      setLocationError('لطفاً محل استقرار معتبر با حداقل ۴ کاراکتر وارد کنید.');
      return;
    }
    onUpdateLocation(draftLocation.trim());
    setLocationModalOpen(false);
  };

  const handleCreateDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string; mac?: string; ip?: string } = {};
    if (devName.trim().length < 3) {
      errs.name = 'نام دستگاه باید حداقل ۳ کاراکتر باشد.';
    }
    if (!/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(devMac.trim())) {
      errs.mac = 'آدرس MAC معتبر با فرمت AA:BB:CC:DD:EE:FF وارد کنید.';
    }
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(devIp.trim())) {
      errs.ip = 'آدرس IPv4 معتبر وارد کنید.';
    }
    setDevErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onAddDevice({
      name: devName.trim(),
      type: devType,
      macAddress: devMac.trim().toUpperCase(),
      ipAddress: devIp.trim(),
    });
    setDevName('');
    setDevMac('');
    setDeviceModalOpen(false);
  };

  const avatarToneClass =
    avatarToneOverride === 'inverted'
      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]'
      : avatarToneOverride === 'glass'
      ? 'ds-active-glass text-[var(--color-text-primary)]'
      : 'bg-[var(--color-surface-nested)] text-[var(--color-text-primary)]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
            اطلاعات من و پرونده سازمانی
          </h2>
          <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
            اطلاعات هویتی، اطلاعات فردی محرمانه، سوابق بیمه و دستگاه‌های متصل به شبکه الگونت
          </p>
        </div>
        <Badge variant="neutral" icon={<ShieldCheck className="size-3.5" aria-hidden="true" />}>
          بخش هویت محرمانه (جدا از گزارش‌های پورتفولیو)
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Identity & Position */}
        <Card className="h-full flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                <UserRound className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <CardTitle>۱. هویت پایه و موقعیت سازمانی</CardTitle>
                <CardDescription>مشخصات عمومی قابل نمایش به همکاران سازمان</CardDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={<Edit3 className="size-3.5" aria-hidden="true" />}
              onClick={handleOpenEdit}
            >
              ویرایش پروفایل
            </Button>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'size-16 rounded-full flex items-center justify-center text-lg font-bold shrink-0 border border-[var(--color-border-strong)]',
                    avatarToneClass
                  )}
                >
                  {persona.initials}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold leading-[27px] text-[var(--color-text-primary)]">
                      {persona.persianName}
                    </h4>
                    <Badge variant="primary">{persona.roleLabel}</Badge>
                  </div>
                  <p dir="ltr" className="num-ltr text-sm text-[var(--color-text-muted)] text-end">
                    {persona.englishName} · @{persona.username}
                  </p>
                  <p className="text-sm font-medium leading-[21px] text-[var(--color-text-secondary)]">
                    {persona.positionTitle}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-1.5">
                <p className="text-xs leading-[18px] font-medium text-[var(--color-text-muted)]">
                  معرفی و حیطه مسئولیت
                </p>
                <p className="text-sm leading-[21px] text-[var(--color-text-primary)]">{activeBio}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] flex flex-col justify-between">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <Building2 className="size-3.5" aria-hidden="true" />
                  <span>واحد سازمانی</span>
                </p>
                <p className="text-sm font-semibold leading-[21px] text-[var(--color-text-primary)] mt-1">
                  {persona.department}
                </p>
              </div>
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    <span>محل استقرار</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenLocationEdit}
                    aria-label="ویرایش محل استقرار"
                    className="h-7 max-md:min-h-[36px] px-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-nested)] text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-default)] inline-flex items-center gap-1 transition-colors ds-focus-ring"
                  >
                    <Edit3 className="size-3" aria-hidden="true" />
                    <span>تغییر</span>
                  </button>
                </div>
                <p className="text-sm font-semibold leading-[21px] text-[var(--color-text-primary)]">
                  {activeLocation}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Personal Information */}
        <Card className="h-full flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                <Contact className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <CardTitle>۲. اطلاعات فردی و تماس</CardTitle>
                <CardDescription>داده‌های هویتی محافظت‌شده (تاریخ تولد تنها در این کارت)</CardDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={
                showSensitive ? (
                  <EyeOff className="size-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="size-3.5" aria-hidden="true" />
                )
              }
              onClick={() => setShowSensitive((s) => !s)}
            >
              {showSensitive ? 'مخفی‌سازی' : 'نمایش مقادیر'}
            </Button>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between gap-2.5">
            {[
              {
                key: 'personnelCode',
                label: 'کد پرسنلی',
                value: persona.personnelCode,
                ltr: true,
                sensitive: false,
                icon: <Hash className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
              {
                key: 'nationalId',
                label: 'کد ملی',
                value: persona.nationalId,
                ltr: true,
                sensitive: true,
                icon: <CreditCard className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
              {
                key: 'birthDate',
                label: 'تاریخ تولد',
                value: persona.birthDate,
                ltr: false,
                sensitive: true,
                icon: <Calendar className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
              {
                key: 'email',
                label: 'ایمیل سازمانی',
                value: persona.email,
                ltr: true,
                sensitive: false,
                icon: <Mail className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
              {
                key: 'extension',
                label: 'شماره داخلی تلفن',
                value: persona.extension,
                ltr: true,
                sensitive: false,
                icon: <Phone className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
              {
                key: 'mobile',
                label: 'شماره موبایل',
                value: persona.mobile,
                ltr: true,
                sensitive: true,
                icon: <Smartphone className="size-3.5 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />,
              },
            ].map((row) => {
              const displayValue = row.sensitive ? maskValue(row.value) : row.value;
              const isCopied = copiedField === row.key;
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)]"
                >
                  <span className="inline-flex items-center gap-2 text-sm leading-[21px] text-[var(--color-text-secondary)]">
                    {row.icon}
                    <span>{row.label}</span>
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      dir={row.ltr ? 'ltr' : 'rtl'}
                      className={cn(
                        'text-sm font-semibold leading-[21px] text-[var(--color-text-primary)] truncate',
                        row.ltr ? 'num-ltr' : 'tabular-fa'
                      )}
                    >
                      {displayValue}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue(row.key, row.value, row.label)}
                      aria-label={`کپی ${row.label}`}
                      className="size-7 inline-flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors ds-focus-ring shrink-0"
                    >
                      {isCopied ? (
                        <Check className="size-3.5 text-[var(--color-semantic-success)]" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Card 3: Insurance & Contract */}
        <Card className="h-full flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <CardTitle>۳. بیمه و سوابق همکاری</CardTitle>
                <CardDescription>پوشش بیمه پایه، تکمیلی آسیا و تاریخ شروع همکاری</CardDescription>
              </div>
            </div>
            <Badge variant="success" icon={<ShieldCheck className="size-3" aria-hidden="true" />}>
              بیمه فعال
            </Badge>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] space-y-1">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">نوع بیمه پایه</p>
                <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                  {persona.basicInsurance}
                </p>
              </div>
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] space-y-1">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">شماره بیمه</p>
                <p
                  dir="ltr"
                  className="num-ltr text-sm font-bold leading-[21px] text-[var(--color-text-primary)] text-end"
                >
                  {persona.insuranceNumber}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-md border border-[var(--color-border-default)] bg-[var(--color-surface-nested-soft)] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">طرح بیمه تکمیلی</p>
                <p className="text-sm font-bold leading-[21px] text-[var(--color-text-primary)]">
                  {persona.supplementaryPlan}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<FileText className="size-3.5" aria-hidden="true" />}
                onClick={() => {
                  setCoverageQuery('');
                  setInsuranceModalOpen(true);
                }}
              >
                فایل PDF تعهدات بیمه
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] space-y-1">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  <span>تاریخ اعتبار بیمه‌نامه</span>
                </p>
                <p className="text-sm font-semibold leading-[21px] text-[var(--color-text-primary)] tabular-fa">
                  {persona.insuranceExpiry}
                </p>
              </div>
              <div className="p-3.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] space-y-1">
                <p className="text-xs leading-[18px] text-[var(--color-text-muted)] flex items-center gap-1">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  <span>تاریخ شروع همکاری</span>
                </p>
                <p className="text-sm font-semibold leading-[21px] text-[var(--color-text-primary)] tabular-fa">
                  {persona.joinDate}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Network Devices */}
        <Card className="h-full flex flex-col">
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                <Laptop className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <CardTitle>۴. دستگاه‌های متصل به شبکه</CardTitle>
                <CardDescription>
                  {toPersianDigits(devices.length)} دستگاه ثبت‌شده در کنترل دسترسی شبکه الگونت
                </CardDescription>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="size-3.5" aria-hidden="true" />}
              onClick={() => {
                setDevErrors({});
                setDeviceModalOpen(true);
              }}
            >
              ثبت دستگاه جدید
            </Button>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col">
            <div className="flex-1 overflow-x-auto border border-[var(--color-border-subtle)] rounded-md">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-[var(--color-surface-nested-soft)] border-b border-[var(--color-border-subtle)] text-xs leading-[18px] text-[var(--color-text-muted)]">
                    <th className="py-2.5 px-3 text-start font-medium">دستگاه و نوع</th>
                    <th className="py-2.5 px-3 text-start font-medium">آدرس MAC / IP</th>
                    <th className="py-2.5 px-3 text-end font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-subtle)]">
                  {devices.map((dev) => {
                    const DevIcon = DEVICE_ICONS[dev.type] ?? Laptop;
                    return (
                      <tr key={dev.id} className="bg-[var(--color-surface-card)]">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="size-8 rounded-sm bg-[var(--color-surface-nested)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-text-primary)] shrink-0">
                              <DevIcon className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p
                                dir="ltr"
                                className="num-ltr text-xs font-bold leading-[18px] text-[var(--color-text-primary)] text-end"
                              >
                                {dev.name}
                              </p>
                              <p className="text-xs leading-[18px] text-[var(--color-text-muted)]">
                                {dev.type} · {dev.lastSeen}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div dir="ltr" className="num-ltr text-xs leading-[18px] text-end space-y-0.5">
                            <p className="font-medium text-[var(--color-text-primary)]">
                              {dev.macAddress}
                            </p>
                            <p className="text-[var(--color-text-muted)]">{dev.ipAddress}</p>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-end">
                          <Badge
                            variant={dev.status === 'active' ? 'success' : 'neutral'}
                            icon={
                              dev.status === 'active' ? (
                                <Wifi className="size-3" aria-hidden="true" />
                              ) : (
                                <WifiOff className="size-3" aria-hidden="true" />
                              )
                            }
                          >
                            {dev.status === 'active' ? 'آنلاین / فعال' : 'غیرفعال'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Avatar & Bio Dialog */}
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="ویرایش آواتار و معرفی کوتاه"
        description="تغییرات در پروفایل سازمانی شما نمایش داده می‌شوند"
      >
        <form onSubmit={handleSaveBio} className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              سبک نمایش آواتار مونوکروم
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'nested',
                    label: 'سطح تودرتو',
                    cls: 'bg-[var(--color-surface-nested)] text-[var(--color-text-primary)]',
                  },
                  {
                    id: 'inverted',
                    label: 'کنتراست معکوس',
                    cls: 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)]',
                  },
                  {
                    id: 'glass',
                    label: 'شیشه‌ای فعال',
                    cls: 'ds-active-glass text-[var(--color-text-primary)]',
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftTone(opt.id)}
                  className={cn(
                    'p-3 rounded-md border flex items-center gap-2.5 text-xs font-medium ds-focus-ring',
                    draftTone === opt.id
                      ? 'border-[var(--color-border-focus)] bg-[var(--color-surface-nested)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)]'
                  )}
                >
                  <span
                    className={cn(
                      'size-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border border-[var(--color-border-default)]',
                      opt.cls
                    )}
                  >
                    {persona.initials}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Field id="profile-bio" label="بیوگرافی کوتاه" required error={bioError}>
            <Textarea
              id="profile-bio"
              value={draftBio}
              onChange={(e) => {
                setDraftBio(e.target.value);
                if (bioError) setBioError(undefined);
              }}
              error={Boolean(bioError)}
            />
          </Field>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ذخیره تغییرات
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Edit Work Location Modal */}
      <Dialog
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        mobileSheet
        maxWidthClass="md:max-w-[500px]"
        title="ویرایش محل استقرار"
        description="تعیین طبقه، ایستگاه کاری یا وضعیت استقرار فعلی شما"
      >
        <form onSubmit={handleSaveLocation} className="space-y-4">
          <Field id="profile-location" label="محل استقرار فعلی" required error={locationError}>
            <Input
              id="profile-location"
              value={draftLocation}
              onChange={(e) => {
                setDraftLocation(e.target.value);
                if (locationError) setLocationError(undefined);
              }}
              error={Boolean(locationError)}
              placeholder="مثلاً: تهران، ساختمان مرکزی · طبقه ۴ · ایستگاه A-14"
            />
          </Field>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">گزینه‌های پرکاربرد:</p>
            <div className="flex flex-wrap gap-1.5">
              {LOCATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDraftLocation(preset);
                    setLocationError(undefined);
                  }}
                  className={cn(
                    'h-7 px-3 rounded-full border text-xs transition-colors ds-focus-ring',
                    draftLocation === preset
                      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-on-accent)] border-transparent font-medium'
                      : 'bg-[var(--color-surface-nested)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={() => setLocationModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ذخیره محل استقرار
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Asia Supplementary Insurance Schedule PDF Modal */}
      <Dialog
        open={insuranceModalOpen}
        onClose={() => setInsuranceModalOpen(false)}
        mobileSheet
        maxWidthClass="md:max-w-[840px]"
        title={`${INSURANCE_COVERAGE_SCHEDULE.insurer} — جدول تعهدات و هزینه‌های قابل پرداخت`}
        description={`اعلام نرخ و شرایط بیمه‌های درمان گروهی (${INSURANCE_COVERAGE_SCHEDULE.planName}) · کد استعلام ${INSURANCE_COVERAGE_SCHEDULE.inquiryCode}`}
      >
        <div className="space-y-4">
          {/* Official PDF Document Header */}
          <div className="p-4 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-default)] flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-xs leading-[18px]">
              <div>
                <span className="text-[var(--color-text-muted)]">بیمه‌گذار:</span>
                <p className="font-bold text-[var(--color-text-primary)]">
                  {INSURANCE_COVERAGE_SCHEDULE.policyholder}
                </p>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)]">تعداد مشمولین:</span>
                <p className="font-bold text-[var(--color-text-primary)] tabular-fa">
                  {INSURANCE_COVERAGE_SCHEDULE.insuredCount} (طرح ۱)
                </p>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)]">تاریخ جدول:</span>
                <p className="font-bold text-[var(--color-text-primary)] tabular-fa">
                  {INSURANCE_COVERAGE_SCHEDULE.date}
                </p>
              </div>
              <div>
                <span className="text-[var(--color-text-muted)]">حق بیمه ماهانه هر نفر:</span>
                <p className="font-bold text-[var(--color-semantic-success)] tabular-fa">
                  {INSURANCE_COVERAGE_SCHEDULE.monthlyPremiumRial}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="ds-print-hide"
              icon={<Printer className="size-3.5" aria-hidden="true" />}
              onClick={() => window.print()}
            >
              چاپ / ذخیره PDF
            </Button>
          </div>

          <Input
            value={coverageQuery}
            onChange={(e) => setCoverageQuery(e.target.value)}
            startIcon={<Search className="size-4" aria-hidden="true" />}
            placeholder="جستجو در تعهدات بیمه (مثلاً بستری، دندانپزشکی، عینک، آزمایش)..."
            className="ds-print-hide"
          />

          <div className="overflow-x-auto border border-[var(--color-border-default)] rounded-md">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-[var(--color-surface-nested-soft)] border-b border-[var(--color-border-subtle)] text-xs leading-[18px] text-[var(--color-text-muted)]">
                  <th className="py-2.5 px-3 text-center font-medium w-12">ردیف</th>
                  <th className="py-2.5 px-3 text-start font-medium">شرح تعهدات بیمه‌گر (بیمه آسیا)</th>
                  <th className="py-2.5 px-3 text-center font-medium whitespace-nowrap">فرانشیز</th>
                  <th className="py-2.5 px-3 text-end font-medium whitespace-nowrap">
                    سقف تعهد قابل پرداخت
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {filteredCoverageRows.map((item) => (
                  <tr key={item.row} className="bg-[var(--color-surface-card)]">
                    <td className="py-2.5 px-3 text-center text-xs font-bold text-[var(--color-text-muted)] tabular-fa">
                      {toPersianDigits(item.row)}
                    </td>
                    <td className="py-2.5 px-3 text-xs leading-[20px] text-[var(--color-text-primary)]">
                      {item.title}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <Badge variant="neutral" className="tabular-fa">
                        {item.franchise}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-end whitespace-nowrap tabular-fa">
                      <p className="text-xs font-bold text-[var(--color-text-primary)]">
                        {item.ceilingRial} ریال
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        ({item.ceilingToman})
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] space-y-1.5">
            <p className="text-xs font-bold text-[var(--color-text-primary)]">
              خلاصه شرایط و تبصره‌های بیمه‌نامه:
            </p>
            <ul className="space-y-1 text-xs leading-[19px] text-[var(--color-text-secondary)] list-disc ps-5">
              {INSURANCE_COVERAGE_SCHEDULE.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </Dialog>

      {/* Add Device Dialog */}
      <Dialog
        open={deviceModalOpen}
        onClose={() => setDeviceModalOpen(false)}
        mobileSheet
        title="ثبت درخواست دستگاه جدید در شبکه"
        description="اطلاعات سخت‌افزاری دستگاه جهت صدور مجوز اتصال شبکه داخلی (NAC)"
      >
        <form onSubmit={handleCreateDevice} className="space-y-4">
          <Field id="dev-name" label="نام دستگاه" required error={devErrors.name}>
            <Input
              id="dev-name"
              value={devName}
              onChange={(e) => setDevName(e.target.value)}
              error={Boolean(devErrors.name)}
              placeholder='مثلاً: MacBook Air M3'
            />
          </Field>

          <Field id="dev-type" label="نوع دستگاه" required>
            <Select
              id="dev-type"
              value={devType}
              onChange={(e) => setDevType(e.target.value as NetworkDevice['type'])}
            >
              <option value="لپ‌تاپ">لپ‌تاپ</option>
              <option value="ایستگاه کاری">ایستگاه کاری</option>
              <option value="موبایل">موبایل</option>
              <option value="تبلت">تبلت</option>
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="dev-mac"
              label="آدرس MAC"
              required
              error={devErrors.mac}
              helperText="مثال: A4:83:E7:2B:91:C4"
            >
              <Input
                id="dev-mac"
                dir="ltr"
                className="num-ltr text-start"
                value={devMac}
                onChange={(e) => setDevMac(e.target.value)}
                error={Boolean(devErrors.mac)}
                placeholder="AA:BB:CC:DD:EE:FF"
              />
            </Field>

            <Field id="dev-ip" label="آدرس IP درخواستی" required error={devErrors.ip}>
              <Input
                id="dev-ip"
                dir="ltr"
                className="num-ltr text-start"
                value={devIp}
                onChange={(e) => setDevIp(e.target.value)}
                error={Boolean(devErrors.ip)}
                placeholder="10.24.18.145"
              />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <Button variant="outline" onClick={() => setDeviceModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" variant="primary" icon={<Check className="size-4" aria-hidden="true" />}>
              ثبت درخواست دستگاه
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
