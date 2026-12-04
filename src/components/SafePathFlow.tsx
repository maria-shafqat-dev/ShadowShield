import { useRef, useState } from 'react';
import { AlertCircle, RotateCcw, Route, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { SAFE_PATH_COPY } from '../i18n/safePathCopy';
import { checkSafetyGuard } from '../safety';
import { computePresetDeadlineIso } from '../safePathChecks';
import {
  saveRoadmapToHistory,
  saveStepCheckToHistory,
  updateRoadmapStepsInHistory,
  type SavedRoadmapItem,
} from '../services/historyDb';
import { runSafePathPipeline } from '../services/safePath';
import type {
  SafePathAnswers,
  SafePathLanguage,
  SafePathLoadingPhase,
  SafePathResult,
  SafePathStage,
  StepVerificationRecord,
} from '../types/safePath';
import { FooterDisclaimer } from './DesignPrimitives';
import { SafePathControls } from './SafePathControls';
import { SafePathRoadmap } from './SafePathRoadmap';
import { SafePathWizard } from './SafePathWizard';
import { SafetySupportCard } from './SafetySupportCard';

interface SafePathFlowProps {
  onExitHome: () => void;
  initialLanguage?: SafePathLanguage;
  initialSaved?: {
    roadmap: SavedRoadmapItem;
    checks: StepVerificationRecord[];
  } | null;
}

function createInitialAnswers(): SafePathAnswers {
  return {
    goal: null,
    field: null,
    deadlineDate: computePresetDeadlineIso('three_months'),
    deadlinePreset: 'three_months',
    city: 'Peshawar',
    targetCountry: 'Pakistan',
    skills: '',
    budget: '',
    educationLevel: null,
  };
}

function answersFromSavedRoadmap(saved: SavedRoadmapItem): SafePathAnswers {
  return {
    goal: saved.goal,
    field: saved.field,
    deadlineDate: saved.deadline || computePresetDeadlineIso('three_months'),
    deadlinePreset: null,
    city: 'Peshawar',
    targetCountry: saved.targetCountry || 'Pakistan',
    skills: saved.skills || '',
    budget: saved.budget || '',
    educationLevel: null,
  };
}

function doneIdsFromSavedRoadmap(saved: SavedRoadmapItem): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const step of saved.steps) {
    if (step.done) {
      map[step.id] = true;
    }
  }
  return map;
}

