import { API_BASE, EligibilityItem, SchemeItem } from "@/lib/api";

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

export function isDocumentReady(requiredDoc: string, checkedDocs: string[]): boolean {
  if (!requiredDoc || !checkedDocs || checkedDocs.length === 0) return false;
  const reqLower = requiredDoc.trim().toLowerCase();
  const reqPrimary = normalizePrimaryDocText(requiredDoc);
  for (const checked of checkedDocs) {
    const chkLower = checked.trim().toLowerCase();
    if (!chkLower) continue;
    const chkPrimary = normalizePrimaryDocText(checked);
    if (
      reqLower === chkLower ||
      reqPrimary === chkPrimary ||
      (chkPrimary && reqPrimary.includes(chkPrimary)) ||
      (reqPrimary && chkPrimary.includes(reqPrimary))
    ) {
      return true;
    }
    for (const group of DOC_ALIAS_GROUPS) {
      if (group.some((kw) => reqPrimary.includes(kw)) && group.some((kw) => chkPrimary.includes(kw))) {
        return true;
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
  checkedDocuments: string[]
): Promise<void> {
  if (!schemeIds || schemeIds.length === 0) return;
  const res = await fetch(`${API_BASE}/api/export/checklist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ schemeIds, checkedDocuments }),
  });
  if (!res.ok) {
    throw new Error(`Checklist PDF download failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sahayai-document-checklist.pdf";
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
}

export function fromEligibilityItem(
  item: EligibilityItem,
  benefitDisplayValue?: string
): ComparableScheme {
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
    benefitDisplayValue,
  };
}

export function fromSchemeItem(item: SchemeItem): ComparableScheme {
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
          return { label: "Income", value: `< ₹${(num + 1).toLocaleString("en-IN")}` };
        }
        return { label: "Income", value: `₹${num.toLocaleString("en-IN")}` };
      }
      return { label: "Income", value: str };
    }
    case "education_level":
      return {
        label: "Education",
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
      ? `${verified} of ${total} conditions verified ? ${unverified} left to verify`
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
      if (a.deadline && b.deadline) {
        const cmp = a.deadline.localeCompare(b.deadline);
        return cmp !== 0 ? cmp : bestMatchCmp(a, b);
      }
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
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
