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

export function isDocumentReady(requiredDoc: string, checkedDocs: string[]): boolean {
  if (!requiredDoc || !checkedDocs || checkedDocs.length === 0) return false;
  const reqLower = requiredDoc.trim().toLowerCase();
  for (const checked of checkedDocs) {
    const chkLower = checked.trim().toLowerCase();
    if (!chkLower) continue;
    if (reqLower === chkLower || reqLower.includes(chkLower) || chkLower.includes(reqLower)) {
      return true;
    }
    for (const group of DOC_ALIAS_GROUPS) {
      if (group.some((kw) => reqLower.includes(kw)) && group.some((kw) => chkLower.includes(kw))) {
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