export function SafePathFlow({
  onExitHome,
  initialLanguage = 'en',
  initialSaved = null,
}: SafePathFlowProps) {
  const [language, setLanguage] = useState<SafePathLanguage>(
    initialSaved?.roadmap.language ?? initialLanguage
  );
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [answers, setAnswers] = useState<SafePathAnswers>(() =>
    initialSaved ? answersFromSavedRoadmap(initialSaved.roadmap) : createInitialAnswers()
  );
  const [stage, setStage] = useState<SafePathStage>(initialSaved ? 'roadmap' : 'wizard');
  const [loadingPhase, setLoadingPhase] = useState<SafePathLoadingPhase>('scout');
  const [result, setResult] = useState<SafePathResult | null>(() =>
    initialSaved
      ? {
          platforms: initialSaved.roadmap.platforms,
          steps: initialSaved.roadmap.steps,
          usedCuratedFallback: initialSaved.roadmap.usedCuratedFallback,
        }
      : null
  );
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>(() =>
    initialSaved ? doneIdsFromSavedRoadmap(initialSaved.roadmap) : {}
  );
  const [verificationRecords, setVerificationRecords] = useState<StepVerificationRecord[]>(
    () => initialSaved?.checks ?? []
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [safetyHalt, setSafetyHalt] = useState<boolean>(false);

  const [roadmapId, setRoadmapId] = useState<string>(
    () => initialSaved?.roadmap.id ?? `rm-${Date.now()}`
  );
  const [saveToHistory, setSaveToHistory] = useState<boolean>(Boolean(initialSaved));
  const [isSavingHistory, setIsSavingHistory] = useState<boolean>(false);
  const [roadmapSaved, setRoadmapSaved] = useState<boolean>(Boolean(initialSaved));
  const [saveHistoryError, setSaveHistoryError] = useState<string | null>(null);
  const roadmapSavedRef = useRef<boolean>(Boolean(initialSaved));

  const copy = SAFE_PATH_COPY[language];

  const handleUpdateAnswers = (patch: Partial<SafePathAnswers>) => {
    setAnswers((prev) => ({ ...prev, ...patch }));
  };

  const persistRoadmapIfNeeded = async (
    targetId: string,
    targetAnswers: SafePathAnswers,
    targetResult: SafePathResult,
    targetDoneIds: Record<string, boolean>,
    targetRecords: StepVerificationRecord[]
  ): Promise<boolean> => {
    setIsSavingHistory(true);
    setSaveHistoryError(null);
    try {
      const savedDocId = await saveRoadmapToHistory(
        targetId,
        targetAnswers,
        targetResult,
        language,
        targetDoneIds,
        true
      );
      if (savedDocId) {
        roadmapSavedRef.current = true;
        setRoadmapSaved(true);
        for (const rec of targetRecords) {
          await saveStepCheckToHistory(savedDocId, rec, true);
        }
      }
      return true;
    } catch (err) {
      setSaveHistoryError(
        err instanceof Error ? err.message : 'Could not save to history right now.'
      );
      setSaveToHistory(false);
      return false;
    } finally {
      setIsSavingHistory(false);
    }
  };

  const handleToggleSaveHistory = async (enabled: boolean) => {
    setSaveHistoryError(null);
    setSaveToHistory(enabled);
    if (enabled && result && !roadmapSavedRef.current) {
      await persistRoadmapIfNeeded(
        roadmapId,
        answers,
        result,
        doneIds,
        verificationRecords
      );
    }
  };

  const handleToggleDone = (stepId: string) => {
    setDoneIds((prev) => {
      const next = { ...prev, [stepId]: !prev[stepId] };
      if (saveToHistory && roadmapSavedRef.current && result) {
        void updateRoadmapStepsInHistory(roadmapId, result.steps, next, true).catch(
          (err) => {
            setSaveHistoryError(
              err instanceof Error ? err.message : 'Could not update saved step.'
            );
          }
        );
      }
      return next;
    });
  };

  const handleAddVerificationRecord = (record: StepVerificationRecord) => {
    setVerificationRecords((prev) => [record, ...prev]);

    if (saveToHistory && result) {
      void (async () => {
        try {
          let currentId = roadmapId;
          if (!roadmapSavedRef.current) {
            const saved = await saveRoadmapToHistory(
              currentId,
              answers,
              result,
              language,
              doneIds,
              true
            );
            if (saved) {
              currentId = saved;
              roadmapSavedRef.current = true;
              setRoadmapSaved(true);
            }
          }
          await saveStepCheckToHistory(currentId, record, true);
        } catch (err) {
          setSaveHistoryError(
            err instanceof Error ? err.message : 'Could not save check result.'
          );
        }
      })();
    }
  };

  const handleStartOver = () => {
    setAnswers(createInitialAnswers());
    setWizardStep(1);
    setResult(null);
    setDoneIds({});
    setVerificationRecords([]);
    setErrorMessage(null);
    setSafetyHalt(false);
    setRoadmapId(`rm-${Date.now()}`);
    setSaveToHistory(false);
    setRoadmapSaved(false);
    roadmapSavedRef.current = false;
    setSaveHistoryError(null);
    setStage('wizard');
  };

  const handleSubmitPath = async () => {
    const safetyProbe = [
      answers.city,
      answers.targetCountry,
      answers.skills,
      answers.budget,
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ');

    if (safetyProbe && checkSafetyGuard(safetyProbe).triggered) {
      setSafetyHalt(true);
      return;
    }

    setStage('loading');
    setLoadingPhase('scout');
    setErrorMessage(null);

    try {
      const response = await runSafePathPipeline(answers, language, (phase) => {
        setLoadingPhase(phase);
      });

      if (response.safetyHalt) {
        setSafetyHalt(true);
        return;
      }

      if (!response.result) {
        throw new Error('Could not generate your Safe Path right now.');
      }

      const freshId = `rm-${Date.now()}`;
      setRoadmapId(freshId);
      setDoneIds({});
      setRoadmapSaved(false);
      roadmapSavedRef.current = false;
      setResult(response.result);
      setStage('roadmap');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please retry.'
      );
      setStage('error');
    }
  };

  if (safetyHalt) {
    return (
      <SafetySupportCard
        onStartOver={() => {
          handleStartOver();
          onExitHome();
        }}
      />
    );
  }

  if (stage === 'loading') {
    const phases: Array<{
      id: SafePathLoadingPhase;
      label: string;
      Icon: typeof Search;
    }> = [
      { id: 'scout', label: copy.loadingScout, Icon: Search },
      { id: 'authenticity', label: copy.loadingAuthenticity, Icon: ShieldCheck },
      { id: 'planner', label: copy.loadingPlanner, Icon: Route },
    ];
    const currentIndex = phases.findIndex((p) => p.id === loadingPhase);

    return (
      <div dir={copy.dir} className="mx-auto max-w-[1040px] space-y-6 ss-fade-up">
        <SafePathControls
          language={language}
          onLanguageChange={setLanguage}
          speechText={`${copy.loadingTitle}. ${phases[currentIndex]?.label ?? ''}`}
          onHome={onExitHome}
        />

        <section className="mx-auto max-w-3xl rounded-[24px] border border-white/80 bg-white/80 p-6 shadow-sm backdrop-blur-md sm:p-8 space-y-6">
          <div className="space-y-1 text-center">
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[var(--ink)]">
              {copy.loadingTitle}
            </h1>
            <p className="text-[15px] font-medium text-[var(--muted)]">
              {[answers.targetCountry || 'Pakistan', answers.goal ? copy.goals[answers.goal] : '']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {phases.map(({ id, label, Icon }, idx) => {
              const isActive = idx === currentIndex;
              const isDone = idx < currentIndex;
              return (
                <div
                  key={id}
                  className={`flex items-center gap-2.5 rounded-[16px] border px-3.5 py-3 text-[14px] font-bold transition-all ${
                    isActive
                      ? 'border-[var(--ink)] bg-[#FFF9DB] text-[var(--ink)] shadow-xs'
                      : isDone
                        ? 'border-[var(--low)] bg-[#E6F5EE] text-[#145338]'
                        : 'border-[var(--line)] bg-[var(--paper)]/70 text-[var(--muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="leading-snug">{label}</span>
                </div>
              );
            })}
          </div>

          {/* Glassmorphic Vertical Timeline Loading Skeleton */}
          <div className="relative space-y-5 pt-3 ps-10" aria-hidden="true">
            <div className="absolute top-6 bottom-6 start-[18px] w-1 rounded-full bg-gradient-to-b from-[#2F9E6E]/60 via-[#FFD84D]/70 to-[#E8E1D6]" />
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="relative">
                <div className="absolute -start-10 top-5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#FFF9DB] to-[#EFE8DC] shadow-sm">
                  <div className="h-3.5 w-3.5 rounded-full bg-[#D5CBBF] animate-pulse" />
                </div>
                <div className="rounded-[20px] border border-white/90 bg-gradient-to-br from-white/90 to-[#FAF7F2]/80 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="ss-skeleton h-6 w-16 rounded-full" />
                      <div className="ss-skeleton h-6 w-24 rounded-full" />
                    </div>
                    <div className="ss-skeleton h-6 w-24 rounded-full" />
                  </div>
                  <div className="ss-skeleton h-6 w-3/4 rounded-lg" />
                  <div className="space-y-1.5">
                    <div className="ss-skeleton h-4 w-full rounded-md" />
                    <div className="ss-skeleton h-4 w-5/6 rounded-md" />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <div className="ss-skeleton h-7 w-28 rounded-lg" />
                    <div className="ss-skeleton h-7 w-32 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <FooterDisclaimer
          label={copy.disclaimerLine}
          fullNote={copy.disclaimerLine}
        />
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div dir={copy.dir} className="mx-auto max-w-[1040px] space-y-6 ss-fade-up">
        <SafePathControls
          language={language}
          onLanguageChange={setLanguage}
          speechText={errorMessage || copy.retry}
          onBack={() => {
            setWizardStep(5);
            setStage('wizard');
          }}
          onHome={onExitHome}
        />

        <section
          role="alert"
          className="mx-auto max-w-2xl rounded-[24px] border border-[var(--moderate)]/60 bg-white/85 p-7 sm:p-9 text-center shadow-sm backdrop-blur-md space-y-5"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--moderate)] bg-[#FFF7DB] text-[#664400]">
            <AlertCircle className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[24px] font-extrabold text-[var(--ink)]">
              {copy.roadmapTitle}
            </h1>
            <p className="text-[16px] font-medium text-[#664400]">
              {errorMessage || 'We could not build your roadmap right now. Please try again.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handleSubmitPath()}
              className="ss-btn-primary inline-flex items-center justify-center gap-2 px-6 text-[16px]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWizardStep(4);
                setStage('wizard');
              }}
              className="ss-btn-secondary inline-flex items-center justify-center gap-2 px-6 text-[16px]"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>{copy.editDetails}</span>
            </button>
          </div>
        </section>

        <FooterDisclaimer
          label={copy.disclaimerLine}
          fullNote={copy.disclaimerLine}
        />
      </div>
    );
  }

  if (stage === 'roadmap' && result) {
    return (
      <SafePathRoadmap
        language={language}
        onLanguageChange={setLanguage}
        answers={answers}
        result={result}
        doneIds={doneIds}
        onToggleDone={handleToggleDone}
        saveToHistory={saveToHistory}
        isSavingHistory={isSavingHistory}
        roadmapSaved={roadmapSaved}
        saveHistoryError={saveHistoryError}
        onToggleSaveHistory={(next) => void handleToggleSaveHistory(next)}
        verificationRecords={verificationRecords}
        onAddVerificationRecord={handleAddVerificationRecord}
        onSafetyHalt={() => setSafetyHalt(true)}
        onStartOver={handleStartOver}
        onExitHome={onExitHome}
      />
    );
  }

  return (
    <SafePathWizard
      language={language}
      onLanguageChange={setLanguage}
      step={wizardStep}
      onStepChange={setWizardStep}
      answers={answers}
      onUpdateAnswers={handleUpdateAnswers}
      onSubmitPath={() => void handleSubmitPath()}
      onExitHome={onExitHome}
    />
  );
}
