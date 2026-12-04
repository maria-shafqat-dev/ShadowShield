import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  FileText,
  Flag,
  Globe,
  GraduationCap,
  Plane,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SAFE_PATH_COPY, speakTextAloud, stopSpeaking } from '../i18n/safePathCopy';
import { formatShortDate, isValidHttpsUrl } from '../safePathChecks';
import type {
  RoadmapIconKey,
  RoadmapIconType,
  RoadmapStep,
  SafePathAnswers,
  SafePathLanguage,
  SafePathResult,
  StepVerificationRecord,
  TrustTier,
  VettedPlatform,
} from '../types/safePath';
import { CheckedStepsTab } from './CheckedStepsTab';
import { FooterDisclaimer } from './DesignPrimitives';
import { SafePathControls } from './SafePathControls';
import { renderGoalIcon } from './SafePathWizard';
import { SaveHistoryToggle } from './SaveHistoryToggle';
import { StepVerifyInputSheet } from './StepVerifyInputSheet';
import { StepVerifyResultView } from './StepVerifyResultView';

interface SafePathRoadmapProps {
  language: SafePathLanguage;
  onLanguageChange: (lang: SafePathLanguage) => void;
  answers: SafePathAnswers;
  result: SafePathResult;
  doneIds: Record<string, boolean>;
  onToggleDone: (stepId: string) => void;
  saveToHistory: boolean;
  isSavingHistory: boolean;
  roadmapSaved: boolean;
  saveHistoryError: string | null;
  onToggleSaveHistory: (enabled: boolean) => void;
  verificationRecords: StepVerificationRecord[];
  onAddVerificationRecord: (record: StepVerificationRecord) => void;
  onSafetyHalt: () => void;
  onStartOver: () => void;
  onExitHome: () => void;
}

function renderTimelineIcon(
  iconType: RoadmapIconType | undefined,
  fallbackIcon: RoadmapIconKey,
  cls = 'h-5 w-5'
) {
  switch (iconType) {
    case 'search':
      return <Search className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'document':
      return <FileText className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'verify':
      return <ShieldCheck className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'apply':
      return <Send className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'visa':
      return <BadgeCheck className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'flight':
      return <Plane className={cls} strokeWidth={2} aria-hidden="true" />;
  }

  switch (fallbackIcon) {
    case 'file-text':
      return <FileText className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'search':
      return <Search className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'user-check':
      return <UserCheck className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'upload':
      return <Upload className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'send':
      return <Send className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'award':
      return <Award className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={cls} strokeWidth={2} aria-hidden="true" />;
    case 'graduation-cap':
      return <GraduationCap className={cls} strokeWidth={2} aria-hidden="true" />;
  }
}

function renderTrustBadge(tier: TrustTier, label: string) {
  if (tier === 'official_match') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--low)]/50 bg-[#E6F5EE] px-3 py-1 text-[13px] font-bold text-[#145338] whitespace-nowrap">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#145338]" strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (tier === 'likely_genuine') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ink)]/25 bg-[var(--paper)] px-3 py-1 text-[13px] font-bold text-[var(--ink)] whitespace-nowrap">
        <Shield className="h-4 w-4 shrink-0 text-[var(--ink)]" strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--moderate)] bg-[#FFF7DB] px-3 py-1 text-[13px] font-bold text-[#664400] whitespace-nowrap">
      <ShieldQuestion className="h-4 w-4 shrink-0 text-[#664400]" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? done / total : 0;
  const offset = c * (1 - ratio);

  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" stroke="#EFE8DC" strokeWidth="6" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="#2F9E6E"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 32 32)"
        style={{ transition: 'stroke-dashoffset 250ms ease' }}
      />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#1C1917"
        className="text-[14px] font-bold font-mono"
      >
        {done}/{total}
      </text>
    </svg>
  );
}

