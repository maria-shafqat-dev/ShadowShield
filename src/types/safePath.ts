export type CuratedGoalCategory =
  | 'job'
  | 'internship'
  | 'admission'
  | 'scholarship'
  | 'visa'
  | 'online_earning'
  | 'govt_service';

export type SafePathLanguage = 'en' | 'ur' | 'roman';
export type SafePathGoalId = CuratedGoalCategory;
export type SafePathFieldId =
  | 'it'
  | 'medical'
  | 'engineering'
  | 'business'
  | 'teaching'
  | 'skilled_work'
  | 'other';
export type QuickDeadlinePreset = 'this_month' | 'three_months' | 'six_months' | 'this_year';
export type EducationLevelId = 'matric' | 'intermediate' | 'bachelors' | 'masters';

export interface SafePathAnswers {
  goal: SafePathGoalId | null;
  field: SafePathFieldId | null;
  deadlineDate: string;
  deadlinePreset: QuickDeadlinePreset | null;
  city: string;
  targetCountry?: string;
  skills?: string;
  budget?: string;
  educationLevel: EducationLevelId | null;
}

export type SafePathStage = 'wizard' | 'loading' | 'roadmap' | 'error';
export type SafePathLoadingPhase = 'scout' | 'authenticity' | 'planner';

export type DomainClass =
  | '.gov.pk'
  | '.edu.pk'
  | '.org.pk'
  | '.com.pk'
  | '.gov'
  | '.edu'
  | '.org'
  | 'other';
export type TrustTier = 'official_match' | 'likely_genuine' | 'unconfirmed';

export interface GroundedPlatform {
  name: string;
  category: string;
  whyItMatches: string;
  officialDomain: string;
  sourceUrl: string;
  groundingTitle?: string;
  deadlineInfo?: string;
  fromCuratedFallback?: boolean;
}

export interface VettedPlatform extends GroundedPlatform {
  usesHttps: boolean;
  domainClass: DomainClass;
  matchesCurated: boolean;
  isLookalike: boolean;
  isGrounded: boolean;
  trustTier: TrustTier;
  concern?: string;
}

export type RoadmapIconKey =
  | 'file-text'
  | 'search'
  | 'user-check'
  | 'upload'
  | 'send'
  | 'calendar'
  | 'shield-alert'
  | 'award'
  | 'briefcase'
  | 'graduation-cap';

export type RoadmapIconType =
  | 'search'
  | 'document'
  | 'verify'
  | 'apply'
  | 'visa'
  | 'flight';

export interface RawRoadmapStep {
  id: string;
  icon: RoadmapIconKey;
  title: string;
  whatYouNeed: string[];
  platformIndex?: number;
  daysBeforeDeadline: number;
  warningSign: string;
  stepNumber: number;
  phaseTitle: string;
  estimatedTimeline: string;
  actionSummary: string;
  requiredDocuments: string[];
  scamWarning: string;
  officialPortalName: string;
  officialUrl: string;
  officialDomain?: string;
  isOfficialSource?: boolean;
  iconType: RoadmapIconType;
}

export interface RoadmapStep extends RawRoadmapStep {
  computedDateIso: string;
  displayDateShort: string;
}

export interface SafePathResult {
  platforms: VettedPlatform[];
  usedCuratedFallback: boolean;
  steps: RoadmapStep[];
}

export type VerifyInputKind = 'text' | 'link' | 'screenshot';
export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface LinkCheckItem {
  url: string;
  host: string;
  status: CheckStatus;
  reason: string;
}

export interface LinkInspectorResult {
  status: CheckStatus;
  reason: string;
  items: LinkCheckItem[];
}

export interface SenderCheckResult {
  status: CheckStatus;
  reason: string;
  emailsFound: string[];
}

export type ClaimCrossCheckStatus = 'matches' | 'differs' | 'cannot_confirm';

export interface ClaimCheckItem {
  id: string;
  claim: string;
  result: ClaimCrossCheckStatus;
  sourceUrl?: string;
}

export type StepSkepticVerdict = 'stands' | 'weakened' | 'dismissed';

export interface StepSkepticChallenge {
  targetId: string;
  targetType: 'claim' | 'link' | 'sender' | 'finding';
  label: string;
  verdict: StepSkepticVerdict;
  innocentExplanation: string;
}

export type TrafficLightColor = 'red' | 'amber' | 'green';

export interface TrafficLightResult {
  light: TrafficLightColor;
  verdictWord: string;
  reasonSummary: string;
  nothingToCompare: boolean;
  contributingChecks: string[];
  safetyNote: string;
}

export interface StepVerificationRecord {
  id: string;
  stepId: string;
  stepTitle: string;
  stepIcon: RoadmapIconKey;
  platformName: string;
  platformDomain: string;
  platformUrl: string;
  checkedAtIso: string;
  inputKind: VerifyInputKind;
  caseText: string;
  extractedText: string | null;
  linkResult: LinkInspectorResult;
  senderResult: SenderCheckResult;
  findings: import('./case').VerifiedFinding[];
  claims: ClaimCheckItem[];
  claimsSummaryReason: string;
  skepticChallenges: StepSkepticChallenge[];
  trafficLight: TrafficLightResult;
  summarySixWords: string;
  usedClaimFallback?: boolean;
}
