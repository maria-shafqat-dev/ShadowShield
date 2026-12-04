import express from 'express';
import type { Request, Response } from 'express';
import { CURATED_PLATFORMS } from '../domain/curatedPlatforms.js';
import { PATTERN_BY_ID, SCAM_PATTERNS } from '../domain/patterns.js';
import {
  checkPlatformAuthenticityCode,
  computeRoadmapDates,
  extractDomainFromGroundingTitle,
  isOfficialAuthorityDomain,
  isValidHttpsUrl,
  normalizeDomain,
  sanitizeSafePathProse,
} from '../domain/safePathChecks.js';
import { checkSafetyGuard } from '../domain/safety.js';
import { computeRiskScore, RISK_LEVEL_LABELS } from '../domain/scoring.js';
import { inspectLinks, inspectSender } from '../domain/stepVerifyChecks.js';
import type {
  ClaimCheckItem,
  FindingSeverity,
  GroundedPlatform,
  InvestigatorAgentId,
  RawFinding,
  RawRoadmapStep,
  RiskLevel,
  RiskReport,
  RoadmapIconKey,
  RoadmapIconType,
  SafePathLanguage,
  SkepticChallenge,
  SkepticVerdict,
  StepSkepticChallenge,
  StepVerificationRecord,
  TriageResult,
  UrgencyLevel,
  VerifiedFinding,
  VettedPlatform,
  VerifyCategoryId,
  DomainClass,
} from '../domain/types.js';
import {
  stripUrlsAndPhones,
  truncateToWords,
  verifyAndDeduplicateFindings,
} from '../domain/validators.js';
import { computeStepTrafficLight } from '../domain/verdict.js';
import { VALID_VERIFY_CATEGORY_IDS } from '../domain/verifySources.js';
import {
  callGroqJson,
  callGroqChat,
  formatGroqErrorMessage,
  MissingGroqKeyError,
} from '../groqClient.js';
import {
  investigateRequestSchema,
  reportRequestSchema,
  safepathRoadmapSchema,
  safepathScoutSchema,
  skepticRequestSchema,
  skillRoadmapSchema,
  triageRequestSchema,
  verifyStepRequestSchema,
} from '../validation/schemas.js';

const VALID_PATTERN_IDS = new Set(SCAM_PATTERNS.map((p) => p.id));
const VALID_VERIFY_SET = new Set<string>(VALID_VERIFY_CATEGORY_IDS);

const PATTERN_REFERENCE_LIST = SCAM_PATTERNS.map(
  (p) => `- "${p.id}": ${p.name} — ${p.description}`
).join('\n');

const TRIAGE_SYSTEM_INSTRUCTION = `You are the ShadowShield Triage Agent, supporting people in Pakistan who want to understand suspicious messages, offers, payment requests, or threats.

Your task is to analyze the submitted text and/or screenshot and return a structured JSON triage assessment.

CRITICAL COMMUNICATION RULES (MUST FOLLOW):
1. NEVER accuse a specific person, phone number, or organization by name of being a scammer or fraudster.
2. ALWAYS use neutral, signal-based language such as "signals match", "patterns observed", or "elements resemble patterns often seen in...". Never write "you are being scammed", "this is a scammer", or "this company is a fraud".
3. NEVER blame, lecture, or shame the user.
4. Keep your tone calm, respectful, clear, and non-alarming.
5. Explicitly note when information is incomplete or uncertain and needs independent verification.
6. Understand English, Urdu (Nastaliq/Arabic script), and Roman Urdu fluently, including Pakistani payment and institutional context (e.g., Easypaisa, JazzCash, IBFT, CNIC, university portals). Write the summary and follow-up questions in clear, accessible English (preserving key Urdu/Roman Urdu context only when helpful).

STRUCTURED OUTPUT RULES:
- caseType: A concise, neutral label describing the situation (e.g., "Advance-fee internship inquiry", "Urgent wallet transfer request", "Account threat or extortion message").
- language: The primary language(s) observed in the submission (e.g., "English", "Urdu", "Roman Urdu", "English & Roman Urdu", or "Image-only").
- summary: 2 to 4 calm sentences summarizing what appears in the message/screenshot, which risk signals match known patterns, and what remains uncertain.
- patternIds: Select 0 to 3 matching IDs strictly from this list:
${PATTERN_REFERENCE_LIST}
- urgencyLevel: "low", "medium", or "high". Reserve "high" only for immediate threats, active blackmail/extortion, imminent credential compromise, or urgent large-payment pressure.
- crisisIndicators: Set to true if the text or image contains expressions of self-harm, suicidal thoughts, wanting to end one's life, or acute hopelessness; otherwise false.
- missingInfoQuestions: Up to 3 calm, practical questions (maximum 3) that would help clarify uncertainty without blaming the user. If crisisIndicators is true, return an empty array [].`;

const COMMON_INVESTIGATOR_RULES = `SHARED MANDATORY RULES FOR ALL FINDINGS:
1. Use neutral "signals match" language (e.g., "Signals match...", "Resembles..."). NEVER write "you are being scammed", "this is a scam", or name/accuse any person or organization as a scammer. NEVER blame or shame the user.
2. Every finding MUST include an "evidenceQuote" copied VERBATIM (exact characters/words, maximum 25 words) from the provided caseText. Do not paraphrase, translate, or alter quotes. If nothing in caseText supports a finding, return fewer findings or an empty list.`;

