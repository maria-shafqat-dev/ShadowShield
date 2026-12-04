import { useState } from 'react';
import { Award, BookOpen, Briefcase, CheckCircle2, ChevronRight, DollarSign, ExternalLink, Filter, GraduationCap, Loader2, Search, Sparkles } from 'lucide-react';
import { SCHOLARSHIPS_DATABASE, type ScholarshipItem } from '../data/scholarships';
import { postApiJson } from '../services/apiClient';

interface SkillRoadmapResponse {
  summary: {
    totalDuration: string;
    freeTotalCost: string;
    paidTotalCost: string;
    certificateType: string;
    bestFor: string;
  };
  trackAFree: Array<{
    stepNumber: number;
    title: string;
    timeline: string;
    actionSummary: string;
    perks: string[];
    officialUrl: string;
  }>;
  trackBPaid: Array<{
    stepNumber: number;
    title: string;
    timeline: string;
    actionSummary: string;
    estimatedCost: string;
    accreditationValue: string;
    perks: string[];
    officialUrl: string;
  }>;
}

export function StudentHubScreen({ selectedCountry, onGoToOpportunities }: { selectedCountry: string; onGoToOpportunities: () => void }) {
  const [subTab, setSubTab] = useState<'skills' | 'scholarships'>('skills');

  // Skill Builder state
  const [targetSkill, setTargetSkill] = useState<string>('Full-Stack Web Dev');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [hoursPerWeek, setHoursPerWeek] = useState<string>('12 hours/week');
  const [goal, setGoal] = useState<'Job-Ready' | 'Freelancing' | 'Internship' | 'Research'>('Job-Ready');
  const [skillLoading, setSkillLoading] = useState<boolean>(false);
  const [skillError, setSkillError] = useState<string | null>(null);
  const [skillResult, setSkillResult] = useState<SkillRoadmapResponse | null>(null);

  // Scholarships filter state
  const [studyLevelFilter, setStudyLevelFilter] = useState<string>('All');
  const [fieldFilter, setFieldFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleGenerateSkillRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkillLoading(true);
    setSkillError(null);
    try {
      const res = await postApiJson<{ roadmap: SkillRoadmapResponse }>(
        '/api/student/skill-roadmap',
        { targetSkill, level, hoursPerWeek, goal },
        'Could not generate skill roadmap.'
      );
      setSkillResult(res.roadmap);
    } catch (err) {
      setSkillError(err instanceof Error ? err.message : 'Skill roadmap generation failed.');
    } finally {
      setSkillLoading(false);
    }
  };

  const filteredScholarships = SCHOLARSHIPS_DATABASE.filter((item) => {
    const matchesCountry =
      item.eligibleCountries.includes(selectedCountry) ||
      item.eligibleCountries.includes('Global') ||
      item.hostCountry.toLowerCase() === selectedCountry.toLowerCase();
    const matchesLevel = studyLevelFilter === 'All' || item.studyLevel === studyLevelFilter;
    const matchesField = fieldFilter === 'All' || item.field.toLowerCase().includes(fieldFilter.toLowerCase());
    const matchesSearch =
      !searchQuery ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCountry && matchesLevel && matchesField && matchesSearch;
  });

  return (
    <div className="space-y-6 ss-fade-up">
      {/* Header Banner */}
      <div className="rounded-[28px] border border-white/80 bg-gradient-to-br from-white via-[#FAF7F2] to-[#FFF9DB] p-6 sm:p-8 shadow-sm backdrop-blur-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EBF3FF] px-3.5 py-1 text-[13px] font-bold text-[#1E40AF]">
              <GraduationCap className="h-4 w-4" strokeWidth={2} />
              <span>Student & Scholarship Hub · {selectedCountry}</span>
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-extrabold text-[var(--ink)]">
              Dual-Track Skills & Fully-Funded Grants
            </h1>
            <p className="text-[15px] font-medium text-[var(--muted)] max-w-2xl">
              Build verified competencies with 100% free or paid fast-track roadmaps, and explore domestic and international scholarships synchronized with your location.
            </p>
          </div>

          <div className="flex rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-1">
            <button
              type="button"
              onClick={() => setSubTab('skills')}
              className={`min-h-[44px] rounded-[12px] px-5 text-[14px] font-bold transition-all ${
                subTab === 'skills' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Dual-Track Skill Roadmap
            </button>
            <button
              type="button"
              onClick={() => setSubTab('scholarships')}
              className={`min-h-[44px] rounded-[12px] px-5 text-[14px] font-bold transition-all ${
                subTab === 'scholarships' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Scholarships Explorer
            </button>
          </div>
        </div>
      </div>

      {subTab === 'skills' ? (
        <div className="space-y-6">
          {/* Skill Builder Form */}
          <div className="rounded-[24px] border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-md space-y-5">
            <h2 className="text-[20px] font-extrabold text-[var(--ink)] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#2F9E6E]" strokeWidth={2} />
              <span>Skill Curriculum Planner</span>
            </h2>

            <form onSubmit={handleGenerateSkillRoadmap} className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-[13px] font-bold text-[var(--ink)]">Target Skill / Domain</label>
                <input
                  type="text"
                  required
                  value={targetSkill}
                  onChange={(e) => setTargetSkill(e.target.value)}
                  placeholder="e.g. AI Automation, Flutter, Web Dev"
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 px-3.5 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-bold text-[var(--ink)]">Current Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as any)}
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 px-3.5 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-bold text-[var(--ink)]">Weekly Commitment</label>
                <input
                  type="text"
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(e.target.value)}
                  placeholder="e.g. 10 hours/week"
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 px-3.5 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 flex items-end">
                <button
                  type="submit"
                  disabled={skillLoading}
                  className="ss-btn-primary w-full py-3.5 text-[15px] font-bold inline-flex items-center justify-center gap-2"
                >
                  {skillLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2} />
                      <span>Generating Tracks...</span>
                    </>
                  ) : (
                    <span>Generate Roadmaps</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {skillError && (
            <div className="rounded-2xl border border-[var(--moderate)]/50 bg-[#FFF7DB] p-4 text-[#664400] text-center font-medium">
              {skillError}
            </div>
          )}

          {/* Skill Results Dual Track */}
          {skillResult && (
            <div className="space-y-6">
              {/* Summary Comparison Card */}
              <div className="rounded-[24px] border border-white/90 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
                  <div>
                    <span className="text-[13px] font-bold text-[var(--muted)] uppercase tracking-wider">Curriculum Analysis</span>
                    <h3 className="text-[22px] font-extrabold text-[var(--ink)]">{targetSkill} Roadmap</h3>
                  </div>
                  <div className="flex gap-2">
                    <span className="rounded-full bg-[#E6F5EE] px-3.5 py-1 text-[13px] font-bold text-[#145338]">
                      Free Track: {skillResult.summary.freeTotalCost}
                    </span>
                    <span className="rounded-full bg-[#EBF3FF] px-3.5 py-1 text-[13px] font-bold text-[#1E40AF]">
                      Paid Track: {skillResult.summary.paidTotalCost}
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4 text-center">
                  <div className="rounded-[16px] bg-[var(--surface)] p-4 border border-[var(--line)]">
                    <span className="text-[12px] font-bold text-[var(--muted)] uppercase">Total Duration</span>
                    <p className="text-[18px] font-extrabold text-[var(--ink)] mt-1">{skillResult.summary.totalDuration}</p>
                  </div>
                  <div className="rounded-[16px] bg-[var(--surface)] p-4 border border-[var(--line)]">
                    <span className="text-[12px] font-bold text-[var(--muted)] uppercase">Certificate Type</span>
                    <p className="text-[15px] font-extrabold text-[var(--ink)] mt-1">{skillResult.summary.certificateType}</p>
                  </div>
                  <div className="rounded-[16px] bg-[var(--surface)] p-4 border border-[var(--line)] sm:col-span-2">
                    <span className="text-[12px] font-bold text-[var(--muted)] uppercase">Best For</span>
                    <p className="text-[15px] font-extrabold text-[var(--ink)] mt-1">{skillResult.summary.bestFor}</p>
                  </div>
                </div>
              </div>

              {/* Side by Side Tracks */}
              <div className="grid gap-6 sm:grid-cols-2">
                {/* Track A: 100% Free */}
                <div className="rounded-[24px] border border-[#2F9E6E]/40 bg-gradient-to-br from-[#E6F5EE]/40 to-white p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-[#2F9E6E]/20 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F9E6E] text-white font-bold">
                        A
                      </div>
                      <div>
                        <h4 className="text-[18px] font-extrabold text-[var(--ink)]">Track A: 100% Free Resources</h4>
                        <span className="text-[13px] font-medium text-[#145338]">Zero Cost · High Authority Platforms</span>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#2F9E6E] px-3 py-1 text-[12px] font-bold text-white">
                      $0 Total
                    </span>
                  </div>

                  <div className="space-y-4">
                    {Array.isArray(skillResult.trackAFree) && skillResult.trackAFree.map((step) => (
                      <div key={step.stepNumber} className="rounded-[18px] border border-white/90 bg-white p-5 shadow-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-[#E6F5EE] px-3 py-0.5 text-[12px] font-bold text-[#145338]">
                            Step {step.stepNumber}
                          </span>
                          <span className="text-[13px] font-bold text-[var(--muted)]">{step.timeline}</span>
                        </div>
                        <h5 className="text-[17px] font-bold text-[var(--ink)]">{step.title}</h5>
                        <p className="text-[14px] text-[var(--muted)] leading-relaxed">{step.actionSummary}</p>
                        
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {Array.isArray(step.perks) && step.perks.map((perk, i) => (
                            <span key={i} className="inline-flex items-center gap-1 rounded-md bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] border border-[var(--line)]">
                              <CheckCircle2 className="h-3 w-3 text-[#2F9E6E]" strokeWidth={2.5} />
                              <span>{perk}</span>
                            </span>
                          ))}
                        </div>

                        {step.officialUrl && (
                          <a
                            href={step.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#145338] hover:underline pt-2"
                          >
                            <span>Start Free</span>
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Track B: Paid & Fast-Track */}
                <div className="rounded-[24px] border border-blue-300 bg-gradient-to-br from-[#EBF3FF]/40 to-white p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-blue-200 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E40AF] text-white font-bold">
                        B
                      </div>
                      <div>
                        <h4 className="text-[18px] font-extrabold text-[var(--ink)]">Track B: Paid & Accredited Track</h4>
                        <span className="text-[13px] font-medium text-[#1E40AF]">Structured Bootcamps & Verified Labs</span>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#1E40AF] px-3 py-1 text-[12px] font-bold text-white">
                      Fast-Track
                    </span>
                  </div>

                  <div className="space-y-4">
                    {Array.isArray(skillResult.trackBPaid) && skillResult.trackBPaid.map((step) => (
                      <div key={step.stepNumber} className="rounded-[18px] border border-white/90 bg-white p-5 shadow-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-[#EBF3FF] px-3 py-0.5 text-[12px] font-bold text-[#1E40AF]">
                            Step {step.stepNumber}
                          </span>
                          <span className="text-[13px] font-bold text-[#1E40AF]">{step.estimatedCost || 'Paid'}</span>
                        </div>
                        <h5 className="text-[17px] font-bold text-[var(--ink)]">{step.title}</h5>
                        <p className="text-[14px] text-[var(--muted)] leading-relaxed">{step.actionSummary}</p>
                        
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {Array.isArray(step.perks) && step.perks.map((perk, i) => (
                            <span key={i} className="inline-flex items-center gap-1 rounded-md bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] border border-[var(--line)]">
                              <CheckCircle2 className="h-3 w-3 text-[#1E40AF]" strokeWidth={2.5} />
                              <span>{perk}</span>
                            </span>
                          ))}
                        </div>

                        {step.officialUrl && (
                          <a
                            href={step.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1E40AF] hover:underline pt-2"
                          >
                            <span>Open Official Course Portal</span>
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Scholarships Explorer Filters */}
          <div className="rounded-[24px] border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="relative flex-1 min-w-[260px]">
                <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-[var(--muted)]" strokeWidth={1.75} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search scholarships by name or field..."
                  className="w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 pl-11 pr-4 text-[15px] font-medium text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={studyLevelFilter}
                  onChange={(e) => setStudyLevelFilter(e.target.value)}
                  className="rounded-[14px] border border-[var(--line)] bg-[var(--surface)] py-3 px-3.5 text-[14px] font-bold text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                >
                  <option value="All">All Study Levels</option>
                  <option value="Undergraduate">Undergraduate / BS</option>
                  <option value="Masters">Masters / MS</option>
                  <option value="PhD">PhD / Doctoral</option>
                  <option value="Exchange">Exchange Program</option>
                </select>

                <button
                  type="button"
                  onClick={onGoToOpportunities}
                  className="ss-btn-primary py-3 px-5 text-[14px] font-bold inline-flex items-center gap-2"
                >
                  <span>Build Safe Roadmap</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>

          {/* Scholarships Grid */}
          <div className="grid gap-5 sm:grid-cols-2">
            {filteredScholarships.map((sch) => (
              <div key={sch.id} className="ss-card p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E6F5EE] px-3 py-1 text-[12px] font-bold text-[#145338]">
                      {sch.fundingType}
                    </span>
                    <span className="text-[13px] font-bold text-[var(--muted)]">{sch.hostCountry}</span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[20px] font-extrabold text-[var(--ink)] leading-snug">{sch.name}</h3>
                    <p className="text-[14px] text-[var(--muted)] leading-relaxed">{sch.description}</p>
                  </div>

                  <div className="space-y-2 rounded-[16px] bg-[var(--surface)] p-3.5 border border-[var(--line)] text-[13px] font-medium text-[var(--ink)]">
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Level:</span>
                      <span className="font-bold">{sch.studyLevel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Eligibility:</span>
                      <span className="font-bold text-right">{sch.eligibilitySnapshot}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--muted)]">Timeline:</span>
                      <span className="font-bold text-[#2F9E6E]">{sch.timeline}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[12px] font-bold text-[var(--muted)] uppercase tracking-wider">Required Documents:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {sch.requiredDocuments.map((doc, idx) => (
                        <span key={idx} className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] border border-[var(--line)]">
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-[#664400] bg-[#FFF7DB] px-2.5 py-1 rounded-md border border-[var(--moderate)]/40">
                    Never pay agent fees
                  </span>
                  <a
                    href={sch.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ss-btn-primary py-2.5 px-4 text-[13px] font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Apply on Official Site</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {filteredScholarships.length === 0 && (
            <div className="rounded-[24px] border border-[var(--line)] bg-white p-12 text-center space-y-3">
              <BookOpen className="mx-auto h-12 w-12 text-[var(--muted)]" strokeWidth={1.5} />
              <h3 className="text-[18px] font-extrabold text-[var(--ink)]">No scholarships found for this filter</h3>
              <p className="text-[14px] text-[var(--muted)]">Try adjusting your search or selecting another country in the top navbar.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
