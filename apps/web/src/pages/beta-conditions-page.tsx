import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  FlaskConical,
  MessageSquare,
  Package,
  Rocket,
  Server,
  Shield,
} from 'lucide-react';
import { motion } from 'motion/react';

import { PageFooter, QuickSettings } from '@/components/common';
import { Button } from '@/components/ui';
import { APP_VERSION } from '@/lib/app-version';

// ═══════════════════════════════════════════════════════════════════════════
// BETA CONDITIONS PAGE — Accessible at /beta-conditions
// Explains the beta scope, limitations, SLA, and data policies
// ═══════════════════════════════════════════════════════════════════════════

interface ConditionSectionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay: number;
}

function ConditionSection({ icon, title, description, delay }: Readonly<ConditionSectionProps>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="flex gap-4 rounded-lg border border-border/30 bg-card p-4"
    >
      <div className="mt-0.5 shrink-0 text-amber-500">{icon}</div>
      <div>
        <h3 className="mb-1 text-sm font-semibold">{title}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </motion.div>
  );
}

export function BetaConditionsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const sections = [
    {
      icon: <Package className="h-5 w-5" />,
      titleKey: 'beta.conditionsIncluded',
      descKey: 'beta.conditionsIncludedDesc',
    },
    {
      icon: <Rocket className="h-5 w-5" />,
      titleKey: 'beta.conditionsInProgress',
      descKey: 'beta.conditionsInProgressDesc',
    },
    {
      icon: <AlertTriangle className="h-5 w-5" />,
      titleKey: 'beta.conditionsLimitations',
      descKey: 'beta.conditionsLimitationsDesc',
    },
    {
      icon: <Shield className="h-5 w-5" />,
      titleKey: 'beta.conditionsData',
      descKey: 'beta.conditionsDataDesc',
    },
    {
      icon: <MessageSquare className="h-5 w-5" />,
      titleKey: 'beta.conditionsFeedback',
      descKey: 'beta.conditionsFeedbackDesc',
    },
    {
      icon: <Server className="h-5 w-5" />,
      titleKey: 'beta.conditionsSla',
      descKey: 'beta.conditionsSlaDesc',
    },
  ];

  return (
    <div className="relative flex min-h-screen flex-col">
      <QuickSettings />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void navigate(-1)}
            className="mb-4 -ml-2 text-muted-foreground"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            {t('common.back')}
          </Button>

          <div className="mb-3 flex items-center gap-3">
            <FlaskConical className="h-6 w-6 text-amber-500" />
            <h1 className="text-xl font-bold">{t('beta.conditionsTitle')}</h1>
            {/* eslint-disable-next-line i18next/no-literal-string -- "v" prefix is a universal version convention, not UI text */}
            <span className="inline-flex items-center rounded-full border border-amber-500/20 bg-amber-500/15 px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-wider text-amber-500 uppercase">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{t('beta.bannerDescription')}</p>
        </motion.div>

        {/* Sections */}
        <div className="space-y-3">
          {sections.map((section, i) => (
            <ConditionSection
              key={section.titleKey}
              icon={section.icon}
              title={t(section.titleKey)}
              description={t(section.descKey)}
              delay={0.1 + i * 0.08}
            />
          ))}
        </div>
      </main>

      <PageFooter showVersion />
    </div>
  );
}