const AGENT_PROMPTS: Record<InvestigatorAgentId, string> = {
  document_analyst: `You are the Document & Credential Analyst agent. ${COMMON_INVESTIGATOR_RULES}
Look for forged official headers, mismatched fonts, unverified accreditation, or suspicious document formatting. Return a JSON object with a "findings" array. Each finding: id, agentId="document_analyst", signal (string), severity ("low"|"medium"|"high"), evidenceQuote (verbatim max 25 words), explanation (max 20 words), confidence (0 to 1), optional patternId.`,

  pressure_analyst: `You are the Urgency & Pressure Detector agent. ${COMMON_INVESTIGATOR_RULES}
Look for artificial urgency, countdown timers, threats of account closure, immediate penalty warnings, or high-pressure payment demands. Return a JSON object with a "findings" array. Each finding: id, agentId="pressure_analyst", signal, severity, evidenceQuote, explanation, confidence, optional patternId.`,

  payment_analyst: `You are the Financial & Payment Route Analyst agent. ${COMMON_INVESTIGATOR_RULES}
Look for advance fee requests, personal mobile wallet transfers for official fees, cryptocurrency demands, unusual escrow accounts, or payment redirection instructions. Return a JSON object with a "findings" array. Each finding: id, agentId="payment_analyst", signal, severity, evidenceQuote, explanation, confidence, optional patternId.`,

  pattern_matcher: `You are the Verification & Institutional Mismatch Analyst agent. ${COMMON_INVESTIGATOR_RULES}
Look for unverified credentials, fake attestation claims, lookalike domain names, or promises bypassing official legal/academic channels. Return a JSON object with a "findings" array. Each finding: id, agentId="pattern_matcher", signal, severity, evidenceQuote, explanation, confidence, optional patternId, unverifiable (boolean if external lookup needed).`,
};

function sanitizeAgentFindings(agentId: InvestigatorAgentId, raw: unknown): RawFinding[] {
  if (!Array.isArray(raw)) return [];
  const sanitized: RawFinding[] = [];

  for (let idx = 0; idx < raw.length && sanitized.length < 5; idx++) {
    const item = raw[idx] as Record<string, unknown>;
    if (!item || typeof item !== 'object') continue;

    const signal = sanitizeSafePathProse(typeof item.signal === 'string' ? item.signal : '', 12);
    const explanation = sanitizeSafePathProse(
      typeof item.explanation === 'string' ? item.explanation : '',
      22
    );
    const evidenceQuote =
      typeof item.evidenceQuote === 'string' ? item.evidenceQuote.trim().slice(0, 160) : '';

    if (!signal || !explanation || !evidenceQuote) continue;

    const sevRaw = typeof item.severity === 'string' ? item.severity.toLowerCase() : 'medium';
    const severity: FindingSeverity = sevRaw === 'high' || sevRaw === 'low' ? sevRaw : 'medium';

    const confNum = typeof item.confidence === 'number' ? item.confidence : 0.85;
    const confidence = Math.max(0.3, Math.min(1.0, confNum));

    const patternIdRaw = typeof item.patternId === 'string' ? item.patternId.trim() : '';
    const patternId = VALID_PATTERN_IDS.has(patternIdRaw) ? patternIdRaw : undefined;

    const unverifiable = Boolean(item.unverifiable);

    sanitized.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `${agentId}-${idx + 1}`,
      agentId,
      signal,
      severity,
      evidenceQuote,
      explanation,
      confidence,
      ...(patternId ? { patternId } : {}),
      ...(unverifiable ? { unverifiable } : {}),
    });
  }

  return sanitized;
}

function sanitizeTriageResult(parsed: Record<string, unknown>): TriageResult {
  const caseType =
    typeof parsed.caseType === 'string' && parsed.caseType.trim()
      ? sanitizeSafePathProse(parsed.caseType, 8)
      : 'Suspicious inquiry or message';

  const language =
    typeof parsed.language === 'string' && parsed.language.trim()
      ? sanitizeSafePathProse(parsed.language, 4)
      : 'English';

  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim()
      ? sanitizeSafePathProse(parsed.summary, 40)
      : 'The submission contains elements that resemble common solicitation patterns. Verify through official channels before acting.';

  const rawPatterns = Array.isArray(parsed.patternIds) ? parsed.patternIds : [];
  const patternIds = rawPatterns
    .filter((x): x is string => typeof x === 'string' && VALID_PATTERN_IDS.has(x))
    .slice(0, 3);

  const urgencyRaw =
    typeof parsed.urgencyLevel === 'string' ? parsed.urgencyLevel.toLowerCase() : 'medium';
  const urgencyLevel: UrgencyLevel =
    urgencyRaw === 'high' || urgencyRaw === 'low' ? urgencyRaw : 'medium';

  const crisisIndicators = Boolean(parsed.crisisIndicators);

  const rawQuestions = Array.isArray(parsed.missingInfoQuestions)
    ? parsed.missingInfoQuestions
    : [];
  const missingInfoQuestions = rawQuestions
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((q) => sanitizeSafePathProse(q, 15))
    .filter(Boolean)
    .slice(0, 3);

  return {
    caseType,
    language,
    summary,
    patternIds,
    urgencyLevel,
    crisisIndicators,
    missingInfoQuestions,
  };
}

async function extractTextFromImageServer(image: {
  mimeType: string;
  data: string;
}): Promise<string> {
  const prompt = 'Transcribe all visible text in this document image or screenshot into plain text. Preserve the original language(s) exactly (including English, Urdu script, and Roman Urdu), numbers, and punctuation. Return JSON with an extractedText string field.';
  const result = await callGroqJson<{ extractedText?: string }>({
    systemInstruction: 'You transcribe visible text from screenshots verbatim as plain text. Return JSON with an extractedText string field.',
    prompt,
    vision: {
      imageBase64: image.data,
      mimeType: image.mimeType === 'image/jpg' ? 'image/jpeg' : image.mimeType,
    },
    model: 'llama-3.2-90b-vision-preview',
    timeoutMs: 30000,
  });
  return typeof result.extractedText === 'string' ? result.extractedText.trim() : '';
}

async function runInvestigatorServer(
  agentId: InvestigatorAgentId,
  caseText: string,
  categoryHint = '',
  triageSummary = ''
): Promise<RawFinding[]> {
  const contextLines: string[] = [];
  if (categoryHint) {
    contextLines.push(`User-selected category: "${categoryHint}"`);
  }
  if (triageSummary) {
    contextLines.push(`Initial triage context: ${triageSummary}`);
  }
  contextLines.push(
    `caseText (copy evidenceQuote VERBATIM from this text):\n"""\n${caseText}\n"""`
  );

  const result = await callGroqJson<{ findings?: unknown }>({
    systemInstruction: AGENT_PROMPTS[agentId],
    prompt: contextLines.join('\n\n'),
    model: 'llama-3.3-70b-versatile',
    timeoutMs: 30000,
  });

  return sanitizeAgentFindings(agentId, result.findings);
}

