import { API_BASE, EligibilityItem, SchemeItem, apiFetch } from "@/lib/api";

export const STANDARD_DOCUMENTS: string[] = [
  "Aadhaar Card",
  "Income Certificate",
  "Caste / Category Certificate",
  "Land Record / Patta (RoR)",
  "Domicile / Residence Certificate",
  "Bank Passbook",
  "Student ID / Bonafide",
  "Ration Card / BPL Card",
  "Birth / Age Certificate",
  "Disability (UDID) Certificate",
];

const DOC_ALIAS_GROUPS: string[][] = [
  ["aadhaar", "aadhar", "uid"],
  ["income certificate", "income proof", "family income", "bpl"],
  ["caste", "category certificate", "sc/st", "obc", "ews"],
  ["land record", "patta", "ror", "khatian", "bhoomi", "khata", "7/12", "land holding"],
  ["domicile", "residence", "resident certificate"],
  ["bank passbook", "bank account", "ifsc", "passbook"],
  ["student id", "bonafide", "marksheet", "admission", "fee receipt", "centac"],
  ["ration card", "antyodaya", "nfss"],
  ["age proof", "birth certificate"],
  ["disability", "udid"],
  ["widow", "death certificate"],
];

export const CHECKED_DOCS_STORAGE_KEY = "sahayai_checked_docs_v1";
export const CHECKED_DOCS_EVENT = "sahayai:checked-docs-updated";

