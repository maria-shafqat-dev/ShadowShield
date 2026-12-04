import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Compass,
  Globe,
  GraduationCap,
  Hammer,
  Landmark,
  Laptop,
  MapPin,
  Monitor,
  Plane,
  Shapes,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Wallet,
  Wrench,
} from 'lucide-react';
import { SAFE_PATH_COPY } from '../i18n/safePathCopy';
import { computePresetDeadlineIso, formatShortDate } from '../safePathChecks';
import type {
  EducationLevelId,
  QuickDeadlinePreset,
  SafePathAnswers,
  SafePathFieldId,
  SafePathGoalId,
  SafePathLanguage,
} from '../types/safePath';
import { FooterDisclaimer } from './DesignPrimitives';
import { SafePathControls } from './SafePathControls';

interface SafePathWizardProps {
  language: SafePathLanguage;
  onLanguageChange: (lang: SafePathLanguage) => void;
  step: number; // 1 | 2 | 3 | 4 | 5 (5 = summary)
  onStepChange: (step: number) => void;
  answers: SafePathAnswers;
  onUpdateAnswers: (patch: Partial<SafePathAnswers>) => void;
  onSubmitPath: () => void;
  onExitHome: () => void;
}

const GOAL_CARDS: Array<{
  id: SafePathGoalId;
  Icon: typeof Briefcase;
  tintClass: string;
}> = [
  { id: 'job', Icon: Briefcase, tintClass: 'bg-[#FFF7DB] border-[#E8E1D6]' },
  { id: 'admission', Icon: GraduationCap, tintClass: 'bg-[#E6F5EE] border-[#E8E1D6]' },
  { id: 'visa', Icon: Plane, tintClass: 'bg-[#E8F1FF] border-[#D4E2F7]' },
  { id: 'scholarship', Icon: Award, tintClass: 'bg-[#FFF7DB] border-[#E8E1D6]' },
  { id: 'internship', Icon: Compass, tintClass: 'bg-[#FAF7F2] border-[#E8E1D6]' },
  { id: 'online_earning', Icon: Laptop, tintClass: 'bg-[#FAF7F2] border-[#E8E1D6]' },
  { id: 'govt_service', Icon: Landmark, tintClass: 'bg-[#FFF1E6] border-[#E8E1D6]' },
];

const FIELD_CHIPS: Array<{
  id: SafePathFieldId;
  Icon: typeof Monitor;
}> = [
  { id: 'it', Icon: Monitor },
  { id: 'medical', Icon: Stethoscope },
  { id: 'engineering', Icon: Wrench },
  { id: 'business', Icon: TrendingUp },
  { id: 'teaching', Icon: BookOpen },
  { id: 'skilled_work', Icon: Hammer },
  { id: 'other', Icon: Shapes },
];

const DEADLINE_PRESETS: QuickDeadlinePreset[] = [
  'this_month',
  'three_months',
  'six_months',
  'this_year',
];

const EDUCATION_LEVELS: EducationLevelId[] = [
  'matric',
  'intermediate',
  'bachelors',
  'masters',
];

const POPULAR_COUNTRIES = [
  'Pakistan',
  'Germany',
  'United Kingdom',
  'Canada',
  'UAE',
  'Saudi Arabia',
  'USA',
  'Australia',
];

const BUDGET_PRESETS = [
  'Scholarship / Funded',
  'Under $2,000',
  '$2,000 – $10,000',
  'Self-funded ($10,000+)',
];

export function renderGoalIcon(goal: SafePathGoalId | null, cls = 'h-6 w-6') {
  const match = GOAL_CARDS.find((g) => g.id === goal);
  const Icon = match?.Icon ?? Briefcase;
  return <Icon className={cls} strokeWidth={1.75} aria-hidden="true" />;
}

