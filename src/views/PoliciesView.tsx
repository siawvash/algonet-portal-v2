import React, { useState } from 'react';
import {
  BookCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Code2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PolicyItem } from '../types/portal';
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
import { Dialog } from '../components/ui/Dialog';

interface PoliciesViewProps {
  policies: PolicyItem[];
  onAcknowledgePolicy: (id: string) => void;
}

export const PoliciesView: React.FC<PoliciesViewProps> = ({
  policies,
  onAcknowledgePolicy,
}) => {
  const [activePolicyId, setActivePolicyId] = useState<string | null>(null);
  const [readChecked, setReadChecked] = useState(false);

  const activePolicy = policies.find((p) => p.id === activePolicyId) ?? null;

  const openPolicyModal = (policy: PolicyItem) => {
    setActivePolicyId(policy.id);
    setReadChecked(policy.acknowledged);
  };

  const handleConfirmAcknowledge = () => {
    if (!activePolicy || !readChecked) return;
    onAcknowledgePolicy(activePolicy.id);
    setActivePolicyId(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold leading-[30px] text-[var(--color-text-primary)]">
          قوانین و آیین‌نامه
        </h2>
        <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
          مستندات رسمی امنیت اطلاعات، ساعات حضور منعطف و استانداردهای مهندسی الگونت
        </p>
      </div>

      <div className="space-y-4">
        {policies.map((policy) => (
          <Card
            key={policy.id}
            role="button"
            tabIndex={0}
            onClick={() => openPolicyModal(policy)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPolicyModal(policy);
              }
            }}
            className="cursor-pointer hover:border-[var(--color-border-strong)] transition-[border-color,box-shadow] ds-focus-ring"
          >
            <CardHeader className="flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span dir="ltr" className="num-ltr text-xs font-bold text-[var(--color-text-muted)]">
                    {policy.code}
                  </span>
                  <Badge
                    variant="neutral"
                    icon={
                      policy.category.includes('امنیت') ? (
                        <ShieldCheck className="size-3" aria-hidden="true" />
                      ) : policy.category.includes('منابع') ? (
                        <Users className="size-3" aria-hidden="true" />
                      ) : (
                        <Code2 className="size-3" aria-hidden="true" />
                      )
                    }
                  >
                    {policy.category}
                  </Badge>
                </div>
                <CardTitle>{policy.title}</CardTitle>
                <CardDescription className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>آخرین به‌روزرسانی: {policy.updatedAt}</span>
                </CardDescription>
              </div>
              {policy.acknowledged ? (
                <Badge variant="success" icon={<CheckCircle2 className="size-3" aria-hidden="true" />}>
                  مطالعه و تأیید شده
                </Badge>
              ) : (
                <Badge variant="warning" icon={<Clock className="size-3" aria-hidden="true" />}>
                  نیازمند تأیید مطالعه
                </Badge>
              )}
            </CardHeader>

            <CardContent>
              <p className="text-sm leading-[21px] text-[var(--color-text-secondary)]">
                {policy.summary}
              </p>
            </CardContent>

            <CardFooter>
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                <BookCheck className="size-4" aria-hidden="true" />
                <span>نسخه رسمی مصوب کمیته راهبری</span>
              </span>
              {policy.acknowledged ? (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<BookOpen className="size-3.5" aria-hidden="true" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    openPolicyModal(policy);
                  }}
                >
                  مشاهده متن آیین‌نامه
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<BookOpen className="size-3.5" aria-hidden="true" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    openPolicyModal(policy);
                  }}
                >
                  مطالعه و تأیید آیین‌نامه
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Policy Document Reader & Mandatory Acknowledgement Checkbox Modal */}
      <Dialog
        open={Boolean(activePolicy)}
        onClose={() => setActivePolicyId(null)}
        mobileSheet
        maxWidthClass="md:max-w-[700px]"
        title={activePolicy?.title ?? 'متن آیین‌نامه'}
        description={
          activePolicy
            ? `${activePolicy.code} · ${activePolicy.category} · نسخه ${activePolicy.updatedAt}`
            : undefined
        }
      >
        {activePolicy && (
          <div className="space-y-5">
            <div className="p-3.5 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-subtle)] text-sm leading-[22px] text-[var(--color-text-primary)]">
              {activePolicy.summary}
            </div>

            <div className="space-y-4">
              {activePolicy.sections.map((sec) => (
                <div
                  key={sec.heading}
                  className="p-4 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] space-y-2.5"
                >
                  <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
                    {sec.heading}
                  </h4>
                  <ul className="space-y-2 text-xs sm:text-sm leading-[21px] text-[var(--color-text-secondary)] list-disc ps-5">
                    {sec.clauses.map((clause) => (
                      <li key={clause}>{clause}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[var(--color-border-subtle)] space-y-4">
              {activePolicy.acknowledged ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-semantic-success)]">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>این آیین‌نامه پیش‌تر توسط شما مطالعه و تأیید شده است.</span>
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setActivePolicyId(null)}>
                    بستن
                  </Button>
                </div>
              ) : (
                <>
                  <label className="flex items-start gap-2.5 p-3 rounded-md bg-[var(--color-surface-nested-soft)] border border-[var(--color-border-default)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={readChecked}
                      onChange={(e) => setReadChecked(e.target.checked)}
                      className="mt-0.5 size-4 accent-[var(--color-brand-primary)] rounded shrink-0"
                    />
                    <span className="text-xs sm:text-sm leading-[21px] font-medium text-[var(--color-text-primary)]">
                      خوانده شد — متن کامل این آیین‌نامه را با دقت مطالعه کردم و رعایت مفاد آن را تأیید می‌کنم.
                    </span>
                  </label>

                  <div className="flex items-center justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setActivePolicyId(null)}>
                      انصراف
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<CheckCircle2 className="size-3.5" aria-hidden="true" />}
                      disabled={!readChecked}
                      onClick={handleConfirmAcknowledge}
                    >
                      تأیید و ثبت نهایی
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