export function SafePathRoadmap({
  language,
  onLanguageChange,
  answers,
  result,
  doneIds,
  onToggleDone,
  saveToHistory,
  isSavingHistory,
  roadmapSaved,
  saveHistoryError,
  onToggleSaveHistory,
  verificationRecords,
  onAddVerificationRecord,
  onSafetyHalt,
  onStartOver,
  onExitHome,
}: SafePathRoadmapProps) {
  const copy = SAFE_PATH_COPY[language];
  const [activeTab, setActiveTab] = useState<'roadmap' | 'checked'>('roadmap');
  const [verifyTargetStep, setVerifyTargetStep] = useState<RoadmapStep | null>(null);
  const [selectedVerifyRecord, setSelectedVerifyRecord] =
    useState<StepVerificationRecord | null>(null);
  const [speakingStepId, setSpeakingStepId] = useState<string | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (result.steps[0]) {
      initial[result.steps[0].id] = true;
    }
    if (result.steps[1]) {
      initial[result.steps[1].id] = true;
    }
    return initial;
  });

  useEffect(() => {
    setExpandedIds((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const next: Record<string, boolean> = {};
      result.steps.slice(0, 2).forEach((s) => {
        next[s.id] = true;
      });
      return next;
    });
  }, [result.steps]);

  const steps = result.steps;
  const platforms = result.platforms;

  const latestRecordByStepId = useMemo(() => {
    const map: Record<string, StepVerificationRecord> = {};
    for (const rec of verificationRecords) {
      if (!map[rec.stepId]) {
        map[rec.stepId] = rec;
      }
    }
    return map;
  }, [verificationRecords]);

  const resolvePlatformForStep = (step: RoadmapStep | null): VettedPlatform | null => {
    if (!step) return platforms[0] ?? null;
    if (typeof step.platformIndex === 'number' && platforms[step.platformIndex]) {
      return platforms[step.platformIndex];
    }
    if (step.officialUrl && isValidHttpsUrl(step.officialUrl)) {
      return {
        name: step.officialPortalName || step.officialDomain || 'Official Portal',
        category: answers.goal || 'job',
        whyItMatches: step.phaseTitle || step.title,
        officialDomain: step.officialDomain || '',
        sourceUrl: step.officialUrl,
        usesHttps: true,
        domainClass: 'other',
        matchesCurated: true,
        isLookalike: false,
        isGrounded: true,
        trustTier: 'official_match',
      };
    }
    return platforms[0] ?? null;
  };

  const doneCount = useMemo(
    () => steps.filter((s) => Boolean(doneIds[s.id])).length,
    [steps, doneIds]
  );

  const progressRatio = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;

  // First uncompleted step is "current"
  const currentStepId = useMemo(() => {
    const firstPending = steps.find((s) => !doneIds[s.id]);
    return firstPending ? firstPending.id : null;
  }, [steps, doneIds]);

  const toggleExpandStep = (stepId: string) => {
    setExpandedIds((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const toggleDocCheckbox = (stepId: string, docIdx: number) => {
    const key = `${stepId}::${docIdx}`;
    setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSpeakStep = (step: RoadmapStep) => {
    if (speakingStepId === step.id) {
      stopSpeaking();
      setSpeakingStepId(null);
      return;
    }
    const title = step.phaseTitle || step.title;
    const timeline = step.estimatedTimeline || step.displayDateShort;
    const summary = step.actionSummary || '';
    const docs = (step.requiredDocuments?.length ? step.requiredDocuments : step.whatYouNeed).join(', ');
    const alert = step.scamWarning || step.warningSign;
    const text = [
      `${copy.timelineStepBadge(step.stepNumber || 1)}: ${title}`,
      timeline,
      summary,
      `${copy.requiredDocumentsLabel}: ${docs}`,
      `${copy.scamAlertLabel}: ${alert}`,
    ]
      .filter(Boolean)
      .join('. ');

    setSpeakingStepId(step.id);
    const ok = speakTextAloud(text, language, () => setSpeakingStepId(null));
    if (!ok) setSpeakingStepId(null);
  };

  const screenSpeechText = useMemo(() => {
    const stepSummary = steps
      .map((s) => `${s.estimatedTimeline || s.displayDateShort}: ${s.phaseTitle || s.title}`)
      .join('. ');
    return `${copy.roadmapTitle}. ${copy.doneProgress(doneCount, steps.length)}. ${stepSummary}. ${copy.disclaimerLine}`;
  }, [copy, doneCount, steps]);

  if (selectedVerifyRecord) {
    return (
      <>
        <StepVerifyResultView
          language={language}
          onLanguageChange={onLanguageChange}
          record={selectedVerifyRecord}
          onBack={() => setSelectedVerifyRecord(null)}
          onCheckAnother={() => {
            const matchedStep =
              steps.find((s) => s.id === selectedVerifyRecord.stepId) ?? steps[0] ?? null;
            setSelectedVerifyRecord(null);
            if (matchedStep) {
              setVerifyTargetStep(matchedStep);
            }
          }}
        />
        {verifyTargetStep && (
          <StepVerifyInputSheet
            language={language}
            onLanguageChange={onLanguageChange}
            step={verifyTargetStep}
            platform={resolvePlatformForStep(verifyTargetStep)}
            goal={answers.goal}
            onClose={() => setVerifyTargetStep(null)}
            onSafetyHalt={() => {
              setVerifyTargetStep(null);
              onSafetyHalt();
            }}
            onResultReady={(record) => {
              setVerifyTargetStep(null);
              onAddVerificationRecord(record);
              setSelectedVerifyRecord(record);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div dir={copy.dir} className="mx-auto max-w-[1040px] space-y-6 ss-fade-up">
      <SafePathControls
        language={language}
        onLanguageChange={onLanguageChange}
        speechText={screenSpeechText}
        onHome={onExitHome}
      />

      {/* Roadmap vs Checked Steps Tabs */}
      <div
        role="tablist"
        aria-label={copy.roadmapTitle}
        className="flex items-center gap-2 rounded-[18px] border border-white/80 bg-white/80 p-1.5 shadow-xs backdrop-blur-md w-full sm:w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'roadmap'}
          onClick={() => setActiveTab('roadmap')}
          className={`flex-1 sm:flex-initial min-h-[46px] rounded-[14px] px-5 text-[15px] font-bold transition-colors whitespace-nowrap ${
            activeTab === 'roadmap'
              ? 'bg-[var(--highlight)] text-[var(--ink)] shadow-2xs'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          {copy.roadmapTab}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'checked'}
          onClick={() => setActiveTab('checked')}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[46px] rounded-[14px] px-5 text-[15px] font-bold transition-colors whitespace-nowrap ${
            activeTab === 'checked'
              ? 'bg-[var(--highlight)] text-[var(--ink)] shadow-2xs'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <span>{copy.checkedStepsTab}</span>
          <span className="rounded-full bg-[var(--ink)] px-2 py-0.5 font-mono text-[13px] font-bold tabular-nums text-[var(--paper)]">
            {verificationRecords.length}
          </span>
        </button>
      </div>

      {activeTab === 'checked' ? (
        <CheckedStepsTab
          language={language}
          records={verificationRecords}
          onSelectRecord={(rec) => setSelectedVerifyRecord(rec)}
        />
      ) : (
        <>
          {/* Top Glassmorphic Progress Header + Profile Summary */}
          <section className="rounded-[24px] border border-white/90 bg-gradient-to-br from-white/90 via-white/80 to-[#FFFDF8]/85 p-5 sm:p-7 shadow-sm backdrop-blur-md space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <ProgressRing done={doneCount} total={steps.length} />
                <div className="space-y-1">
                  <h1 className="text-[26px] sm:text-[30px] font-extrabold leading-tight text-[var(--ink)]">
                    {copy.roadmapTitle}
                  </h1>
                  <p className="text-[15px] font-bold text-[#145338]">
                    {copy.doneProgress(doneCount, steps.length)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartOver}
                className="ss-btn-secondary inline-flex items-center gap-2 px-5 text-[15px] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>{copy.startOver}</span>
              </button>
            </div>

            {/* Profile Context Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[#FFF9DB]/80 px-3 py-1 text-[13px] font-bold text-[var(--ink)]">
                {renderGoalIcon(answers.goal, 'h-4 w-4')}
                <span>{answers.goal ? copy.goals[answers.goal] : 'Opportunity'}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[#E6F5EE]/80 px-3 py-1 text-[13px] font-bold text-[#145338]">
                <Globe className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>{(answers.targetCountry ?? '').trim() || 'Pakistan'}</span>
              </span>

              {answers.field && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/90 px-3 py-1 text-[13px] font-bold text-[var(--ink)]">
                  <span>{copy.fields[answers.field]}</span>
                </span>
              )}

              {answers.educationLevel && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/90 px-3 py-1 text-[13px] font-bold text-[var(--ink)]">
                  <GraduationCap className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>{copy.education[answers.educationLevel]}</span>
                </span>
              )}

              {answers.skills && answers.skills.trim() && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/90 px-3 py-1 text-[13px] font-bold text-[var(--ink)]">
                  <span>{answers.skills.trim()}</span>
                </span>
              )}

              {answers.budget && answers.budget.trim() && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/90 px-3 py-1 text-[13px] font-bold text-[var(--ink)]">
                  <span>{answers.budget.trim()}</span>
                </span>
              )}
            </div>
          </section>

          <section className="rounded-[20px] border border-white/85 bg-white/80 p-4 sm:p-5 shadow-xs backdrop-blur-md">
            <SaveHistoryToggle
              checked={saveToHistory}
              isSaving={isSavingHistory}
              isSaved={roadmapSaved}
              errorMessage={saveHistoryError}
              dir={copy.dir}
              label={
                language === 'ur'
                  ? 'یہ راستہ محفوظ کریں'
                  : language === 'roman'
                    ? 'Yeh rasta history mein save karain'
                    : 'Save this to my history'
              }
              helperText={
                language === 'ur'
                  ? 'بنیادی طور پر بند ہے۔ 30 دن تک محفوظ۔'
                  : language === 'roman'
                    ? 'Aam taur par band. 30 din tak mehfooz.'
                    : 'Off by default. Images are never saved. Kept 30 days.'
              }
              savedLabel={
                language === 'ur'
                  ? '30 دن کے لیے محفوظ'
                  : language === 'roman'
                    ? '30 din ke liye save'
                    : 'Saved for 30 days'
              }
              onChange={onToggleSaveHistory}
            />
          </section>

          {/* HERO: Light-Mode Glassmorphic Vertical Timeline */}
          <section
            aria-label={copy.roadmapTitle}
            className="relative overflow-hidden rounded-[28px] border border-white/90 bg-gradient-to-b from-white/85 via-[#FAF7F2]/90 to-white/85 p-5 sm:p-8 shadow-sm backdrop-blur-md"
          >
            {/* Soft Ambient Gradient Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 end-0 h-56 w-56 rounded-full bg-[#FFD84D]/18 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 start-0 h-56 w-56 rounded-full bg-[#2F9E6E]/12 blur-3xl"
            />

            {/* Start Anchor */}
            <div className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--line)] bg-white/90 px-4 py-3.5 shadow-2xs backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFD84D] to-[#F4C430] text-[var(--ink)] shadow-2xs">
                  {renderGoalIcon(answers.goal, 'h-5 w-5')}
                </span>
                <div>
                  <span className="block text-[12px] font-bold uppercase tracking-wide text-[var(--muted)]">
                    {copy.startLabel}
                  </span>
                  <span className="block text-[16px] font-bold text-[var(--ink)]">
                    {answers.goal ? copy.goals[answers.goal] : copy.roadmapTitle}
                    {answers.targetCountry ? ` · ${answers.targetCountry}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--paper)] px-3.5 py-1.5 text-[13px] font-bold text-[var(--ink)]">
                <Flag className="h-4 w-4 text-[#2F9E6E]" strokeWidth={2} aria-hidden="true" />
                <span>{copy.finishLabel}:</span>
                <span className="font-mono tabular-nums">
                  {formatShortDate(answers.deadlineDate)}
                </span>
              </div>
            </div>

            {/* Vertical Timeline Rail & Interactive Milestone Cards */}
            <div className="relative ps-14 sm:ps-16 space-y-5">
              {/* Solid Vertical Gradient Track */}
              <div
                aria-hidden="true"
                className="absolute top-4 bottom-4 start-[20px] sm:start-[22px] w-1.5 rounded-full bg-gradient-to-b from-[#2F9E6E]/35 via-[#FFD84D]/55 to-[#E5D9C5]"
              />
              {/* Completed Gradient Progress Overlay */}
              <div
                aria-hidden="true"
                style={{ height: `${progressRatio}%` }}
                className="absolute top-4 start-[20px] sm:start-[22px] w-1.5 rounded-full bg-gradient-to-b from-[#2F9E6E] to-[#1D7A52] transition-all duration-500"
              />

              {steps.map((step, index) => {
                const stepNum = step.stepNumber || index + 1;
                const phaseTitle = step.phaseTitle || step.title;
                const timelineText = step.estimatedTimeline || step.displayDateShort;
                const summaryText = step.actionSummary || '';
                const docsList =
                  step.requiredDocuments && step.requiredDocuments.length > 0
                    ? step.requiredDocuments
                    : step.whatYouNeed;
                const scamText = step.scamWarning || step.warningSign;
                const portalUrl = step.officialUrl && isValidHttpsUrl(step.officialUrl)
                  ? step.officialUrl
                  : '';
                const portalName = step.officialPortalName || step.officialDomain || '';
                const isOfficial = Boolean(portalUrl && step.isOfficialSource !== false);

                const isDone = Boolean(doneIds[step.id]);
                const isCurrent = step.id === currentStepId;
                const isExpanded = Boolean(expandedIds[step.id]);
                const latestCheck = latestRecordByStepId[step.id];
                const isSpeaking = speakingStepId === step.id;

                const docsReadyCount = docsList.filter((_, dIdx) =>
                  Boolean(checkedDocs[`${step.id}::${dIdx}`])
                ).length;

                const nodeStyle = isDone
                  ? 'border-white bg-gradient-to-br from-[#2F9E6E] to-[#1E7B52] text-white shadow-md ring-4 ring-[#2F9E6E]/20'
                  : isCurrent
                    ? 'border-[var(--ink)] bg-gradient-to-br from-[#FFE066] to-[#FFD84D] text-[var(--ink)] shadow-md ring-4 ring-[#FFD84D]/45'
                    : 'border-[var(--line)] bg-white text-[var(--ink)] shadow-sm';

                const cardStyle = isDone
                  ? 'border-[#2F9E6E]/45 bg-gradient-to-br from-white/95 to-[#F1FAF5]/85'
                  : isCurrent
                    ? 'border-[var(--ink)]/35 bg-gradient-to-br from-white/95 via-[#FFFDF5]/95 to-[#FFF8DC]/70 shadow-md'
                    : 'border-white/90 bg-white/80 hover:border-[var(--ink)]/25';

                const stampBadgeStyle =
                  latestCheck?.trafficLight.light === 'green'
                    ? 'border-[var(--low)] bg-[#E6F5EE] text-[#145338]'
                    : latestCheck?.trafficLight.light === 'amber'
                      ? 'border-[var(--moderate)] bg-[#FFF7DB] text-[#664400]'
                      : 'border-[var(--veryhigh)] bg-[#FCE8E8] text-[#8C1616]';

                return (
                  <article key={step.id} className="relative">
                    {/* Timeline Milestone Node */}
                    <button
                      type="button"
                      onClick={() => toggleExpandStep(step.id)}
                      aria-label={`${copy.timelineStepBadge(stepNum)}: ${phaseTitle}`}
                      className={`absolute -start-14 sm:-start-16 top-5 z-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${nodeStyle}`}
                    >
                      {isDone ? (
                        <Check className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} aria-hidden="true" />
                      ) : (
                        renderTimelineIcon(step.iconType, step.icon, 'h-5 w-5 sm:h-6 sm:w-6')
                      )}
                    </button>

                    {/* Expandable Glassmorphic Step Card */}
                    <div
                      className={`rounded-[22px] border backdrop-blur-md transition-all duration-200 ${cardStyle}`}
                    >
                      {/* Clickable Accordion Header */}
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpandStep(step.id)}
                        className="flex w-full items-start justify-between gap-3 p-5 text-start"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-0.5 text-[13px] font-extrabold ${
                                isDone
                                  ? 'bg-[#E6F5EE] text-[#145338]'
                                  : isCurrent
                                    ? 'bg-[var(--highlight)] text-[var(--ink)]'
                                    : 'bg-[var(--paper)] text-[var(--ink)] border border-[var(--line)]'
                              }`}
                            >
                              {copy.timelineStepBadge(stepNum)}
                            </span>

                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-white/90 px-3 py-0.5 font-mono text-[13px] font-bold text-[var(--muted)]">
                              <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                              <span>{timelineText}</span>
                            </span>

                            {step.displayDateShort && (
                              <span className="rounded-full bg-[var(--paper)] px-2.5 py-0.5 font-mono text-[12px] font-bold tabular-nums text-[var(--muted)]">
                                {step.displayDateShort}
                              </span>
                            )}

                            {isOfficial && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#2F9E6E]/40 bg-[#E6F5EE] px-2.5 py-0.5 text-[12px] font-bold text-[#145338]">
                                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                                <span>{copy.officialSourceBadge}</span>
                              </span>
                            )}

                            {latestCheck && (
                              <span
                                className={`inline-flex items-center rounded-full border border-dashed px-2.5 py-0.5 text-[12px] font-bold ${stampBadgeStyle}`}
                              >
                                {latestCheck.trafficLight.light === 'green'
                                  ? copy.verifyStep.stampChecked
                                  : copy.verifyStep.stampAttention}
                              </span>
                            )}
                          </div>

                          <h2 className="text-[19px] sm:text-[21px] font-extrabold leading-snug text-[var(--ink)]">
                            {phaseTitle}
                          </h2>

                          {!isExpanded && summaryText && (
                            <p className="text-[15px] text-[var(--muted)] line-clamp-2">
                              {summaryText}
                            </p>
                          )}
                        </div>

                        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-white/80 text-[var(--ink)]">
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {/* Expanded Card Details */}
                      {isExpanded && (
                        <div className="border-t border-[var(--line)]/70 px-5 pb-5 pt-4 space-y-4">
                          {/* Action Instructions */}
                          {summaryText && (
                            <p className="text-[16px] leading-relaxed text-[var(--ink)]">
                              {summaryText}
                            </p>
                          )}

                          {/* Required Documents Interactive Checklist */}
                          {docsList.length > 0 && (
                            <div className="rounded-[16px] border border-[var(--line)]/80 bg-white/75 p-4 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--ink)]">
                                  <FileCheck2
                                    className="h-4 w-4 text-[#2F9E6E]"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                  <span>{copy.requiredDocumentsLabel}</span>
                                </span>
                                <span className="font-mono text-[12px] font-bold tabular-nums text-[var(--muted)]">
                                  {docsReadyCount}/{docsList.length}
                                </span>
                              </div>

                              <ul className="grid gap-2 sm:grid-cols-2">
                                {docsList.map((docItem, dIdx) => {
                                  const docKey = `${step.id}::${dIdx}`;
                                  const docChecked = Boolean(checkedDocs[docKey]);
                                  return (
                                    <li key={docKey}>
                                      <label
                                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-[14px] font-medium transition-colors ${
                                          docChecked
                                            ? 'border-[#2F9E6E]/50 bg-[#E6F5EE]/75 text-[#145338]'
                                            : 'border-[var(--line)] bg-[var(--paper)]/70 text-[var(--ink)] hover:border-[var(--ink)]/40'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={docChecked}
                                          onChange={() => toggleDocCheckbox(step.id, dIdx)}
                                          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#2F9E6E]"
                                        />
                                        <span className={docChecked ? 'line-through opacity-85' : ''}>
                                          {docItem}
                                        </span>
                                      </label>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          )}

                          {/* Subtle Amber Scam Alert Callout Box */}
                          {scamText && (
                            <div className="rounded-[16px] border border-amber-300/80 bg-gradient-to-r from-amber-50/95 to-[#FFF7DB]/90 p-3.5">
                              <div className="flex items-start gap-2.5">
                                <AlertTriangle
                                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <div className="space-y-0.5">
                                  <span className="block text-[13px] font-extrabold uppercase tracking-wide text-amber-900">
                                    {copy.scamAlertLabel}
                                  </span>
                                  <p className="text-[14px] font-medium text-amber-950">
                                    {scamText}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Official Portal Card + Action Buttons */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {portalUrl && (
                                <a
                                  href={portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[var(--ink)] px-4 py-2 text-[14px] font-bold text-[var(--paper)] transition-transform hover:-translate-y-0.5"
                                >
                                  <span>
                                    {copy.visitOfficialPortal}
                                    {portalName ? `: ${portalName}` : ''}
                                  </span>
                                  <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                                </a>
                              )}

                              {!portalUrl && portalName && (
                                <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--paper)] px-3.5 py-1.5 text-[14px] font-bold text-[var(--ink)]">
                                  <Globe className="h-4 w-4 text-[var(--muted)]" strokeWidth={2} aria-hidden="true" />
                                  <span>{portalName}</span>
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (latestCheck) {
                                    setSelectedVerifyRecord(latestCheck);
                                  } else {
                                    setVerifyTargetStep(step);
                                  }
                                }}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--ink)]/35 bg-[#FFF9DB] px-3.5 py-2 text-[14px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--highlight)]"
                              >
                                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                                <span>
                                  {latestCheck
                                    ? copy.verifyStep.viewResultBtn
                                    : copy.verifyStep.checkReceivedBtn}
                                </span>
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSpeakStep(step)}
                                aria-label={isSpeaking ? copy.stopListening : copy.listen}
                                className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border transition-colors ${
                                  isSpeaking
                                    ? 'border-[var(--ink)] bg-[var(--highlight)] text-[var(--ink)]'
                                    : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]'
                                }`}
                              >
                                {isSpeaking ? (
                                  <VolumeX className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                ) : (
                                  <Volume2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleDone(step.id)}
                                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3.5 py-2 text-[14px] font-bold transition-colors ${
                                  isDone
                                    ? 'border-[#2F9E6E] bg-[#2F9E6E] text-white'
                                    : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--ink)]'
                                }`}
                              >
                                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                                <span>{isDone ? copy.completedLabel : copy.markAsDone}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Verified Official Portals Overview */}
          <section aria-labelledby="platforms-heading" className="space-y-4">
            <h2 id="platforms-heading" className="text-[24px] sm:text-[26px] font-bold leading-tight text-[var(--ink)]">
              {copy.platformsTitle}
            </h2>

            {result.usedCuratedFallback && (
              <div className="rounded-[16px] border border-[var(--moderate)] bg-[#FFF7DB] px-4 py-3 text-[15px] font-medium text-[#664400]">
                {platforms.length > 0 ? copy.fallbackNotice : copy.noPlatformsNotice}
              </div>
            )}

            {platforms.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {platforms.map((platform, idx) => (
                  <article
                    key={`${platform.sourceUrl}-${idx}`}
                    className="flex flex-col justify-between gap-4 rounded-[20px] border border-white/90 bg-white/85 p-6 shadow-xs backdrop-blur-md"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[19px] font-bold text-[var(--ink)]">
                          {platform.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {platform.trustTier === 'official_match' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#2F9E6E]/45 bg-[#E6F5EE] px-2.5 py-0.5 text-[12px] font-bold text-[#145338]">
                              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                              <span>{copy.officialSourceBadge}</span>
                            </span>
                          )}
                          {renderTrustBadge(
                            platform.trustTier,
                            copy.tiers[platform.trustTier]
                          )}
                        </div>
                      </div>

                      <p className="font-mono text-[14px] text-[var(--muted)]">
                        {platform.officialDomain}
                      </p>

                      <p className="text-[15px] text-[var(--ink)] line-clamp-2">
                        {platform.whyItMatches}
                      </p>

                      {platform.concern && (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--moderate)] bg-[#FFF7DB] px-3 py-1.5 text-[13px] font-bold text-[#664400]">
                          <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                          <span>{platform.concern}</span>
                        </span>
                      )}
                    </div>

                    {isValidHttpsUrl(platform.sourceUrl) && (
                      <a
                        href={platform.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ss-btn-primary inline-flex items-center justify-center gap-2 px-5 text-[15px] whitespace-nowrap"
                      >
                        <span>{copy.visitOfficialPortal}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <FooterDisclaimer
            label={copy.disclaimerLine}
            fullNote={copy.disclaimerLine}
          />
        </>
      )}

      {verifyTargetStep && (
        <StepVerifyInputSheet
          language={language}
          onLanguageChange={onLanguageChange}
          step={verifyTargetStep}
          platform={resolvePlatformForStep(verifyTargetStep)}
          goal={answers.goal}
          onClose={() => setVerifyTargetStep(null)}
          onSafetyHalt={() => {
            setVerifyTargetStep(null);
            onSafetyHalt();
          }}
          onResultReady={(record) => {
            setVerifyTargetStep(null);
            onAddVerificationRecord(record);
            setSelectedVerifyRecord(record);
          }}
        />
      )}
    </div>
  );
}
