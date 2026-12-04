import { useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, FileSearch, Route, ShieldCheck } from 'lucide-react';

interface WorkflowStage {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof FileSearch;
  badge: string;
}

const STAGES: WorkflowStage[] = [
  {
    id: 1,
    title: 'Upload / Select Goal',
    subtitle: 'Step 1 of 4',
    description: 'Paste suspicious message text, upload offer letters or IDs, or select your target global study/job goal.',
    icon: FileSearch,
    badge: 'Multi-Format Intake',
  },
  {
    id: 2,
    title: 'AI Scam & Authenticity Shield',
    subtitle: 'Step 2 of 4',
    description: 'Advanced forensic AI inspects sender channels, link domains, payment wallet claims, and official authority registries.',
    icon: ShieldCheck,
    badge: 'Deep Risk Signals',
  },
  {
    id: 3,
    title: 'Personalized Visual Roadmap',
    subtitle: 'Step 3 of 4',
    description: 'Generates a 6-step verified milestone pathway with required document checklists and scam alerts tailored to your target country.',
    icon: Route,
    badge: 'Actionable Milestones',
  },
  {
    id: 4,
    title: 'Verified Success',
    subtitle: 'Step 4 of 4',
    description: 'Proceed with complete confidence toward genuine scholarships, secure visas, verified job offers, or certified skill mastery.',
    icon: CheckCircle2,
    badge: 'Secure Outcomes',
  },
];

export function Workflow3DShowcase({ onGetStarted, onExplore }: { onGetStarted: () => void; onExplore: () => void }) {
  const [activeStage, setActiveStage] = useState<number>(1);

  const active = STAGES.find((s) => s.id === activeStage) || STAGES[0];
  const IconComponent = active.icon;

  return (
    <div className="space-y-8 py-4">
      {/* Hero Header */}
      <div className="mx-auto max-w-3xl text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--ink)]/15 bg-white/80 px-4 py-1.5 text-[13px] font-bold text-[var(--ink)] shadow-xs backdrop-blur-md">
          <Cpu className="h-4 w-4 text-[var(--ink)]" strokeWidth={2} />
          <span>Next-Generation Opportunity & Scam Shield</span>
        </div>
        <h1 className="text-[36px] sm:text-[52px] font-extrabold tracking-tight text-[var(--ink)] leading-[1.1]">
          Detect the threat. Understand the risk.{' '}
          <span className="bg-gradient-to-r from-[#2F9E6E] to-[#145338] bg-clip-text text-transparent">
            Coordinate the response.
          </span>
        </h1>
        <p className="text-[17px] sm:text-[18px] text-[var(--muted)] leading-relaxed max-w-2xl mx-auto">
          Protect yourself from fraudulent offers and build verified, bulletproof career, study, and scholarship pathways worldwide.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
          <button
            type="button"
            onClick={onGetStarted}
            className="ss-btn-primary inline-flex items-center gap-2.5 px-7 py-3.5 text-[16px] font-bold shadow-md hover:scale-[1.02] transition-transform"
          >
            <span>Get Started Free</span>
            <ArrowRight className="h-5 w-5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onExplore}
            className="ss-btn-secondary inline-flex items-center gap-2 px-7 py-3.5 text-[16px] font-bold bg-white/90 shadow-sm hover:bg-white"
          >
            <span>Explore Scholarships & Skills</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D / Glassmorphic Workflow Stage Pipeline */}
      <div className="rounded-[28px] border border-white/80 bg-white/75 p-6 sm:p-8 shadow-sm backdrop-blur-md space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-[22px] font-extrabold text-[var(--ink)]">
            Interactive Workflow Architecture
          </h2>
          <p className="text-[14px] text-[var(--muted)]">
            Click or hover on any stage below to inspect how ShadowShield safeguards your journey.
          </p>
        </div>

        {/* Stage Nodes */}
        <div className="grid gap-3 sm:grid-cols-4">
          {STAGES.map((stage) => {
            const isSelected = stage.id === activeStage;
            const StageIcon = stage.icon;
            return (
              <button
                key={stage.id}
                type="button"
                onMouseEnter={() => setActiveStage(stage.id)}
                onClick={() => setActiveStage(stage.id)}
                className={`flex flex-col items-start gap-3 rounded-[20px] border p-4 text-left transition-all duration-300 ${
                  isSelected
                    ? 'border-[var(--ink)] bg-[#FFF9DB] shadow-md scale-[1.02]'
                    : 'border-[var(--line)] bg-white/90 hover:border-[var(--ink)]/40 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                      isSelected ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]' : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
                    }`}
                  >
                    <StageIcon className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[11px] font-bold text-[var(--muted)]">
                    0{stage.id}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[12px] font-bold text-[var(--muted)] uppercase tracking-wider">
                    {stage.subtitle}
                  </span>
                  <h3 className="text-[16px] font-extrabold text-[var(--ink)] leading-snug">
                    {stage.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Detail Card */}
        <div className="rounded-[22px] border border-white bg-gradient-to-br from-[#FAF7F2] to-white p-6 sm:p-7 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink)] text-[var(--paper)] shadow-sm">
                <IconComponent className="h-6 w-6" strokeWidth={2} />
              </div>
              <div>
                <span className="text-[13px] font-bold text-[#2F9E6E] uppercase tracking-wider">
                  {active.badge}
                </span>
                <h4 className="text-[20px] font-extrabold text-[var(--ink)]">
                  {active.title}
                </h4>
              </div>
            </div>
            <span className="rounded-full border border-[var(--line)] bg-white px-4 py-1 text-[13px] font-bold text-[var(--muted)]">
              Stage {active.id} of 4
            </span>
          </div>

          <p className="text-[16px] font-medium text-[var(--muted)] leading-relaxed max-w-3xl">
            {active.description}
          </p>
        </div>
      </div>

      {/* Core Pillars Section */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="ss-card p-6 space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF7DB] text-[#664400] border border-[var(--moderate)]/40">
            <ShieldCheck className="h-6 w-6" strokeWidth={2} />
          </div>
          <h3 className="text-[18px] font-extrabold text-[var(--ink)]">
            Fake Document Detector
          </h3>
          <p className="text-[14px] text-[var(--muted)] leading-relaxed">
            Forensic analysis of screenshots, offer letters, visas, and transcripts with instant trust scoring.
          </p>
        </div>

        <div className="ss-card p-6 space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F5EE] text-[#145338] border border-[var(--low)]">
            <Route className="h-6 w-6" strokeWidth={2} />
          </div>
          <h3 className="text-[18px] font-extrabold text-[var(--ink)]">
            Safe Opportunity Roadmap
          </h3>
          <p className="text-[14px] text-[var(--muted)] leading-relaxed">
            Country-synced verified pathways guiding you from attestation to official applications and visa filing.
          </p>
        </div>

        <div className="ss-card p-6 space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF3FF] text-[#1E40AF] border border-blue-200">
            <Cpu className="h-6 w-6" strokeWidth={2} />
          </div>
          <h3 className="text-[18px] font-extrabold text-[var(--ink)]">
            Student Skill & Scholarship Hub
          </h3>
          <p className="text-[14px] text-[var(--muted)] leading-relaxed">
            Dual-track free vs paid skill roadmaps and fully-funded domestic & international scholarship finder.
          </p>
        </div>
      </div>
    </div>
  );
}