export function loadCheckedDocuments(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CHECKED_DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveCheckedDocuments(docs: string[]): void {
  if (typeof window === "undefined") return;
  const unique = Array.from(new Set(docs.map((d) => d.trim()).filter(Boolean)));
  localStorage.setItem(CHECKED_DOCS_STORAGE_KEY, JSON.stringify(unique));
  window.dispatchEvent(new Event(CHECKED_DOCS_EVENT));
}

function normalizePrimaryDocText(doc: string): string {
  return doc
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitDocAlternatives(rawDoc: string): string[] {
  const primary = normalizePrimaryDocText(rawDoc);
  return primary
    .split(/\s*\/\s*|\s+\bor\b\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isDocumentReady(requiredDoc: string, checkedDocs: string[]): boolean {
  if (!requiredDoc || !checkedDocs || checkedDocs.length === 0) return false;
  const reqLower = requiredDoc.trim().toLowerCase();
  const reqPrimary = normalizePrimaryDocText(requiredDoc);
  const alternatives = splitDocAlternatives(requiredDoc);
  for (const checked of checkedDocs) {
    const chkLower = checked.trim().toLowerCase();
    if (!chkLower) continue;
    const chkPrimary = normalizePrimaryDocText(checked);
    if (reqLower === chkLower || reqPrimary === chkPrimary) {
      return true;
    }
    for (const alt of alternatives) {
      if (
        alt === chkPrimary ||
        (chkPrimary && alt.includes(chkPrimary)) ||
        (alt && chkPrimary.includes(alt))
      ) {
        return true;
      }
      for (const group of DOC_ALIAS_GROUPS) {
        if (group.some((kw) => alt.includes(kw)) && group.some((kw) => chkPrimary.includes(kw))) {
          return true;
        }
      }
    }
  }
  return false;
}

export function toggleDocumentChecked(
  docLabel: string,
  currentlyChecked: boolean,
  currentList: string[]
): string[] {
  if (currentlyChecked) {
    // Remove direct matches AND alias matches so unchecking truly toggles off cleanly
    const targetLower = docLabel.trim().toLowerCase();
    return currentList.filter((item) => {
      const itemLower = item.trim().toLowerCase();
      if (itemLower === targetLower || itemLower.includes(targetLower) || targetLower.includes(itemLower)) {
        return false;
      }
      for (const group of DOC_ALIAS_GROUPS) {
        if (group.some((kw) => targetLower.includes(kw)) && group.some((kw) => itemLower.includes(kw))) {
          return false;
        }
      }
      return true;
    });
  }
  return [...currentList, docLabel.trim()];
}

export interface SchemeReadiness {
  total: number;
  readyCount: number;
  percentage: number;
  isReadyToApply: boolean;
  readyDocs: string[];
  missingDocs: string[];
}

export function computeSchemeReadiness(
  requiredDocs: string[] | undefined | null,
  checkedDocs: string[]
): SchemeReadiness {
  const docs = Array.isArray(requiredDocs) ? requiredDocs.filter((d) => d && d.trim()) : [];
  if (docs.length === 0) {
    return {
      total: 0,
      readyCount: 0,
      percentage: 100,
      isReadyToApply: true,
      readyDocs: [],
      missingDocs: [],
    };
  }
  const readyDocs: string[] = [];
  const missingDocs: string[] = [];
  for (const doc of docs) {
    if (isDocumentReady(doc, checkedDocs)) {
      readyDocs.push(doc);
    } else {
      missingDocs.push(doc);
    }
  }
  const percentage = Math.round((readyDocs.length * 100) / docs.length);
  return {
    total: docs.length,
    readyCount: readyDocs.length,
    percentage,
    isReadyToApply: readyDocs.length === docs.length,
    readyDocs,
    missingDocs,
  };
}

export async function downloadCombinedChecklistPdf(
  schemeIds: string[],
  checkedDocuments: string[],
  lang = "en"
): Promise<void> {
  if (!schemeIds || schemeIds.length === 0) return;
  const res = await fetch(`${API_BASE}/api/export/checklist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ schemeIds, checkedDocuments, lang }),
  });
  if (!res.ok) {
    throw new Error(`Checklist PDF download failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sahayai-citizen-kit.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface ComparableScheme {
  schemeId: string;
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
  status?: "ELIGIBLE" | "NOT_ELIGIBLE" | "NEED_INFO";
  ruleTrace?: EligibilityItem["ruleTrace"];
  benefitDisplayValue?: string;
  estimatedBenefitInr?: number;
}

export function parseIndicBenefitAmountInr(text?: string | null): number {
  if (!text) return 0;
  const normalized = text.replace(/,/g, "");
  const lakhMatch = normalized.match(/(?:rs\.?|inr|₹)\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs)/i);
  if (lakhMatch) {
    return Math.round(parseFloat(lakhMatch[1]) * 100000);
  }
  const croreMatch = normalized.match(/(?:rs\.?|inr|₹)\s*(\d+(?:\.\d+)?)\s*(?:crore|crores)/i);
  if (croreMatch) {
    return Math.round(parseFloat(croreMatch[1]) * 10000000);
  }
  const directMatch = normalized.match(/(?:rs\.?|inr|₹)\s*(\d{3,9})/i);
  if (directMatch) {
    const val = parseInt(directMatch[1], 10);
    if (Number.isFinite(val)) return val;
  }
  return 0;
}

export function fromEligibilityItem(
  item: EligibilityItem,
  benefitDisplayValue?: string
): ComparableScheme {
  const display = benefitDisplayValue || item.benefitDisplayValue || undefined;
  const est =
    typeof item.estimatedBenefitInr === "number" && item.estimatedBenefitInr > 0
      ? item.estimatedBenefitInr
      : parseIndicBenefitAmountInr(display || item.benefits?.en);
  return {
    schemeId: item.schemeId,
    slug: item.slug,
    name: item.name,
    category: item.category,
    level: item.level,
    state: item.state,
    benefits: item.benefits,
    documentsRequired: item.documentsRequired || [],
    deadline: item.deadline || null,
    applyUrl: item.applyUrl,
    sourceUrl: item.sourceUrl,
    status: item.status,
    ruleTrace: item.ruleTrace,
    benefitDisplayValue: display,
    estimatedBenefitInr: est > 0 ? est : undefined,
  };
}

export function fromSchemeItem(item: SchemeItem): ComparableScheme {
  const est = parseIndicBenefitAmountInr(item.benefits?.en);
  return {
    schemeId: item.id,
    slug: item.slug,
    name: item.name,
    category: item.category,
    level: item.level,
    state: item.state,
    benefits: item.benefits,
    documentsRequired: item.documentsRequired || [],
    deadline: item.deadline || null,
    applyUrl: item.applyUrl,
    sourceUrl: item.sourceUrl,
    estimatedBenefitInr: est > 0 ? est : undefined,
    benefitDisplayValue: est > 0 ? `₹${est.toLocaleString("en-IN")}` : undefined,
  };
}


const EDUCATION_LABELS: Record<string, string> = {
  none: "None",
  primary: "Primary",
  secondary: "Secondary",
  higher_secondary: "Higher Secondary",
  graduate: "Graduate",
  postgraduate: "Postgraduate",
  iti_diploma: "ITI / Diploma",
};

export function formatProfilePill(key: string, rawVal: unknown): { label: string; value: string } {
  const str = String(rawVal);
  switch (key) {
    case "occupation":
      return {
        label: "Occupation",
        value: str.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      };
    case "annual_income": {
      const num = Number(rawVal);
      if (!Number.isNaN(num)) {
        if (num > 0 && (num % 1000 === 999 || num % 100000 === 99999)) {
          return { label: "Family annual income", value: `< ₹${(num + 1).toLocaleString("en-IN")}/yr` };
        }
        return { label: "Family annual income", value: `₹${num.toLocaleString("en-IN")}/yr` };
      }
      return { label: "Family annual income", value: str };
    }
    case "course_level":
      return {
        label: "Course level",
        value: str.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      };
    case "notified_institution":
      return { label: "Notified institution", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "secc_bpl_eligible":
      return { label: "BPL / SECC card", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "pregnant_lactating":
      return { label: "Pregnant / lactating", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "ex_servicemen_dependent":
      return { label: "ESM dependent", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "education_level":
      return {
        label: "Completed education",
        value: EDUCATION_LABELS[str] || str.replaceAll("_", " "),
      };
    case "land_acres":
      return { label: "Land", value: `${str} acres` };
    case "social_category":
      return { label: "Category", value: str.toUpperCase() };
    case "age":
      return { label: "Age", value: `${str} yrs` };
    case "gender":
      return { label: "Gender", value: str.charAt(0).toUpperCase() + str.slice(1) };
    case "state":
      return { label: "State", value: str };
    case "district":
      return { label: "District", value: str };
    case "residence_type":
      return { label: "Area", value: str.charAt(0).toUpperCase() + str.slice(1) };
    case "owns_pucca_house":
      return { label: "Pucca House", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "disability":
      return { label: "Disability", value: rawVal === true || str === "true" ? "Yes" : "No" };
    case "marital_status":
      return { label: "Marital Status", value: str.charAt(0).toUpperCase() + str.slice(1) };
    default:
      return { label: key.replaceAll("_", " "), value: str };
  }
}


export type SchemeSortOrder = "best_match" | "highest_benefit" | "soonest_deadline";

export interface MatchProgressInfo {
  verified: number;
  total: number;
  unverified: number;
  missingFieldsCount: number;
  percent: number;
  headline: string;
  detail: string;
}

export function getMatchProgress(item: EligibilityItem): MatchProgressInfo {
  const trace = item.ruleTrace || [];
  const total = typeof item.totalConditions === "number" ? item.totalConditions : trace.length;
  const verified =
    typeof item.verifiedConditions === "number"
      ? item.verifiedConditions
      : trace.filter((c) => c.status === "TRUE").length;
  const unverified = trace.length > 0 ? trace.filter((c) => c.status === "UNKNOWN").length : Math.max(0, total - verified);
  const missingFieldsCount = item.missingFields?.length || unverified || 0;
  const percent = total > 0 ? Math.round((verified * 100) / total) : item.status === "ELIGIBLE" ? 100 : 0;

  if (item.status === "ELIGIBLE") {
    return {
      verified,
      total,
      unverified: 0,
      missingFieldsCount: 0,
      percent: 100,
      headline: total > 0 ? `All ${verified}/${total} conditions verified` : "Open Eligibility Match",
      detail: "100% deterministic rule match",
    };
  }

  const headline =
    missingFieldsCount === 1
      ? "Only 1 missing field needed"
      : `${missingFieldsCount} missing fields needed`;

  const detail =
    total > 0
      ? `${verified} of ${total} conditions verified · ${unverified} left to verify`
      : "Additional profile info required";

  return {
    verified,
    total,
    unverified,
    missingFieldsCount,
    percent,
    headline,
    detail,
  };
}

export function sortEligibilityItems(
  items: EligibilityItem[],
  order: SchemeSortOrder,
  benefitBreakdownValues: Record<string, number> = {}
): EligibilityItem[] {
  const copy = [...items];
  const benefitOf = (e: EligibilityItem): number => {
    if (typeof e.estimatedBenefitInr === "number" && e.estimatedBenefitInr > 0) {
      return e.estimatedBenefitInr;
    }
    return benefitBreakdownValues[e.slug] || 0;
  };

  const bestMatchCmp = (a: EligibilityItem, b: EligibilityItem): number => {
    const missDiff = (a.missingFields?.length || 0) - (b.missingFields?.length || 0);
    if (missDiff !== 0) return missDiff;
    const pa = getMatchProgress(a);
    const pb = getMatchProgress(b);
    if (pb.percent !== pa.percent) return pb.percent - pa.percent;
    const benDiff = benefitOf(b) - benefitOf(a);
    if (benDiff !== 0) return benDiff;
    return a.slug.localeCompare(b.slug);
  };

  if (order === "highest_benefit") {
    return copy.sort((a, b) => {
      const benDiff = benefitOf(b) - benefitOf(a);
      return benDiff !== 0 ? benDiff : bestMatchCmp(a, b);
    });
  }

  if (order === "soonest_deadline") {
    return copy.sort((a, b) => {
      const da = getDeadlineStatus(a.deadline);
      const db = getDeadlineStatus(b.deadline);
      if (da.urgencyScore !== db.urgencyScore) {
        return da.urgencyScore - db.urgencyScore;
      }
      if (da.daysRemaining !== null && db.daysRemaining !== null && da.daysRemaining !== db.daysRemaining) {
        return da.daysRemaining - db.daysRemaining;
      }
      return bestMatchCmp(a, b);
    });
  }

  return copy.sort(bestMatchCmp);
}

interface CanonicalDocRule {
  key: string;
  canonicalLabel: string;
  toggleToken: string;
  keywords: string[];
}

const MASTER_DOC_CANONICAL_RULES: CanonicalDocRule[] = [
  {
    key: "aadhaar",
    canonicalLabel: "Aadhaar Card",
    toggleToken: "Aadhaar Card",
    keywords: ["aadhaar", "aadhar", "uid"],
  },
  {
    key: "bank_passbook",
    canonicalLabel: "Bank Passbook / Account Details",
    toggleToken: "Bank Passbook",
    keywords: ["bank passbook", "bank account", "passbook", "post office account", "ifsc", "pm-kisan account"],
  },
  {
    key: "income_cert",
    canonicalLabel: "Income Certificate",
    toggleToken: "Income Certificate",
    keywords: ["income certificate", "income proof", "family income", "bpl"],
  },
  {
    key: "land_ror",
    canonicalLabel: "Land Ownership Record (RoR / Patta / Khatauni)",
    toggleToken: "Land Record / Patta (RoR)",
    keywords: ["land ownership", "land record", "land records", "patta", "ror", "khatauni", "khasra", "khatian", "land possession"],
  },
  {
    key: "domicile_residence",
    canonicalLabel: "Residence / Domicile Certificate",
    toggleToken: "Domicile / Residence Certificate",
    keywords: ["domicile", "resident proof", "residence proof", "resident certificate"],
  },
  {
    key: "ration_card",
    canonicalLabel: "Ration / BPL / Antyodaya Card",
    toggleToken: "Ration Card / BPL Card",
    keywords: ["ration card", "antyodaya", "secc", "nfss"],
  },
  {
    key: "age_proof",
    canonicalLabel: "Age Proof / Birth Certificate",
    toggleToken: "Birth / Age Certificate",
    keywords: ["age proof", "birth certificate"],
  },
  {
    key: "caste_cert",
    canonicalLabel: "Caste / Social Category Certificate",
    toggleToken: "Caste / Category Certificate",
    keywords: ["caste certificate", "tribe certificate", "category certificate", "sc caste", "st tribe", "obc", "ews"],
  },
  {
    key: "student_admission",
    canonicalLabel: "Student ID / Bonafide / Admission Proof",
    toggleToken: "Student ID / Bonafide",
    keywords: ["bonafide", "admission letter", "admission proof", "college id", "admission receipt", "centac", "institution verification"],
  },
  {
    key: "marksheets",
    canonicalLabel: "Academic Marksheets / Certificates",
    toggleToken: "Previous Marksheets",
    keywords: ["marksheet", "marksheets"],
  },
  {
    key: "pan_card",
    canonicalLabel: "PAN Card",
    toggleToken: "PAN Card",
    keywords: ["pan card"],
  },
  {
    key: "mobile_number",
    canonicalLabel: "Active Mobile Number",
    toggleToken: "Mobile Number",
    keywords: ["mobile number"],
  },
  {
    key: "photograph",
    canonicalLabel: "Passport-Size Photograph",
    toggleToken: "Passport-size Photograph",
    keywords: ["photograph"],
  },
  {
    key: "disability_cert",
    canonicalLabel: "Disability (UDID) Certificate",
    toggleToken: "Disability (UDID) Certificate",
    keywords: ["disability", "udid"],
  },
  {
    key: "death_widow_cert",
    canonicalLabel: "Death / Widowhood Certificate",
    toggleToken: "Husband Death Certificate",
    keywords: ["death certificate", "widow"],
  },
];

function resolveCanonicalDoc(rawDoc: string): { key: string; canonicalLabel: string; toggleToken: string } {
  const primary = normalizePrimaryDocText(rawDoc);
  for (const rule of MASTER_DOC_CANONICAL_RULES) {
    if (rule.keywords.some((kw) => primary.includes(kw))) {
      return {
        key: rule.key,
        canonicalLabel: rule.canonicalLabel,
        toggleToken: rule.toggleToken,
      };
    }
  }
  const cleanLabel = rawDoc.trim();
  return {
    key: `raw:${primary}`,
    canonicalLabel: cleanLabel,
    toggleToken: cleanLabel,
  };
}

export interface MasterDocumentEntry {
  key: string;
  canonicalLabel: string;
  toggleToken: string;
  isReady: boolean;
  schemeCount: number;
  schemeTitles: string[];
  schemeIds: string[];
  variants: string[];
}

export function buildMasterDocumentKit(
  schemes: EligibilityItem[],
  checkedDocs: string[],
  lang: string
): MasterDocumentEntry[] {
  const map = new Map<
    string,
    {
      key: string;
      canonicalLabel: string;
      toggleToken: string;
      schemeIdSet: Set<string>;
      schemeTitleList: string[];
      variantSet: Set<string>;
    }
  >();

  for (const s of schemes) {
    const title = s.name?.[lang] || s.name?.en || s.slug;
    const reqs = Array.isArray(s.documentsRequired) ? s.documentsRequired : [];
    for (const rawDoc of reqs) {
      if (!rawDoc || !rawDoc.trim()) continue;
      const resolved = resolveCanonicalDoc(rawDoc);
      let bucket = map.get(resolved.key);
      if (!bucket) {
        bucket = {
          key: resolved.key,
          canonicalLabel: resolved.canonicalLabel,
          toggleToken: resolved.toggleToken,
          schemeIdSet: new Set<string>(),
          schemeTitleList: [],
          variantSet: new Set<string>(),
        };
        map.set(resolved.key, bucket);
      }
      if (!bucket.schemeIdSet.has(s.schemeId)) {
        bucket.schemeIdSet.add(s.schemeId);
        bucket.schemeTitleList.push(title);
      }
      bucket.variantSet.add(rawDoc.trim());
    }
  }

  return Array.from(map.values())
    .map((b) => {
      const variants = Array.from(b.variantSet);
      const isReady =
        isDocumentReady(b.toggleToken, checkedDocs) ||
        variants.some((v) => isDocumentReady(v, checkedDocs));
      return {
        key: b.key,
        canonicalLabel: b.canonicalLabel,
        toggleToken: b.toggleToken,
        isReady,
        schemeCount: b.schemeIdSet.size,
        schemeTitles: b.schemeTitleList,
        schemeIds: Array.from(b.schemeIdSet),
        variants,
      };
    })
    .sort((a, b) => {
      if (b.schemeCount !== a.schemeCount) return b.schemeCount - a.schemeCount;
      return a.canonicalLabel.localeCompare(b.canonicalLabel);
    });
}

export type DeadlineUrgency = "approaching" | "upcoming" | "rolling" | "past";
export type DeadlineUrgencyFilter = "all" | "approaching" | "urgent_and_upcoming" | "rolling" | "past";

export interface DeadlineStatusInfo {
  urgency: DeadlineUrgency;
  label: string;
  shortLabel: string;
  daysRemaining: number | null;
  badgeClass: string;
  urgencyScore: number;
}

export function getDeadlineStatus(
  deadline?: string | null,
  referenceDate?: Date
): DeadlineStatusInfo {
  const clean = deadline?.trim();
  if (!clean) {
    return {
      urgency: "rolling",
      label: "Rolling Application · Open Year-Round",
      shortLabel: "Rolling",
      daysRemaining: null,
      badgeClass: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
      urgencyScore: 2,
    };
  }
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return {
      urgency: "upcoming",
      label: `Open · Due ${clean}`,
      shortLabel: `Open · ${clean}`,
      daysRemaining: null,
      badgeClass: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
      urgencyScore: 1,
    };
  }
  const targetUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = referenceDate || new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysRemaining = Math.round((targetUtc - todayUtc) / 86400000);

  if (daysRemaining < 0) {
    return {
      urgency: "past",
      label: `Window Closed / Check Next Cycle (${clean})`,
      shortLabel: "Window Closed / Check Next Cycle",
      daysRemaining,
      badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-300",
      urgencyScore: 3,
    };
  }
  if (daysRemaining <= 30) {
    return {
      urgency: "approaching",
      label:
        daysRemaining === 0
          ? `Open · Closes Today (${clean})`
          : `Open · ${daysRemaining}d left (${clean})`,
      shortLabel: daysRemaining === 0 ? "Open · Closes Today" : `Open · ${daysRemaining}d left`,
      daysRemaining,
      badgeClass: "bg-rose-50 text-rose-800 ring-1 ring-rose-300",
      urgencyScore: 0,
    };
  }
  return {
    urgency: "upcoming",
    label: `Open · Due ${clean} (${daysRemaining}d left)`,
    shortLabel: `Open · Due ${clean}`,
    daysRemaining,
    badgeClass: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
    urgencyScore: 1,
  };
}

export function matchesDeadlineFilter(
  deadline: string | null | undefined,
  filter: DeadlineUrgencyFilter
): boolean {
  if (filter === "all") return true;
  const info = getDeadlineStatus(deadline);
  if (filter === "approaching") return info.urgency === "approaching";
  if (filter === "urgent_and_upcoming") {
    return info.urgency === "approaching" || info.urgency === "upcoming";
  }
  if (filter === "rolling") return info.urgency === "rolling";
  if (filter === "past") return info.urgency === "past";
  return true;
}

export const SHORTLIST_STORAGE_KEY = "sahayai_shortlist_v1";
export const SHORTLIST_EVENT = "sahayai:shortlist-updated";
export const OPEN_SHORTLIST_EVENT = "sahayai:open-shortlist";
export const COMPARE_STORAGE_KEY = "sahayai_compare_v1";
export const COMPARE_ADD_EVENT = "sahayai:add-to-compare";

export interface SavedShortlistItem extends ComparableScheme {
  savedAt: string;
}

export function loadShortlist(): SavedShortlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x.schemeId === "string" && typeof x.slug === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveShortlist(items: SavedShortlistItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(SHORTLIST_EVENT));
}

export function isSchemeShortlisted(schemeId: string, items: SavedShortlistItem[]): boolean {
  return items.some((x) => x.schemeId === schemeId);
}

export function toggleShortlistScheme(
  scheme: ComparableScheme,
  items: SavedShortlistItem[]
): { next: SavedShortlistItem[]; added: boolean } {
  if (items.some((x) => x.schemeId === scheme.schemeId)) {
    const next = items.filter((x) => x.schemeId !== scheme.schemeId);
    saveShortlist(next);
    return { next, added: false };
  }
  const entry: SavedShortlistItem = {
    ...scheme,
    savedAt: new Date().toISOString(),
  };
  const next = [entry, ...items];
  saveShortlist(next);
  return { next, added: true };
}

export function removeShortlistScheme(
  schemeId: string,
  items: SavedShortlistItem[]
): SavedShortlistItem[] {
  const next = items.filter((x) => x.schemeId !== schemeId);
  saveShortlist(next);
  return next;
}

export function clearShortlist(): SavedShortlistItem[] {
  saveShortlist([]);
  return [];
}

export function computeShortlistBenefitEstimate(items: SavedShortlistItem[]): {
  totalInr: number;
  quantifiedCount: number;
  display: string;
} {
  let totalInr = 0;
  let quantifiedCount = 0;
  for (const item of items) {
    const val =
      typeof item.estimatedBenefitInr === "number" && item.estimatedBenefitInr > 0
        ? item.estimatedBenefitInr
        : parseIndicBenefitAmountInr(item.benefitDisplayValue || item.benefits?.en);
    if (val > 0) {
      totalInr += val;
      quantifiedCount += 1;
    }
  }
  const display =
    totalInr > 0
      ? `₹${totalInr.toLocaleString("en-IN")}`
      : "Benefit details vary by scheme";
  return { totalInr, quantifiedCount, display };
}

export function dispatchAddToCompare(scheme: ComparableScheme): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ComparableScheme>(COMPARE_ADD_EVENT, { detail: scheme }));
}

export async function pushShortlistToggleToServer(
  schemeId: string,
  added: boolean
): Promise<void> {
  if (typeof window === "undefined") return;
  if (!localStorage.getItem("sahayai_access_token")) return;
  try {
    if (added) {
      await apiFetch(`/api/shortlist/${schemeId}`, { method: "POST" });
    } else {
      await apiFetch(`/api/shortlist/${schemeId}`, { method: "DELETE" });
    }
  } catch {
    // keep localStorage state gracefully
  }
}

export async function clearShortlistOnServer(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!localStorage.getItem("sahayai_access_token")) return;
  try {
    await apiFetch("/api/shortlist", { method: "DELETE" });
  } catch {
    // keep localStorage state gracefully
  }
}

export async function syncShortlistWithServer(): Promise<SavedShortlistItem[]> {
  const local = loadShortlist();
  if (typeof window === "undefined" || !localStorage.getItem("sahayai_access_token")) {
    return local;
  }
  try {
    const serverItems = await apiFetch<
      Array<{
        schemeId: string;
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
        savedAt: string;
        estimatedBenefitInr?: number | null;
        benefitDisplayValue?: string | null;
      }>
    >("/api/shortlist", {
      method: "PUT",
      body: JSON.stringify({ schemeIds: local.map((x) => x.schemeId) }),
    });
    const localById = new Map(local.map((x) => [x.schemeId, x]));
    const merged: SavedShortlistItem[] = serverItems.map((s) => {
      const prev = localById.get(s.schemeId);
      return {
        schemeId: s.schemeId,
        slug: s.slug,
        name: s.name,
        category: s.category,
        level: s.level,
        state: s.state,
        benefits: s.benefits,
        documentsRequired: s.documentsRequired || [],
        deadline: s.deadline || null,
        applyUrl: s.applyUrl,
        sourceUrl: s.sourceUrl,
        savedAt: s.savedAt,
        status: prev?.status,
        ruleTrace: prev?.ruleTrace,
        estimatedBenefitInr:
          typeof s.estimatedBenefitInr === "number" && s.estimatedBenefitInr > 0
            ? s.estimatedBenefitInr
            : prev?.estimatedBenefitInr,
        benefitDisplayValue: s.benefitDisplayValue || prev?.benefitDisplayValue,
      };
    });
    saveShortlist(merged);
    return merged;
  } catch {
    return local;
  }
}


export interface StructuredDocumentGuide {
  rawLabel: string;
  isAlternativeGroup: boolean;
  alternatives: string[];
  isReady: boolean;
  isDigiLockerSupported: boolean;
  whereToGet: string;
  whatIsRequired: string;
  estimatedCostTime: string;
  rejectionRiskHint: string;
}

export function getDocumentGuidance(rawDoc: string, checkedDocs: string[]): StructuredDocumentGuide {
  const clean = rawDoc.trim();
  const hasAlternatives = /\s*\/\s*|\s+\bor\b\s+/i.test(clean.replace(/\([^)]*\)/g, ""));
  const alternatives = clean
    .replace(/\([^)]*\)/g, "")
    .split(/\s*\/\s*|\s+\bor\b\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
  const low = clean.toLowerCase();

  let whereToGet = "Tehsildar / Block Office / Nearest CSC / State e-District Portal";
  let whatIsRequired = "Aadhaar ID, local residence proof, recent passport photo & filled application";
  let estimatedCostTime = "Rs 0–50 · 3–7 days";
  let rejectionRiskHint = "Ensure exact spelling match between Aadhaar, bank passbook, and this certificate.";
  let isDigiLockerSupported = false;

  if (low.includes("aadhaar") || low.includes("uid")) {
    whereToGet = "UIDAI / Nearest Aadhaar Seva Kendra or CSC";
    whatIsRequired = "Original Aadhaar or e-Aadhaar PDF with active mobile number linked for OTP e-KYC";
    estimatedCostTime = "Free download / Rs 50 demographic update · Immediate";
    rejectionRiskHint = "Aadhaar name and DoB must match bank passbook, academic records, and land records.";
    isDigiLockerSupported = true;
  } else if (low.includes("income")) {
    whereToGet = "State e-District Portal / Tehsildar / Revenue Circle Office / CSC";
    whatIsRequired = "Aadhaar, ration card/household member list, employer salary slip or self-declaration affidavit";
    estimatedCostTime = "Rs 20–50 · 7–15 days";
    rejectionRiskHint = "Income certificates older than 6–12 months are frequently rejected on scholarship & pension portals.";
    isDigiLockerSupported = true;
  } else if (low.includes("caste") || low.includes("tribe") || low.includes("category") || /\b(sc|st|obc|ews)\b/.test(low)) {
    whereToGet = "Sub-Divisional Magistrate (SDM) / Tehsildar / State e-District Portal";
    whatIsRequired = "Aadhaar, parent's caste record/school leaving certificate, residence proof & affidavit";
    estimatedCostTime = "Rs 20–50 · 10–15 days";
    rejectionRiskHint = "Must carry barcode/QR code signed by competent revenue authority; state vs central OBC format varies.";
    isDigiLockerSupported = true;
  } else if (low.includes("land") || low.includes("patta") || low.includes("ror") || low.includes("khatauni") || low.includes("jamabandi")) {
    whereToGet = "State Bhulekh Portal / Revenue Inspector / Tehsil Office / CSC";
    whatIsRequired = "Khata/Khasra plot number, Aadhaar, and latest certified Record of Rights (RoR / Jamabandi)";
    estimatedCostTime = "Rs 0–20 · 1–5 days";
    rejectionRiskHint = "Joint khata holdings often require co-sharer consent or updated mutation entries (e-KYC + PM-KISAN Farmer Registry).";
  } else if (low.includes("bank") || low.includes("passbook") || low.includes("ifsc") || low.includes("account")) {
    whereToGet = "Your Scheduled Bank Branch / India Post Payments Bank (IPPB) Desk";
    whatIsRequired = "Cancelled cheque or active passbook front page showing Account No., IFSC & Aadhaar-linked status";
    estimatedCostTime = "Free · 1–3 days";
    rejectionRiskHint = "Must confirm NPCI / Aadhaar DBT Mapper seeding at bank branch so Direct Benefit Transfer does not fail.";
  } else if (low.includes("ration") || low.includes("bpl") || low.includes("secc") || low.includes("antyodaya")) {
    whereToGet = "NFSA State Food Portal / Block Civil Supplies Office / Fair Price Shop e-POS";
    whatIsRequired = "Family Aadhaar cards, address proof & household head photo for e-KYC update";
    estimatedCostTime = "Free · 7–14 days";
    rejectionRiskHint = "Ensure all household members have completed Aadhaar e-KYC on the NFSA portal.";
    isDigiLockerSupported = true;
  } else if (low.includes("bonafide") || low.includes("admission") || low.includes("marksheet") || low.includes("student") || low.includes("college") || low.includes("fee")) {
    whereToGet = "School/College Principal Office, University Registrar, or DigiLocker ABC";
    whatIsRequired = "Current year fee receipt, institution ID card, and previous qualifying exam marksheet";
    estimatedCostTime = "Free · 1–3 days";
    rejectionRiskHint = "Institute Nodal Officer (INO) must verify your active roll number & fee structure on NSP / state portal.";
    isDigiLockerSupported = true;
  } else if (low.includes("domicile") || low.includes("residence")) {
    whereToGet = "State e-District Portal / Tehsildar / Municipal Ward Office";
    whatIsRequired = "Aadhaar, utility bill / rent agreement / 5–15 yr school/voter domicile proof";
    estimatedCostTime = "Rs 20–50 · 7–15 days";
    rejectionRiskHint = "State-specific scholarships and housing schemes strictly verify parent/self domicile duration.";
    isDigiLockerSupported = true;
  } else if (low.includes("birth") || low.includes("age") || low.includes("matric")) {
    whereToGet = "Municipal Birth Registrar (CRS), Gram Panchayat, or Class 10 Board Marksheet";
    whatIsRequired = "Hospital discharge slip / municipal birth record / Class 10 board certificate";
    estimatedCostTime = "Free–Rs 50 · 1–7 days";
    rejectionRiskHint = "Age bracket cutoffs are checked against the exact date of birth on Aadhaar and Class 10 records.";
    isDigiLockerSupported = true;
  } else if (low.includes("disability") || low.includes("udid")) {
    whereToGet = "District Medical Board / Swavlamban UDID Portal (swavlambancard.gov.in)";
    whatIsRequired = "Aadhaar, medical specialist assessment reports, and passport photos";
    estimatedCostTime = "Free · 15–30 days";
    rejectionRiskHint = "Upload valid UDID card showing >= 40% benchmark disability (or >= 80% for severe-disability pension).";
    isDigiLockerSupported = true;
  } else if (low.includes("pan")) {
    whereToGet = "NSDL (Protean) / UTIITSL PAN Center / e-Filing Instant e-PAN";
    whatIsRequired = "Aadhaar with OTP-linked mobile number for instant digital e-PAN";
    estimatedCostTime = "Free instant e-PAN / Rs 107 physical card";
    rejectionRiskHint = "PAN must be linked to Aadhaar (inoperative PAN blocks Mudra/Stand-Up India loan sanction).";
    isDigiLockerSupported = true;
  } else if (low.includes("mcp") || low.includes("pregnant") || low.includes("maternal") || low.includes("delivery")) {
    whereToGet = "Nearest Anganwadi Centre (AWC), ASHA Worker, or PHC/CHC Hospital";
    whatIsRequired = "MCP Card registration within 150 days of LMP, Aadhaar & bank passbook";
    estimatedCostTime = "Free · Same-day registration";
    rejectionRiskHint = "Institutional ANC checkups and RCH ID entry by ASHA/ANM are mandatory for maternity tranches.";
  } else if (low.includes("shram") || low.includes("bocw") || low.includes("worker") || low.includes("artisan") || low.includes("udyam")) {
    whereToGet = "e-Shram Portal / District Labour Office (BOCW) / Udyam Portal / CSC";
    whatIsRequired = "Aadhaar, Aadhaar-linked bank account, and 90-day work certificate or trade proof";
    estimatedCostTime = "Free · Immediate e-card / 7–15 days labour board";
    rejectionRiskHint = "Keep active annual renewal (especially for BOCW construction worker & PM-Vishwakarma artisan trades).";
  }

  return {
    rawLabel: clean,
    isAlternativeGroup: hasAlternatives && alternatives.length > 1,
    alternatives,
    isReady: isDocumentReady(clean, checkedDocs),
    isDigiLockerSupported,
    whereToGet,
    whatIsRequired,
    estimatedCostTime,
    rejectionRiskHint,
  };
}

export const DIGILOCKER_STORAGE_KEY = "sahayai_digilocker_docs_v1";

export function importDigiLockerSampleDocs(currentChecked: string[]): string[] {
  const sampleDigiDocs = ["Aadhaar Card", "Income Certificate", "Caste / Category Certificate", "Previous Marksheets"];
  const merged = Array.from(new Set([...currentChecked, ...sampleDigiDocs]));
  if (typeof window !== "undefined") {
    localStorage.setItem(DIGILOCKER_STORAGE_KEY, JSON.stringify(sampleDigiDocs));
  }
  saveCheckedDocuments(merged);
  return merged;
}

export type AppTrackerStatus =
  | "NOT_STARTED"
  | "SAVED"
  | "PREPARING_DOCS"
  | "APPLIED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED";

export const TRACKER_STATUS_OPTIONS: Array<{ value: AppTrackerStatus; label: string }> = [
  { value: "NOT_STARTED", label: "Status: Not started" },
  { value: "SAVED", label: "Status: Saved" },
  { value: "PREPARING_DOCS", label: "Status: Preparing Docs" },
  { value: "APPLIED", label: "Status: Applied" },
  { value: "UNDER_REVIEW", label: "Status: Under Review" },
  { value: "APPROVED", label: "Status: Approved" },
  { value: "REJECTED", label: "Status: Rejected" },
];

export const TRACKER_STORAGE_KEY = "sahayai_trackers_v1";

export function loadLocalTrackers(): Record<string, AppTrackerStatus> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLocalTracker(schemeId: string, status: AppTrackerStatus): Record<string, AppTrackerStatus> {
  const cur = loadLocalTrackers();
  cur[schemeId] = status;
  if (typeof window !== "undefined") {
    localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(cur));
  }
  return cur;
}

export const GUEST_HOUSEHOLD_STORAGE_KEY = "sahayai_guest_household_v1";

export function isOfficialGovDomain(url?: string | null): boolean {
  if (!url) return false;
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return host.endsWith(".gov.in") || host.endsWith(".nic.in") || host === "gov.in";
  } catch {
    const low = url.toLowerCase();
    return low.includes(".gov.in") || low.includes(".nic.in");
  }
}

export interface ShortlistConflictItem {
  groupLabel: string;
  keptSlug: string;
  excludedSlug: string;
  reason: string;
}

export interface ShortlistSeparatedSummary {
  annualCashInr: number;
  oneTimeGrantsInr: number;
  healthCoverInr: number;
  estimatedInterestSavingsInr: number;
  loanSchemesCount: number;
  conflicts: ShortlistConflictItem[];
}

const SHORTLIST_OVERLAP_FAMILIES: Array<{
  label: string;
  reason: string;
  slugs: string[];
}> = [
  {
    label: "Health Hospitalization Cover",
    reason: "Excluded because family hospitalization cover is capped at the highest single non-overlapping policy limit.",
    slugs: ["ayushman-bharat-pmjay", "pmjay-vaya-vandana-70plus", "gbsky-odisha", "cm-jan-arogya-tripura", "karunya-arogya-kerala", "cmhis-nagaland", "cmht-manipur"],
  },
  {
    label: "Farmer Direct Income Support",
    reason: "Excluded because central and certain state farmer income transfers apply overlap caps; count the primary benefit ceiling.",
    slugs: ["pm-kisan", "cm-kisan-odisha", "kalia-odisha", "cm-kisan-rajasthan", "annadata-sukhibhava-ap", "rythu-bharosa-telangana"],
  },
  {
    label: "Post-Matric Scholarship",
    reason: "Excluded because NSP / Central-State post-matric scholarships prohibit holding two overlapping tuition maintenance grants simultaneously.",
    slugs: ["nsp-post-matric-sc", "nsp-post-matric-st", "nsp-obc-pre-post-matric", "nsp-minority-post-matric", "pm-yasasvi-obc-ebc-dnt"],
  },
  {
    label: "Maternity Cash Support",
    reason: "Excluded because overlapping state & central maternity installments adjust against each other.",
    slugs: ["pmmvy", "mamata-odisha", "janani-suraksha-yojana"],
  },
  {
    label: "Housing Capital Subsidy",
    reason: "Excluded because a household can claim only one housing construction subsidy (PMAY-U / PMAY-G / state housing).",
    slugs: ["pmay-urban", "pmay-gramin", "antyodaya-gruha-odisha", "nirman-shramik-pucca-ghar-odisha"],
  },
];

const SHORTLIST_LOAN_SLUGS = new Set([
  "pm-vidyalaxmi",
  "pm-mudra",
  "pm-vishwakarma",
  "pmegp",
  "pm-svanidhi",
  "bihar-student-credit-card",
  "swayam-odisha",
]);

const SHORTLIST_ONE_TIME_SLUGS = new Set([
  "pmay-urban",
  "pmay-gramin",
  "antyodaya-gruha-odisha",
  "pm-surya-ghar",
  "pmuy-ujjwala",
  "pmmvy",
  "mamata-odisha",
  "janani-suraksha-yojana",
  "pm-vishwakarma",
  "kanya-sumangala-up",
  "ashirwad-shagun-punjab",
  "subhadra-yojana-odisha",
]);

export function computeShortlistSeparatedBenefits(
  items: SavedShortlistItem[],
  loanAmountInr = 400000
): ShortlistSeparatedSummary {
  const presentSlugs = new Set(items.map((i) => i.slug));
  const excludedSlugs = new Set<string>();
  const conflicts: ShortlistConflictItem[] = [];

  for (const fam of SHORTLIST_OVERLAP_FAMILIES) {
    const matched = fam.slugs.filter((slug) => presentSlugs.has(slug));
    if (matched.length > 1) {
      const keptSlug = matched[0];
      for (const ex of matched.slice(1)) {
        excludedSlugs.add(ex);
        conflicts.push({
          groupLabel: fam.label,
          keptSlug,
          excludedSlug: ex,
          reason: fam.reason,
        });
      }
    }
  }

  let annualCashInr = 0;
  let oneTimeGrantsInr = 0;
  let healthCoverInr = 0;
  let loanSchemesCount = 0;

  for (const item of items) {
    if (excludedSlugs.has(item.slug)) continue;
    const rawVal =
      typeof item.estimatedBenefitInr === "number" && item.estimatedBenefitInr > 0
        ? item.estimatedBenefitInr
        : parseIndicBenefitAmountInr(item.benefitDisplayValue || item.benefits?.en);

    if (item.category === "health" || item.slug.includes("pmjay") || item.slug.includes("arogya") || item.slug.includes("gbsky")) {
      healthCoverInr = Math.max(healthCoverInr, rawVal > 0 ? rawVal : 500000);
    } else if (SHORTLIST_LOAN_SLUGS.has(item.slug)) {
      loanSchemesCount += 1;
    } else if (SHORTLIST_ONE_TIME_SLUGS.has(item.slug)) {
      oneTimeGrantsInr += rawVal;
    } else {
      annualCashInr += rawVal;
    }
  }

  // Approximate reducing-balance 3% annual interest subvention over 1 year on loan principal
  const estimatedInterestSavingsInr =
    loanSchemesCount > 0 ? Math.round(loanAmountInr * 0.03 * Math.min(2, loanSchemesCount)) : 0;

  return {
    annualCashInr,
    oneTimeGrantsInr,
    healthCoverInr,
    estimatedInterestSavingsInr,
    loanSchemesCount,
    conflicts,
  };
}