export function SafePathWizard({
  language,
  onLanguageChange,
  step,
  onStepChange,
  answers,
  onUpdateAnswers,
  onSubmitPath,
  onExitHome,
}: SafePathWizardProps) {
  const copy = SAFE_PATH_COPY[language];

  const getSpeechForCurrentStep = (): string => {
    if (step === 1) {
      return `${copy.q1Title}. ${GOAL_CARDS.map((g) => copy.goals[g.id]).join(', ')}`;
    }
    if (step === 2) {
      return `${copy.q2Title}. ${FIELD_CHIPS.map((f) => copy.fields[f.id]).join(', ')}`;
    }
    if (step === 3) {
      return `${copy.q3Title}. ${DEADLINE_PRESETS.map((d) => copy.deadlines[d]).join(', ')}`;
    }
    if (step === 4) {
      return `${copy.q4Title}. ${copy.targetCountryLabel}: ${answers.targetCountry || 'Pakistan'}. ${copy.skillsLabel}: ${answers.skills || copy.notSpecified}`;
    }
    const gText = answers.goal ? copy.goals[answers.goal] : '';
    const fText = answers.field ? copy.fields[answers.field] : '';
    const dText = formatShortDate(answers.deadlineDate);
    const countryText = (answers.targetCountry ?? '').trim() || 'Pakistan';
    return `${copy.summaryTitle}. ${gText}. ${fText}. ${countryText}. ${dText}. ${copy.findMyPath}`;
  };

  const todayMinIso = new Date().toISOString().slice(0, 10);

  return (
    <div dir={copy.dir} className="mx-auto max-w-[1040px] space-y-6 ss-fade-up">
      <SafePathControls
        language={language}
        onLanguageChange={onLanguageChange}
        speechText={getSpeechForCurrentStep()}
        onBack={step > 1 ? () => onStepChange(step - 1) : undefined}
        onHome={onExitHome}
      />

      {/* Progress Dots (4 steps + summary) */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="flex items-center gap-3"
          role="progressbar"
          aria-valuenow={Math.min(step, 4)}
          aria-valuemin={1}
          aria-valuemax={4}
        >
          {[1, 2, 3, 4].map((dot) => {
            const isCompleted = step > dot;
            const isCurrent = step === dot;
            return (
              <button
                key={dot}
                type="button"
                onClick={() => {
                  if (dot <= step) onStepChange(dot);
                }}
                disabled={dot > step}
                aria-label={copy.stepOf(dot, 4)}
                className={`flex h-12 w-12 items-center justify-center rounded-full border text-[15px] font-bold transition-all ${
                  isCurrent
                    ? 'scale-105 border-[var(--ink)] bg-[var(--highlight)] text-[var(--ink)]'
                    : isCompleted
                      ? 'border-[var(--low)] bg-[var(--low)] text-white'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                ) : (
                  dot
                )}
              </button>
            );
          })}
        </div>
        <p className="text-[14px] font-medium text-[var(--muted)]">
          {step <= 4 ? copy.stepOf(step, 4) : copy.summaryTitle}
        </p>
      </div>

      {/* SCREEN 1: What do you want? */}
      {step === 1 && (
        <section className="ss-card mx-auto max-w-3xl p-6 sm:p-8 space-y-6">
          <h1 className="text-center text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
            {copy.q1Title}
          </h1>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {GOAL_CARDS.map(({ id, Icon, tintClass }) => {
              const selected = answers.goal === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onUpdateAnswers({ goal: id });
                    onStepChange(2);
                  }}
                  className={`flex min-h-[124px] flex-col items-center justify-center gap-3 rounded-[20px] border p-4 text-center transition-all duration-200 hover:-translate-y-0.5 ${
                    selected
                      ? 'border-[var(--ink)] bg-[#FFF9DB] ring-2 ring-[var(--highlight)]'
                      : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)]'
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${tintClass} text-[var(--ink)]`}
                  >
                    <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="text-[16px] font-bold text-[var(--ink)]">
                    {copy.goals[id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* SCREEN 2: Which field? */}
      {step === 2 && (
        <section className="ss-card mx-auto max-w-3xl p-6 sm:p-8 space-y-6">
          <h1 className="text-center text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
            {copy.q2Title}
          </h1>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {FIELD_CHIPS.map(({ id, Icon }) => {
              const selected = answers.field === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onUpdateAnswers({ field: id });
                    onStepChange(3);
                  }}
                  className={`flex min-h-[84px] items-center gap-3 rounded-[16px] border px-4 py-3 text-start transition-all duration-200 hover:-translate-y-0.5 ${
                    selected
                      ? 'border-[var(--ink)] bg-[#FFF9DB] ring-2 ring-[var(--highlight)]'
                      : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)]'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]">
                    <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="text-[15px] font-bold text-[var(--ink)]">
                    {copy.fields[id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* SCREEN 3: By when? */}
      {step === 3 && (
        <section className="ss-card mx-auto max-w-2xl p-6 sm:p-8 space-y-6">
          <h1 className="text-center text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
            {copy.q3Title}
          </h1>

          <div className="grid grid-cols-2 gap-3.5">
            {DEADLINE_PRESETS.map((preset) => {
              const selected = answers.deadlinePreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onUpdateAnswers({
                      deadlinePreset: preset,
                      deadlineDate: computePresetDeadlineIso(preset),
                    })
                  }
                  className={`flex min-h-[64px] items-center justify-center gap-2.5 rounded-[16px] border px-4 py-3 text-[15px] font-bold transition-all ${
                    selected
                      ? 'border-[var(--ink)] bg-[#FFF9DB] text-[var(--ink)] ring-2 ring-[var(--highlight)]'
                      : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                  }`}
                >
                  <Calendar className="h-5 w-5 shrink-0 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
                  <span>{copy.deadlines[preset]}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="safepath-deadline-date"
              className="block text-center text-[14px] font-medium text-[var(--muted)]"
            >
              {copy.deadlineLabel}
            </label>
            <input
              id="safepath-deadline-date"
              type="date"
              min={todayMinIso}
              value={answers.deadlineDate}
              onChange={(e) =>
                onUpdateAnswers({
                  deadlineDate: e.target.value,
                  deadlinePreset: null,
                })
              }
              style={{ colorScheme: 'light' }}
              className="mx-auto block min-h-[56px] w-full max-w-xs rounded-[14px] border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-center text-[17px] font-bold text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!answers.deadlineDate}
            onClick={() => onStepChange(4)}
            className="ss-btn-primary flex w-full items-center justify-center gap-2 px-6 text-[17px] disabled:opacity-45"
          >
            <span>{copy.next}</span>
            <ArrowRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </section>
      )}

      {/* SCREEN 4: Target Country, Education, Skills & Budget */}
      {step === 4 && (
        <section className="ss-card mx-auto max-w-2xl p-6 sm:p-8 space-y-6">
          <h1 className="text-center text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
            {copy.q4Title}
          </h1>

          {/* Target Country */}
          <div className="space-y-2.5">
            <label
              htmlFor="safepath-target-country"
              className="flex items-center gap-2 text-[15px] font-bold text-[var(--ink)]"
            >
              <Globe className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.targetCountryLabel}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {POPULAR_COUNTRIES.map((country) => {
                const selected = (answers.targetCountry ?? '').trim().toLowerCase() === country.toLowerCase();
                return (
                  <button
                    key={country}
                    type="button"
                    onClick={() => onUpdateAnswers({ targetCountry: country })}
                    className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-[14px] font-bold transition-all ${
                      selected
                        ? 'border-[var(--ink)] bg-[var(--highlight)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {country}
                  </button>
                );
              })}
            </div>
            <input
              id="safepath-target-country"
              type="text"
              value={answers.targetCountry ?? ''}
              onChange={(e) => onUpdateAnswers({ targetCountry: e.target.value })}
              placeholder={copy.targetCountryPlaceholder}
              maxLength={80}
              className="min-h-[52px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 text-[16px] font-medium text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          {/* Current City */}
          <div className="space-y-2">
            <label
              htmlFor="safepath-city"
              className="flex items-center gap-2 text-[15px] font-bold text-[var(--ink)]"
            >
              <MapPin className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.cityLabel}</span>
            </label>
            <input
              id="safepath-city"
              type="text"
              value={answers.city}
              onChange={(e) => onUpdateAnswers({ city: e.target.value })}
              placeholder={copy.cityPlaceholder}
              maxLength={80}
              className="min-h-[52px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 text-[16px] font-medium text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          {/* Education Level */}
          <div className="space-y-2.5">
            <span className="flex items-center gap-2 text-[15px] font-bold text-[var(--ink)]">
              <GraduationCap className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.educationLabel}</span>
            </span>
            <div className="grid grid-cols-2 gap-3">
              {EDUCATION_LEVELS.map((edu) => {
                const selected = answers.educationLevel === edu;
                return (
                  <button
                    key={edu}
                    type="button"
                    onClick={() =>
                      onUpdateAnswers({
                        educationLevel: selected ? null : edu,
                      })
                    }
                    className={`flex min-h-[52px] items-center justify-center gap-2 rounded-[16px] border px-4 py-2.5 text-[15px] font-bold transition-all ${
                      selected
                        ? 'border-[var(--ink)] bg-[#FFF9DB] text-[var(--ink)] ring-2 ring-[var(--highlight)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <span>{copy.education[edu]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skills / Target Role */}
          <div className="space-y-2">
            <label
              htmlFor="safepath-skills"
              className="flex items-center gap-2 text-[15px] font-bold text-[var(--ink)]"
            >
              <Sparkles className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.skillsLabel}</span>
            </label>
            <input
              id="safepath-skills"
              type="text"
              value={answers.skills ?? ''}
              onChange={(e) => onUpdateAnswers({ skills: e.target.value })}
              placeholder={copy.skillsPlaceholder}
              maxLength={200}
              className="min-h-[52px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 text-[16px] font-medium text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          {/* Estimated Budget */}
          <div className="space-y-2.5">
            <label
              htmlFor="safepath-budget"
              className="flex items-center gap-2 text-[15px] font-bold text-[var(--ink)]"
            >
              <Wallet className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.budgetLabel}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {BUDGET_PRESETS.map((preset) => {
                const selected = (answers.budget ?? '').trim() === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onUpdateAnswers({ budget: selected ? '' : preset })
                    }
                    className={`min-h-[38px] rounded-full border px-3 py-1.5 text-[13px] font-bold transition-all ${
                      selected
                        ? 'border-[var(--ink)] bg-[var(--highlight)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <input
              id="safepath-budget"
              type="text"
              value={answers.budget ?? ''}
              onChange={(e) => onUpdateAnswers({ budget: e.target.value })}
              placeholder={copy.budgetPlaceholder}
              maxLength={100}
              className="min-h-[52px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5 text-[16px] font-medium text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onUpdateAnswers({
                  city: '',
                  targetCountry: answers.targetCountry || 'Pakistan',
                  educationLevel: null,
                  skills: '',
                  budget: '',
                });
                onStepChange(5);
              }}
              className="ss-btn-secondary flex items-center justify-center px-4 text-[16px]"
            >
              {copy.skip}
            </button>

            <button
              type="button"
              onClick={() => onStepChange(5)}
              className="ss-btn-primary flex items-center justify-center gap-2 px-5 text-[16px]"
            >
              <span>{copy.next}</span>
              <ArrowRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* FINAL SUMMARY CARD */}
      {step === 5 && (
        <section className="ss-card mx-auto max-w-2xl p-6 sm:p-8 space-y-6">
          <h1 className="text-center text-[28px] sm:text-[34px] font-extrabold text-[var(--ink)]">
            {copy.summaryTitle}
          </h1>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onStepChange(1)}
              className="flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--paper)] p-4 text-start transition-colors hover:border-[var(--ink)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[#FFF7DB] text-[var(--ink)]">
                {renderGoalIcon(answers.goal, 'h-5 w-5')}
              </span>
              <div className="min-w-0">
                <span className="block text-[13px] text-[var(--muted)]">{copy.goalLabel}</span>
                <span className="block truncate text-[16px] font-bold text-[var(--ink)]">
                  {answers.goal ? copy.goals[answers.goal] : copy.notSpecified}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStepChange(2)}
              className="flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--paper)] p-4 text-start transition-colors hover:border-[var(--ink)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]">
                <Monitor className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[13px] text-[var(--muted)]">{copy.fieldLabel}</span>
                <span className="block truncate text-[16px] font-bold text-[var(--ink)]">
                  {answers.field ? copy.fields[answers.field] : copy.notSpecified}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStepChange(4)}
              className="flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--paper)] p-4 text-start transition-colors hover:border-[var(--ink)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[#E6F5EE] text-[var(--ink)]">
                <Globe className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[13px] text-[var(--muted)]">{copy.locationLabel}</span>
                <span className="block truncate text-[16px] font-bold text-[var(--ink)]">
                  {[
                    (answers.targetCountry ?? '').trim() || 'Pakistan',
                    answers.city.trim(),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStepChange(3)}
              className="flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--paper)] p-4 text-start transition-colors hover:border-[var(--ink)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[#FFF7DB] text-[var(--ink)]">
                <Calendar className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[13px] text-[var(--muted)]">{copy.deadlineLabel}</span>
                <span className="block truncate font-mono text-[15px] font-bold tabular-nums text-[var(--ink)]">
                  {formatShortDate(answers.deadlineDate)}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStepChange(4)}
              className="flex items-center gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--paper)] p-4 text-start transition-colors hover:border-[var(--ink)] sm:col-span-2"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[#E8F1FF] text-[var(--ink)]">
                <Sparkles className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[13px] text-[var(--muted)]">{copy.profileLabel}</span>
                <span className="block truncate text-[15px] font-bold text-[var(--ink)]">
                  {[
                    answers.educationLevel ? copy.education[answers.educationLevel] : '',
                    (answers.skills ?? '').trim(),
                    (answers.budget ?? '').trim(),
                  ]
                    .filter(Boolean)
                    .join(' · ') || copy.notSpecified}
                </span>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={onSubmitPath}
            className="ss-btn-primary flex min-h-[60px] w-full items-center justify-center gap-3 px-6 text-[18px]"
          >
            <span>{copy.findMyPath}</span>
            <ArrowRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </section>
      )}

      <FooterDisclaimer
        label={copy.disclaimerLine}
        fullNote={copy.disclaimerLine}
      />
    </div>
  );
}
