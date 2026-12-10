export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export interface UserSummary {
  id: string;
  email: string;
  role: "CITIZEN" | "ADMIN";
  preferredLang: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserSummary;
}

export interface SchemeItem {
  id: string;
  slug: string;
  name: Record<string, string>;
  category: string;
  level: string;
  state: string | null;
  benefits: Record<string, string>;
  documentsRequired: string[];
  deadline: string | null;
  applyUrl: string | null;
  sourceUrl: string | null;
  lastVerified?: string | null;
  sourceCircular?: string | null;
  active: boolean;
  rule: Record<string, unknown> | null;
  ruleVersion: number | null;
}

export interface RuleCheckTrace {
  field: string;
  operator: string;
  expectedValue: unknown;
  actualValue: unknown;
  status: "TRUE" | "FALSE" | "UNKNOWN";
  summary: string;
  explanation: string;
  groupLogic: string;
}

export interface SchemeCitationItem {
  chunkId: number;
  sourceFile: string;
  page: number | null;
  section: string | null;
  lang: string | null;
  snippet: string;
}

export interface SchemeBenefitBreakdown {
  slug: string;
  benefitType: string;
  annualCashInr: number;
  oneTimeGrantInr: number;
  healthCoverInr: number;
  estimatedInterestSavingsInr?: number;
  maxLoanInr?: number;
  interestSubsidyPct?: number;
  displayValue: string;
  conflictGroup: string | null;
  excludedFromStack: boolean;
  conflictWithSlugs: string[];
  approximate: boolean;
  note: string;
}

export interface ConflictGroupWarning {
  groupId: string;
  title: string;
  schemeSlugs: string[];
  keptSlug: string;
  deductedAnnualInr: number;
  deductedOneTimeInr: number;
  deductedHealthCoverInr: number;
  explanation: string;
}

export interface BenefitStackSummary {
  estimatedAnnualDirectCashInr: number;
  rawAnnualDirectCashBeforeDeductionInr: number;
  estimatedOneTimeGrantsInr: number;
  estimatedHealthCoverInr: number;
  estimatedInterestSavingsInr?: number;
  loanSchemesCount?: number;
  eligibleCount: number;
  quantifiedSchemesCount: number;
  conflicts: ConflictGroupWarning[];
  schemeBreakdowns: SchemeBenefitBreakdown[];
  disclaimer: string;
}

export interface NearMissInsight {
  slug: string;
  schemeName: string;
  category: string;
  field: string;
  currentValue: string;
  targetValue: string;
  gapSummary: string;
  whatIfHint: string;
}

export interface ProfileWarning {
  code: string;
  field: string;
  message: string;
}

export interface EligibilityItem {
  schemeId: string;
  slug: string;
  name: Record<string, string>;
  category: string;
  level: string;
  state: string | null;
  benefits: Record<string, string>;
  documentsRequired: string[];
  applyUrl: string | null;
  sourceUrl: string | null;
  deadline?: string | null;
  status: "ELIGIBLE" | "NOT_ELIGIBLE" | "NEED_INFO";
  missingFields: string[];
  reasons: string[];
  ruleTrace?: RuleCheckTrace[];
  verifiedConditions?: number;
  totalConditions?: number;
  estimatedBenefitInr?: number;
  benefitDisplayValue?: string | null;
  confidenceState?: "CONFIRMED" | "LIKELY" | "NEEDS_INFO" | "NOT_ELIGIBLE";
  intentScore?: number;
  rankingScore?: number;
  lastVerified?: string | null;
  sourceCircular?: string | null;
}

export interface ChatSource {
  source_file: string;
  page: number | null;
  section: string | null;
  slug: string | null;
  scheme_name?: Record<string, string> | null;
  verdict_status?: string | null;
  source_url?: string | null;
  last_verified?: string | null;
  score: number;
  snippet?: string;
}

export interface ChatResponse {
  conversationId: string | null;
  messageId: string | null;
  lang: string;
  answer: string;
  profile: Record<string, unknown>;
  eligibility: EligibilityItem[];
  nextQuestion: { field: string; schemesUnlocked: number } | null;
  benefitStack?: BenefitStackSummary | null;
  sources: ChatSource[];
  latencyMs: number;
  profileWarnings?: ProfileWarning[];
  nearMisses?: NearMissInsight[];
}