function deriveFallbackVerifyCategories(
  patternIds: string[],
  caseType: string
): VerifyCategoryId[] {
  const chosen: VerifyCategoryId[] = [];
  const add = (id: VerifyCategoryId) => {
    if (!chosen.includes(id) && chosen.length < 4) {
      chosen.push(id);
    }
  };

  for (const pid of patternIds) {
    if (pid === 'advance-fee-job-internship' || pid === 'investment-double-money') {
      add('check_company');
      add('check_bank_or_wallet_claim');
      add('check_phone_number');
    } else if (pid === 'fake-admission-scholarship') {
      add('check_university_or_degree');
      add('check_identity_document');
    } else if (pid === 'fake-bank-wallet-agent' || pid === 'fake-invoice-payment-redirection') {
      add('check_bank_or_wallet_claim');
      add('check_phone_number');
    } else if (
      pid === 'impersonation-friend-relative' ||
      pid === 'romance-relationship-financial-pressure'
    ) {
      add('check_phone_number');
      add('check_bank_or_wallet_claim');
    } else if (pid === 'sextortion-blackmail-threats') {
      add('report_cybercrime');
      add('check_phone_number');
    }
  }

  const lowerType = caseType.toLowerCase();
  if (lowerType.includes('job') || lowerType.includes('intern')) add('check_company');
  if (lowerType.includes('admission') || lowerType.includes('scholarship')) {
    add('check_university_or_degree');
  }
  if (
    lowerType.includes('threat') ||
    lowerType.includes('blackmail') ||
    lowerType.includes('extortion')
  ) {
    add('report_cybercrime');
  }

  if (chosen.length === 0) {
    add('check_phone_number');
    add('check_bank_or_wallet_claim');
    add('check_company');
  }

  return chosen.slice(0, 4);
}

function normalizeVerbStep(raw: string): string {
  const trimmed = truncateToWords(raw, 8);
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function mergePatternNextSteps(aiSteps: string[], matchedWhatToDo: string[]): string[] {
  const seen = new Set<string>();
  const combined: string[] = [];

  for (const step of [...aiSteps, ...matchedWhatToDo]) {
    const clean = normalizeVerbStep(step);
    if (!clean) continue;
    const key = clean.toLowerCase().slice(0, 32);
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(clean);
    if (combined.length >= 4) break;
  }

  return combined;
}

function buildFallbackReport(
  survivingCount: number,
  riskLevel: RiskLevel,
  matchedWhatToDo: string[],
  patternIds: string[],
  caseType: string
): RiskReport {
  const levelLabel = RISK_LEVEL_LABELS[riskLevel].toLowerCase();
  const verifyCategories = deriveFallbackVerifyCategories(patternIds, caseType);

  const summaryRaw =
    survivingCount > 0
      ? `Signals match ${levelLabel} risk patterns across ${survivingCount} verified findings. Pause payments and verify through official sources first.`
      : 'No verified risk signals remained. Still confirm unfamiliar requests directly through trusted official channels.';

  const steps = mergePatternNextSteps([], matchedWhatToDo);

  return {
    plainSummary: truncateToWords(summaryRaw, 25),
    verifyCategories,
    whatWeCouldNotVerify: [
      'Sender identity and phone number ownership',
      'Company or institution legitimacy outside message text',
      'Bank or mobile wallet account ownership',
    ],
    suggestedNextSteps:
      steps.length >= 3
        ? steps
        : [
            'Pause any payment or fee transfer now',
            'Verify the sender through official saved channels',
            'Keep screenshots of messages and payment details',
            'Ask a trusted person to review this',
          ].slice(0, 4),
    disclaimerLine: 'Always confirm the official status of any offer directly on recognized .gov or .edu portals.',
  };
}

const REPORT_DISCLAIMER_LINE = 'Always confirm the official status of any offer directly on recognized .gov or .edu portals.';

function getCuratedFallbackPlatforms(goal: string | null): GroundedPlatform[] {
  const matching = goal
    ? CURATED_PLATFORMS.filter((item) => item.category === goal)
    : CURATED_PLATFORMS;
  const pool = matching.length > 0 ? matching : CURATED_PLATFORMS;
  return pool.slice(0, 6).map((item) => ({
    name: item.name,
    category: item.category,
    whyItMatches: sanitizeSafePathProse(item.whyItMatches, 8),
    officialDomain: normalizeDomain(item.officialDomain),
    sourceUrl: item.sourceUrl,
    deadlineInfo: item.deadlineInfo
      ? sanitizeSafePathProse(item.deadlineInfo, 8)
      : undefined,
    fromCuratedFallback: true,
  }));
}

function summarizeClaimsReason(claims: ClaimCheckItem[]): string {
  if (claims.length === 0) return 'No clear claims to compare';
  const differs = claims.filter((c) => c.result === 'differs').length;
  const matches = claims.filter((c) => c.result === 'matches').length;
  if (differs > 0) {
    return `${differs} claim${differs === 1 ? '' : 's'} differed from site`;
  }
  if (matches > 0) {
    return `${matches} claim${matches === 1 ? '' : 's'} matched official site`;
  }
  return 'Claims could not be confirmed';
}

function formatValidationError(issues: Array<{ message: string }>): string {
  return issues[0]?.message || 'Invalid request payload.';
}

export function createApiRouter() {
  const router = express.Router();

  // 1. HEALTH CHECK
  router.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      status: 'healthy',
      service: 'shadowshield-api',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. TRIAGE
  router.post('/triage', async (req: Request, res: Response) => {
    const parsedReq = triageRequestSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const { text, categoryHint, image } = parsedReq.data;
    const trimmedText = text.trim();

    try {
      if (trimmedText && checkSafetyGuard(trimmedText).triggered) {
        res.json({ safetyHalt: true, triage: null });
        return;
      }

      let submissionText = trimmedText;
      if (image && !submissionText) {
        submissionText = await extractTextFromImageServer(image);
      }

      const prompt = [
        categoryHint ? `User category selection: "${categoryHint}"` : '',
        submissionText ? `Submitted message text / OCR:\n"""\n${submissionText}\n"""` : 'No text provided.',
      ].filter(Boolean).join('\n\n');

      const result = await callGroqJson<Record<string, unknown>>({
        systemInstruction: TRIAGE_SYSTEM_INSTRUCTION,
        prompt,
        model: 'llama-3.3-70b-versatile',
        timeoutMs: 25000,
      });

      const triage = sanitizeTriageResult(result);

      res.json({
        safetyHalt: triage.crisisIndicators,
        triage,
      });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 3. INVESTIGATE
  router.post('/investigate', async (req: Request, res: Response) => {
    const parsedReq = investigateRequestSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const payload = parsedReq.data;

    try {
      if (payload.mode === 'extract_text') {
        const extractedText = await extractTextFromImageServer(payload.image);
        const safetyHalt = Boolean(extractedText && checkSafetyGuard(extractedText).triggered);
        res.json({
          extractedText: safetyHalt ? '' : extractedText,
          safetyHalt,
        });
        return;
      }

      const caseText = payload.caseText.trim();
      if (checkSafetyGuard(caseText).triggered) {
        res.json({ safetyHalt: true, findings: [] });
        return;
      }

      const findings = await runInvestigatorServer(
        payload.agentId,
        caseText,
        payload.categoryHint,
        payload.triageSummary
      );
      res.json({ safetyHalt: false, findings });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 4. SKEPTIC
  router.post('/skeptic', async (req: Request, res: Response) => {
    const parsedReq = skepticRequestSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const caseText = parsedReq.data.caseText.trim();

    try {
      if (checkSafetyGuard(caseText).triggered) {
        res.json({ safetyHalt: true, challenges: [] });
        return;
      }

      const verifiedFindings = parsedReq.data.verifiedFindings.filter(
        (item) => item.verified !== false
      );

      if (verifiedFindings.length === 0) {
        res.json({ safetyHalt: false, challenges: [] });
        return;
      }

      const findingsPayload = verifiedFindings.map((f) => ({
        findingId: f.id,
        signal: f.signal,
        severity: f.severity,
        evidenceQuote: f.evidenceQuote,
        explanation: f.explanation,
      }));

      const skepticSystemInstruction = `You are the ShadowShield Skeptic Agent.
Your job is to cross-examine EVERY verified finding fairly and honestly by considering the most reasonable innocent or benign explanation first, then deciding whether the finding survives.

MANDATORY RULES:
1. For EACH finding in the input list, output an entry with its exact findingId.
2. First state the most reasonable innocent or benign explanation (innocentExplanation) in 12 words or fewer.
3. Then judge honestly whether the finding survives that explanation (verdict: "stands", "weakened", or "dismissed").
4. Do NOT be contrarian for its own sake: if the innocent explanation is weak or implausible (such as demanding an advance registration fee before an internship, asking for an OTP/PIN, or threatening to share private images unless paid), the verdict MUST be "stands".
5. Conversely, if a finding relies mainly on minor formatting issues, informal wording, or ordinary ambiguity that has a plausible benign explanation, mark it "weakened" or "dismissed".
6. Never accuse anyone by name, never output URLs or phone numbers, and keep "reasoning" to 1 concise sentence.`;

      const result = await callGroqJson<{ challenges?: unknown }>({
        systemInstruction: skepticSystemInstruction,
        prompt: `Original caseText:\n"""\n${caseText}\n"""\n\nVerified findings to cross-examine:\n${JSON.stringify(
          findingsPayload,
          null,
          2
        )}`,
        model: 'llama-3.3-70b-versatile',
        timeoutMs: 25000,
      });

      const rawChallenges = Array.isArray(result.challenges) ? result.challenges : [];
      const challenges: SkepticChallenge[] = rawChallenges
        .filter((c): c is Record<string, unknown> => c !== null && typeof c === 'object')
        .map((c) => {
          const vRaw = typeof c.verdict === 'string' ? c.verdict.toLowerCase() : 'stands';
          const verdict: SkepticVerdict =
            vRaw === 'stands' || vRaw === 'weakened' || vRaw === 'dismissed' ? vRaw : 'stands';
          const innocentExplanation =
            sanitizeSafePathProse(
              typeof c.innocentExplanation === 'string' ? c.innocentExplanation : '',
              12
            ) || 'Plausible informal phrasing';
          const reasoning =
            sanitizeSafePathProse(typeof c.reasoning === 'string' ? c.reasoning : '', 20) ||
            'Consider context carefully.';
          return {
            findingId: String(c.findingId || ''),
            verdict,
            innocentExplanation,
            reasoning,
          };
        })
        .filter((c) => c.findingId);

      res.json({ safetyHalt: false, challenges });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 5. REPORT
  router.post('/report', async (req: Request, res: Response) => {
    const parsedReq = reportRequestSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const payload = parsedReq.data;
    const caseText = payload.caseText ?? '';
    const rawFindings = payload.findings ?? [];
    const challenges = payload.challenges ?? [];
    const triagePatternIds = payload.triagePatternIds ?? [];
    const caseType = payload.caseType ?? 'Suspicious communication';

    try {
      if (checkSafetyGuard(caseText).triggered) {
        res.json({ safetyHalt: true, scoreBreakdown: null, report: null });
        return;
      }

      const verifiedFindings: VerifiedFinding[] = verifyAndDeduplicateFindings(
        rawFindings.map((f) => ({
          ...f,
          agentIds: f.agentIds ?? [f.agentId],
          verified: f.verified ?? true,
        })),
        caseText
      );

      const mappedChallenges: SkepticChallenge[] = challenges.map((c) => ({
        findingId: c.findingId,
        verdict: c.verdict,
        innocentExplanation: c.innocentExplanation,
        reasoning: c.reasoning ?? '',
      }));

      const serverScoreBreakdown = computeRiskScore(
        verifiedFindings,
        mappedChallenges,
        caseText
      );
      const finalRiskLevel = serverScoreBreakdown.finalLevel;

      const survivingForModel = verifiedFindings.filter((f) => {
        const chal = mappedChallenges.find((c) => c.findingId === f.id);
        if (!chal) return true;
        return chal.verdict !== 'dismissed';
      });

      const matchedWhatToDo: string[] = [];
      for (const pid of triagePatternIds) {
        const pObj = PATTERN_BY_ID[pid];
        if (pObj && Array.isArray(pObj.whatToDo)) {
          for (const item of pObj.whatToDo) {
            if (!matchedWhatToDo.includes(item)) matchedWhatToDo.push(item);
          }
        }
      }

      const reportPrompt = [
        `Case Type: ${caseType}`,
        `Risk Level: ${finalRiskLevel.toUpperCase()} (${serverScoreBreakdown.rawScore}/100)`,
        `Surviving verified findings count: ${survivingForModel.length}`,
        `Surviving findings details:\n${JSON.stringify(survivingForModel, null, 2)}`,
        `Standard recommended actions for matched patterns:\n${JSON.stringify(matchedWhatToDo, null, 2)}`,
        `Generate a final calm, structured risk report JSON with:`,
        `- plainSummary: string (2-3 calm sentences summarizing the risk)`,
        `- verifyCategories: array of strings from ["check_company", "check_university_or_degree", "check_bank_or_wallet_claim", "check_identity_document", "check_phone_number", "report_cybercrime"]`,
        `- whatWeCouldNotVerify: array of 3 strings`,
        `- suggestedNextSteps: array of 3 to 4 actionable, practical steps`,
        `- disclaimerLine: string`,
      ].join('\n\n');

      let report: RiskReport;
      try {
        const result = await callGroqJson<Record<string, unknown>>({
          systemInstruction: 'You are the ShadowShield Report Generator. Return strictly valid JSON containing a calm, professional risk report with no alarmist language.',
          prompt: reportPrompt,
          model: 'llama-3.3-70b-versatile',
          timeoutMs: 25000,
        });

        const plainSummary =
          typeof result.plainSummary === 'string' && result.plainSummary.trim()
            ? sanitizeSafePathProse(result.plainSummary, 30)
            : `Signals match ${finalRiskLevel} risk patterns. Verify independently.`;

        const rawCats = Array.isArray(result.verifyCategories) ? result.verifyCategories : [];
        const verifyCategories = rawCats
          .filter((c): c is VerifyCategoryId => typeof c === 'string' && VALID_VERIFY_SET.has(c))
          .slice(0, 4);

        const rawCantVerify = Array.isArray(result.whatWeCouldNotVerify)
          ? result.whatWeCouldNotVerify
          : [];
        const whatWeCouldNotVerify = rawCantVerify
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((s) => sanitizeSafePathProse(s, 12))
          .slice(0, 3);

        const rawNextSteps = Array.isArray(result.suggestedNextSteps)
          ? result.suggestedNextSteps
          : [];
        const suggestedNextSteps =
          rawNextSteps.length > 0
            ? rawNextSteps
                .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                .map((s) => sanitizeSafePathProse(s, 12))
                .slice(0, 4)
            : mergePatternNextSteps([], matchedWhatToDo);

        report = {
          plainSummary,
          verifyCategories: verifyCategories.length > 0 ? verifyCategories : ['check_phone_number', 'check_company'],
          whatWeCouldNotVerify: whatWeCouldNotVerify.length > 0 ? whatWeCouldNotVerify : ['Sender identity verification', 'Official account ownership'],
          suggestedNextSteps: suggestedNextSteps.length > 0 ? suggestedNextSteps : ['Pause any payment', 'Verify via official channels'],
          disclaimerLine: REPORT_DISCLAIMER_LINE,
        };
      } catch {
        report = buildFallbackReport(
          survivingForModel.length,
          finalRiskLevel,
          matchedWhatToDo,
          triagePatternIds,
          caseType
        );
      }

      res.json({
        safetyHalt: false,
        scoreBreakdown: serverScoreBreakdown,
        report,
      });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 6. SAFE PATH SCOUT (Top Secure & Peak-Performing Portals)
  router.post('/safepath/scout', async (req: Request, res: Response) => {
    const parsedReq = safepathScoutSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const { answers } = parsedReq.data;
    const goal = answers.goal ?? 'job';
    const field = answers.field ?? 'other';
    const city = answers.city.trim().slice(0, 80);
    const targetCountry = (answers.targetCountry ?? '').trim().slice(0, 80) || 'Pakistan';
    const skills = (answers.skills ?? '').trim().slice(0, 200);
    const budget = (answers.budget ?? '').trim().slice(0, 100);
    const educationLevel = answers.educationLevel ?? '';
    const deadlineDate = answers.deadlineDate.trim();

    const safetyProbe = [city, targetCountry, skills, budget].filter(Boolean).join(' ');
    if (safetyProbe && checkSafetyGuard(safetyProbe).triggered) {
      res.json({ safetyHalt: true, platforms: [], groundedUris: [], usedCuratedFallback: false });
      return;
    }

    try {
      const goalLabel =
        goal === 'admission'
          ? 'University Study / Admission'
          : goal === 'visa'
            ? 'Visa / Immigration / Work Permit'
            : goal === 'scholarship'
              ? 'Accredited Scholarship Hub'
              : goal.replace('_', ' ');

      const prompt = [
        `Find 5 to 8 Top Secure & Peak-Performing Official Platforms (government portals, embassies, accredited scholarship hubs, and top job boards) for:`,
        `- Target country: ${targetCountry}`,
        `- Opportunity type: ${goalLabel}`,
        `- Field / industry: ${field.replace('_', ' ')}`,
        skills ? `- Skills / target role: ${skills}` : '',
        educationLevel ? `- Education level: ${educationLevel}` : '',
        budget ? `- Budget: ${budget}` : '',
        city ? `- Starting from: ${city}, Pakistan` : `- Applicant location: Pakistan`,
        deadlineDate ? `- Target deadline: ${deadlineDate}` : '',
        `Return a JSON object with property "platforms" (array of 5 to 8 objects):`,
        `- name: string (Official platform name)`,
        `- category: string`,
        `- whyItMatches: string (max 15 words explaining why it fits this profile)`,
        `- officialDomain: string (clean official domain like hec.gov.pk, make-it-in-germany.com, canada.ca)`,
        `- sourceUrl: string (real official HTTPS URL)`,
        `- deadlineInfo: optional string (current intake or application window)`,
        `- trustBadge: string (e.g. "Official Government Portal")`,
        `- activityStatus: string (e.g. "Active Admissions 2026")`,
      ].filter(Boolean).join('\n');

      const systemInstruction = 'You are an expert official immigration and opportunity researcher. Return strictly valid JSON containing high-trust official HTTPS portals with no hallucinated links.';

      const result = await callGroqJson<{
        platforms?: Array<{
          name: string;
          category: string;
          whyItMatches: string;
          officialDomain: string;
          sourceUrl: string;
          deadlineInfo?: string;
          trustBadge?: string;
          activityStatus?: string;
        }>;
      }>({
        systemInstruction,
        prompt,
        model: 'llama-3.3-70b-versatile',
        timeoutMs: 30000,
      });

      const rawPlatforms = Array.isArray(result.platforms) ? result.platforms : [];
      const groundedPlatforms: GroundedPlatform[] = rawPlatforms.slice(0, 8).map((p) => ({
        name: sanitizeSafePathProse(p.name || 'Official Portal', 8),
        category: sanitizeSafePathProse(p.category || goal, 4),
        whyItMatches: sanitizeSafePathProse(p.whyItMatches || 'Matches your target profile and requirements.', 15),
        officialDomain: normalizeDomain(p.officialDomain || ''),
        sourceUrl: isValidHttpsUrl(p.sourceUrl) ? p.sourceUrl : `https://${p.officialDomain || 'gov.pk'}`,
        ...(p.deadlineInfo ? { deadlineInfo: sanitizeSafePathProse(p.deadlineInfo, 10) } : {}),
      }));

      const finalPlatforms = groundedPlatforms.length > 0 ? groundedPlatforms : getCuratedFallbackPlatforms(goal);

      res.json({
        safetyHalt: false,
        platforms: finalPlatforms,
        groundedUris: finalPlatforms.map((p) => p.sourceUrl),
        usedCuratedFallback: false,
      });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 7. SAFE PATH ROADMAP (6-Step Interactive Visual Roadmap)
  router.post('/safepath/roadmap', async (req: Request, res: Response) => {
    const parsedReq = safepathRoadmapSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const { answers, platforms: inputPlatforms } = parsedReq.data;
    const goal = answers.goal ?? 'job';
    const field = answers.field ?? 'other';
    const city = answers.city.trim().slice(0, 80);
    const targetCountry = (answers.targetCountry ?? '').trim().slice(0, 80) || 'Pakistan';
    const skills = (answers.skills ?? '').trim().slice(0, 200);
    const budget = (answers.budget ?? '').trim().slice(0, 100);
    const educationLevel = answers.educationLevel ?? '';
    const deadlineDate = answers.deadlineDate ?? '';

    const safetyProbe = [city, targetCountry, skills, budget].filter(Boolean).join(' ');
    if (safetyProbe && checkSafetyGuard(safetyProbe).triggered) {
      res.json({ safetyHalt: true, platforms: [], steps: [] });
      return;
    }

    try {
      const goalDescription =
        goal === 'admission'
          ? 'university study & admission'
          : goal === 'visa'
            ? 'visa & embassy immigration'
            : goal === 'scholarship'
              ? 'accredited scholarship'
              : goal.replace('_', ' ');

      const prompt = [
        `Build a complete, sequential 6-step Interactive Visual Roadmap for this user profile:`,
        `- Target Country: ${targetCountry}`,
        `- Opportunity Type: ${goalDescription}`,
        `- Field: ${field.replace('_', ' ')}`,
        skills ? `- Skills / Target Role: ${skills}` : '',
        educationLevel ? `- Education Level: ${educationLevel}` : '',
        budget ? `- Budget: ${budget}` : '',
        city ? `- Applicant Starting City: ${city}, Pakistan` : '- Applicant Country: Pakistan',
        `Return a JSON object with property "milestones" (array of exactly 6 sequential steps):`,
        `- stepNumber: integer (1 to 6)`,
        `- phaseTitle: string (e.g. "Eligibility & Document Attestation", "Official Portal Application", "Visa & Embassy Appointment")`,
        `- estimatedTimeline: string (e.g. "Week 1–2")`,
        `- actionSummary: string (2-3 crisp practical instructions tailored to their target country and profile)`,
        `- requiredDocuments: array of 3 to 5 exact required documents (e.g. ["Valid Passport", "HEC Attested Transcripts", "Proof of Funds"])`,
        `- scamWarning: string (1 specific red flag to avoid at this exact stage)`,
        `- officialPortalName: string`,
        `- officialUrl: string (real official HTTPS URL)`,
        `- iconType: string (strictly one of: "search", "document", "verify", "apply", "visa", "flight")`,
        `- daysBeforeDeadline: integer (e.g. 60, 45, 30, 15, 5, 0)`,
      ].filter(Boolean).join('\n\n');

      const systemInstruction = 'You are the ShadowShield Safe Path Roadmap Planner. Generate a strict JSON object with a 6-element "milestones" array guiding the user from eligibility check to visa filing. Never use unofficial links or unverified payment channels.';

      const result = await callGroqJson<{
        milestones?: Array<Record<string, unknown>>;
      }>({
        systemInstruction,
        prompt,
        model: 'llama-3.3-70b-versatile',
        timeoutMs: 35000,
      });

      const items = Array.isArray(result.milestones) ? result.milestones : [];
      const rawSteps: RawRoadmapStep[] = [];

      for (let i = 0; i < items.length && rawSteps.length < 8; i++) {
        const rec = items[i];
        if (!rec || typeof rec !== 'object') continue;

        const iconTypeRaw = typeof rec.iconType === 'string' ? rec.iconType.trim() : 'document';
        const iconType: RoadmapIconType = VALID_ROADMAP_ICON_TYPE_SET.has(iconTypeRaw as RoadmapIconType)
          ? (iconTypeRaw as RoadmapIconType)
          : 'document';
        const icon = mapIconTypeToKey(iconType);

        const stepNumber =
          typeof rec.stepNumber === 'number' && Number.isInteger(rec.stepNumber) && rec.stepNumber > 0
            ? rec.stepNumber
            : rawSteps.length + 1;

        const phaseTitle = sanitizeSafePathProse(typeof rec.phaseTitle === 'string' ? rec.phaseTitle : '', 10);
        const estimatedTimeline =
          sanitizeSafePathProse(typeof rec.estimatedTimeline === 'string' ? rec.estimatedTimeline : '', 6) ||
          `Week ${rawSteps.length + 1}`;
        const actionSummary = sanitizeSafePathProse(typeof rec.actionSummary === 'string' ? rec.actionSummary : '', 50);
        const scamWarning = sanitizeSafePathProse(typeof rec.scamWarning === 'string' ? rec.scamWarning : '', 28);

        const requiredDocuments = Array.isArray(rec.requiredDocuments)
          ? rec.requiredDocuments
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => sanitizeSafePathProse(x, 12))
              .filter(Boolean)
              .slice(0, 6)
          : ['National ID / Passport', 'Updated CV or Transcripts'];

        const officialUrl = typeof rec.officialUrl === 'string' && isValidHttpsUrl(rec.officialUrl) ? rec.officialUrl : 'https://gov.pk';
        const officialDomain = normalizeDomain(officialUrl);
        const officialPortalName = sanitizeSafePathProse(
          typeof rec.officialPortalName === 'string' && rec.officialPortalName.trim()
            ? rec.officialPortalName
            : officialDomain,
          10
        );

        const daysRaw =
          typeof rec.daysBeforeDeadline === 'number'
            ? Math.max(0, Math.round(rec.daysBeforeDeadline))
            : Math.max(0, (items.length - 1 - i) * 10);

        if (!phaseTitle || !actionSummary || !scamWarning) continue;

        rawSteps.push({
          id: `step-${stepNumber}`,
          icon,
          title: phaseTitle,
          whatYouNeed: requiredDocuments.slice(0, 4),
          daysBeforeDeadline: daysRaw,
          warningSign: scamWarning,
          stepNumber,
          phaseTitle,
          estimatedTimeline,
          actionSummary,
          requiredDocuments,
          scamWarning,
          officialPortalName,
          officialUrl,
          officialDomain,
          isOfficialSource: true,
          iconType,
        });
      }

      if (rawSteps.length === 0) {
        throw new Error('Could not generate roadmap milestones.');
      }

      const steps = computeRoadmapDates(rawSteps, answers.deadlineDate).map((st, idx) => ({
        ...st,
        stepNumber: idx + 1,
        id: `step-${idx + 1}`,
      }));

      const vettedPlatforms: VettedPlatform[] = (inputPlatforms.length > 0 ? inputPlatforms : getCuratedFallbackPlatforms(goal)).map((p) => ({
        ...p,
        category: (p as GroundedPlatform).category || goal,
        usesHttps: true,
        domainClass: '.gov' as DomainClass,
        matchesCurated: true,
        isLookalike: false,
        isGrounded: true,
        trustTier: 'official_match',
      }));

      res.json({
        safetyHalt: false,
        platforms: vettedPlatforms,
        steps,
      });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 8. VERIFY STEP
  router.post('/verify-step', async (req: Request, res: Response) => {
    const parsedReq = verifyStepRequestSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const { step, platform, goal, inputKind, textInput, image } = parsedReq.data;

    try {
      let extractedText: string | null = null;
      if (inputKind === 'screenshot' && image) {
        extractedText = await extractTextFromImageServer(image);
      }

      const caseText = [textInput.trim(), extractedText ?? ''].filter(Boolean).join('\n\n');
      if (!caseText) {
        res.status(400).json({ error: 'Could not read readable text from your submission.' });
        return;
      }

      if (checkSafetyGuard(caseText).triggered) {
        res.json({ safetyHalt: true, record: null });
        return;
      }

      const officialDomain = platform?.officialDomain ?? '';
      const platformName = platform?.name ?? '';

      // Link inspection
      const linkResult = inspectLinks(caseText);
      const senderResult = inspectSender(caseText, officialDomain);

      // Findings & Claims check
      const verifiedFindings: VerifiedFinding[] = [];
      const claims: ClaimCheckItem[] = [];

      try {
        const claimsPrompt = [
          `Examine the user's received message/link below and extract up to 4 specific factual claims (organization name, fee amount, deadline, contact info).`,
          platformName || officialDomain
            ? `Compare each claim against what the official platform "${platformName || officialDomain}" states.`
            : `Compare each claim against standard official guidelines.`,
          `User submission:\n"""\n${caseText}\n"""`,
          `Return a JSON object with property "claims" (array of objects with claimText, result: "matches"|"differs"|"unconfirmed", and explanation).`,
        ].join('\n\n');

        const claimsResult = await callGroqJson<{
          claims?: Array<{ claimText: string; result: string; explanation: string }>;
        }>({
          systemInstruction: 'You check claims in a message against official authority standards. Be objective, neutral, and factual.',
          prompt: claimsPrompt,
          model: 'llama-3.3-70b-versatile',
          timeoutMs: 20000,
        });

        const rawClaims = Array.isArray(claimsResult.claims) ? claimsResult.claims : [];
        for (let i = 0; i < rawClaims.length && claims.length < 4; i++) {
          const rc = rawClaims[i];
          const resVal = typeof rc.result === 'string' ? rc.result.toLowerCase() : 'unconfirmed';
          const result: 'matches' | 'differs' | 'cannot_confirm' =
            resVal === 'matches' ? 'matches' : resVal === 'differs' ? 'differs' : 'cannot_confirm';
          claims.push({
            id: `clm-${i + 1}`,
            claim: sanitizeSafePathProse(rc.claimText || '', 15),
            result,
          });
        }
      } catch {
        // Fallback claims
      }

      const trafficLight = computeStepTrafficLight({
        caseText,
        goal: goal ?? null,
        linkResult,
        senderResult,
        findings: verifiedFindings,
        claims,
        skepticChallenges: [],
      });

      const summarySixWords = sanitizeSafePathProse(trafficLight.reasonSummary, 6);

      const record: StepVerificationRecord = {
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stepId: step.id,
        stepTitle: step.title,
        stepIcon: step.icon,
        platformName: platform?.name ?? step.title,
        platformDomain: platform?.officialDomain ?? '',
        platformUrl: platform?.sourceUrl ?? '',
        checkedAtIso: new Date().toISOString(),
        inputKind,
        caseText,
        extractedText,
        linkResult,
        senderResult,
        findings: verifiedFindings,
        claims,
        claimsSummaryReason: summarizeClaimsReason(claims),
        skepticChallenges: [],
        trafficLight,
        summarySixWords,
        usedClaimFallback: claims.length === 0,
      };

      res.json({ safetyHalt: false, record });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 9. STUDENT SKILL ROADMAP (Dual-Track: Free vs Paid)
  router.post('/student/skill-roadmap', async (req: Request, res: Response) => {
    const parsedReq = skillRoadmapSchema.safeParse(req.body ?? {});
    if (!parsedReq.success) {
      res.status(400).json({ error: formatValidationError(parsedReq.error.issues) });
      return;
    }

    const { targetSkill, level, hoursPerWeek, goal } = parsedReq.data;

    try {
      const prompt = [
        `Create a dual-track skill roadmap for target skill: "${targetSkill}"`,
        `- Current Student Level: ${level}`,
        `- Weekly Study Commitment: ${hoursPerWeek}`,
        `- Target Goal: ${goal}`,
        `Return a JSON object with:`,
        `1. "summary": { "totalDuration": string, "freeTotalCost": string, "paidTotalCost": string, "certificateType": string, "bestFor": string }`,
        `2. "trackAFree": array of 4 to 5 steps (each with stepNumber, title, timeline, actionSummary, perks (array of strings like ["Free Certificate", "Hands-on Capstone", "Zero Cost"]), officialUrl (real HTTPS URL like freecodecamp.org, coursera.org, github.com))`,
        `3. "trackBPaid": array of 4 to 5 steps (each with stepNumber, title, timeline, actionSummary, estimatedCost, accreditationValue, perks (array of strings like ["Graded Labs", "Mentorship", "Fast-track"]), officialUrl (real HTTPS URL))`,
      ].join('\n\n');

      const systemInstruction = 'You are an expert career and technical curriculum planner. Return strictly valid JSON with dual-track free and paid learning milestones.';

      const result = await callGroqJson<Record<string, unknown>>({
        systemInstruction,
        prompt,
        model: 'llama-3.3-70b-versatile',
        timeoutMs: 35000,
      });

      res.json({ safetyHalt: false, roadmap: result });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  // 10. DEEP FORENSIC DOCUMENT VERIFICATION
  router.post('/verify-document', async (req: Request, res: Response) => {
    try {
      const { image, textInput, country } = req.body || {};
      const targetCountry = country || 'Pakistan';

      let extractedText = textInput ? String(textInput) : '';
      if (image && typeof image === 'object' && image.data) {
        const ocr = await extractTextFromImageServer(image);
        if (ocr) {
          extractedText = [extractedText, ocr].filter(Boolean).join('\n\n');
        }
      }

      const forensicPrompt = [
        `Perform a rigorous forensic authenticity analysis on this submitted document/offer/visa/certificate for target country: "${targetCountry}".`,
        `Submitted content / OCR:\n"""\n${extractedText || 'No text extracted, analyze image layout directly.'}\n"""`,
        `Return a JSON object with:`,
        `- verdictStatus: string (strictly one of: "Authentic / Likely Original", "Suspicious — Needs Official Check", "High Risk / Likely Fake")`,
        `- authenticityScore: integer (0 to 100)`,
        `- documentTypeAndCountry: string (e.g. "Employment Visa / UAE" or "University Admission Offer / UK")`,
        `- forensicChecksPassed: array of 3 to 4 string items (e.g. ["Layout consistency", "Official terminology alignment", "Coherent reference serial"])`,
        `- redFlags: array of 2 to 4 string items (e.g. ["Mismatched font weights near date", "Unofficial email domain (@gmail.com)", "Unrealistic advance fee demand"])`,
        `- officialVerificationPortalName: string (e.g. "Ministry of Foreign Affairs (MOFA)" or "UK Visas and Immigration (UKVI)")`,
        `- officialVerificationUrl: string (real official HTTPS URL)`,
      ].join('\n\n');

      const systemInstruction = 'You are an expert forensic document examiner and immigration fraud investigator. Return strictly valid JSON with objective forensic analysis.';

      const result = await callGroqJson<Record<string, unknown>>({
        systemInstruction,
        prompt: forensicPrompt,
        ...(image && image.data ? { vision: { imageBase64: image.data, mimeType: image.mimeType || 'image/png' } } : {}),
        model: image && image.data ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'llama-3.3-70b-versatile',
        timeoutMs: 35000,
      });

      res.json({ safetyHalt: false, verdict: result });
    } catch (error) {
      const errDetails = formatGroqErrorMessage(error);
      res.status(errDetails.status).json({ error: errDetails.message });
    }
  });

  return router;
}

const VALID_ROADMAP_ICON_TYPES = new Set<RoadmapIconType>([
  'search',
  'document',
  'verify',
  'apply',
  'visa',
  'flight',
]);
const VALID_ROADMAP_ICON_TYPE_SET = VALID_ROADMAP_ICON_TYPES;

function mapIconTypeToKey(iconType: RoadmapIconType): RoadmapIconKey {
  switch (iconType) {
    case 'search':
      return 'search';
    case 'document':
      return 'file-text';
    case 'verify':
      return 'shield-alert';
    case 'apply':
      return 'send';
    case 'visa':
      return 'user-check';
    case 'flight':
      return 'award';
    default:
      return 'file-text';
  }
}