export interface EvaluateProfileResponse {
  profile: Record<string, unknown>;
  results: EligibilityItem[];
  nextQuestion: { field?: string; schemesUnlocked?: number } | null;
  benefitStack: BenefitStackSummary;
  nearMisses?: NearMissInsight[];
  profileWarnings?: ProfileWarning[];
}

export interface TransparencyReport {
  disclaimer: string;
  privacyModel: string;
  totalSchemes: number;
  centralSchemes: number;
  stateSpecificSchemes: number;
  statesAndUtsCovered: number;
  totalChunksIndexed: number;
  categoryCounts: Record<string, number>;
  stateCoverage: Array<{
    state: string;
    stateSchemes: number;
    centralSchemes: number;
    totalAccessible: number;
  }>;
  languageCapabilities: Array<{
    code: string;
    englishName: string;
    nativeName: string;
    script: string;
    bcp47: string;
    textSupport: string;
    sttSupport: "supported" | "limited" | "unavailable";
    ttsSupport: "browser_pack" | "limited" | "unavailable";
    note: string;
  }>;
  latestEvaluationRuns: Array<{
    id: string;
    total_questions: number;
    retrieval_top5_recall: number;
    eligibility_accuracy: number;
    language_detection_accuracy: number;
    created_at: string;
  }>;
  recentRuleProvenance: Array<{
    schemeId?: string;
    slug: string;
    name: string;
    lastVerified: string;
    sourceCircular: string;
    applyUrl?: string | null;
    sourceUrl?: string | null;
  }>;
}

function getTokens(): { access: string | null; refresh: string | null } {
  if (typeof window === "undefined") return { access: null, refresh: null };
  return {
    access: localStorage.getItem("sahayai_access_token"),
    refresh: localStorage.getItem("sahayai_refresh_token"),
  };
}

export function saveAuthSession(auth: AuthResponse): void {
  localStorage.setItem("sahayai_access_token", auth.accessToken);
  localStorage.setItem("sahayai_refresh_token", auth.refreshToken);
  localStorage.setItem("sahayai_user", JSON.stringify(auth.user));
}

export function clearAuthSession(): void {
  localStorage.removeItem("sahayai_access_token");
  localStorage.removeItem("sahayai_refresh_token");
  localStorage.removeItem("sahayai_user");
}

async function tryRefreshToken(): Promise<string | null> {
  const { refresh } = getTokens();
  if (!refresh) return null;
  const res = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: refresh }),
  });
  if (!res.ok) {
    clearAuthSession();
    return null;
  }
  const data: AuthResponse = await res.json();
  saveAuthSession(data);
  return data.accessToken;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { access } = getTokens();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (access) {
    headers.set("Authorization", `Bearer ${access}`);
  }

  let res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 401 && access) {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      headers.set("Authorization", `Bearer ${newAccess}`);
      res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    }
  }

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.fieldErrors) {
        errMsg = Object.entries(body.fieldErrors)
          .map(([k, v]) => `${k}: ${v}`)
          .join("; ");
      } else if (body.message) {
        errMsg = body.message;
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(errMsg);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export interface OfficeItem {
  id: string;
  name: string;
  officeType: string;
  state: string;
  district: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  hours: string | null;
  schemeCategories: string[];
  distanceKm: number | null;
}

export interface ReminderItem {
  id: string;
  schemeId: string;
  schemeSlug: string | null;
  schemeName: Record<string, string>;
  schemeDeadline: string | null;
  email: string;
  remindBeforeDays: number;
  remindAt: string;
  status: "PENDING" | "SENT" | "CANCELLED";
  lastError: string | null;
  createdAt: string;
}

export function checklistPdfUrl(schemeId: string, checkedDocs: string[] = [], lang = "en"): string {
  const base = `${API_BASE}/api/export/checklist/${schemeId}`;
  const params = new URLSearchParams();
  if (lang && lang !== "en") {
    params.set("lang", lang);
  }
  for (const doc of checkedDocs || []) {
    if (doc && doc.trim()) {
      params.append("checkedDocs", doc.trim());
    }
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function deadlineIcsUrl(schemeId: string): string {
  return `${API_BASE}/api/export/deadline/${schemeId}.ics`;
}
