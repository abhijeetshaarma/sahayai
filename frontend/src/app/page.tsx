"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/context/AuthContext";
import {
  BenefitStackSummary,
  ChatResponse,
  ChatSource,
  EligibilityItem,
  EvaluateProfileResponse,
  NearMissInsight,
  ProfileWarning,
  SchemeBenefitBreakdown,
  apiFetch,
  checklistPdfUrl,
  deadlineIcsUrl,
} from "@/lib/api";
import { FIELD_QUESTION_PROMPTS, QUICK_REPLY_CHIPS, getUiText } from "@/lib/i18n";
import { getLanguageMeta } from "@/lib/languages";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpDown,
  Bell,
  Bookmark,
  BookOpen,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Columns3,
  FileCheck2,
  FileDown,
  FileSearch,
  HelpCircle,
  MapPin,
  MessageSquarePlus,
  Mic,
  MicOff,
  MoreHorizontal,
  PackageCheck,
  Printer,
  RotateCcw,
  Scale,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Users,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { NearestOfficeDrawer } from "@/components/NearestOfficeDrawer";
import { RuleProofDrawer } from "@/components/RuleProofDrawer";
import { BenefitStackerBanner } from "@/components/BenefitStackerBanner";
import { WhatIfDrawer } from "@/components/WhatIfDrawer";
import { DocumentReadinessWidget } from "@/components/DocumentReadinessWidget";
import { SchemeComparisonBarAndModal } from "@/components/SchemeComparisonModal";
import { ActionPlanDrawer } from "@/components/ActionPlanDrawer";
import { PrintSummaryModal } from "@/components/PrintSummaryModal";
import { MasterDocumentKitDrawer } from "@/components/MasterDocumentKitDrawer";
import { DeadlineStatusBadge } from "@/components/DeadlineStatusBadge";
import { BatchedFollowupCard } from "@/components/BatchedFollowupCard";
import { HouseholdDrawer } from "@/components/HouseholdDrawer";
import { SharePlanModal } from "@/components/SharePlanModal";
import { ReportIssueModal } from "@/components/ReportIssueModal";
import { RuleLedgerModal } from "@/components/RuleLedgerModal";
import { CategorySchemesDrawer } from "@/components/CategorySchemesDrawer";
import {
  AppTrackerStatus,
  CHECKED_DOCS_EVENT,
  COMPARE_ADD_EVENT,
  ComparableScheme,
  DeadlineUrgencyFilter,
  SHORTLIST_EVENT,
  SavedShortlistItem,
  SchemeSortOrder,
  TRACKER_STATUS_OPTIONS,
  formatProfilePill,
  fromEligibilityItem,
  getMatchProgress,
  importDigiLockerSampleDocs,
  isOfficialGovDomain,
  isSchemeShortlisted,
  loadCheckedDocuments,
  loadLocalTrackers,
  loadShortlist,
  matchesDeadlineFilter,
  pushShortlistToggleToServer,
  saveCheckedDocuments,
  saveLocalTracker,
  sortEligibilityItems,
  toggleDocumentChecked,
  toggleShortlistScheme,
} from "@/lib/documents";

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

type EligibilityTab = "ELIGIBLE" | "NEED_INFO" | "NOT_ELIGIBLE";

interface ChatTurn {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  messageId?: string | null;
  sources?: ChatSource[];
  eligibility?: EligibilityItem[];
  nextQuestion?: { field: string; schemesUnlocked: number } | null;
  benefitStack?: BenefitStackSummary | null;
  profileWarnings?: ProfileWarning[];
  nearMisses?: NearMissInsight[];
  feedbackGiven?: boolean | null;
}

interface LifeStageCategoryChip {
  id: string;
  categoryFilter: string;
  label: string;
  queryTemplate: (state: string) => string;
}

const LIFE_STAGE_CHIPS: LifeStageCategoryChip[] = [
  {
    id: "student",
    categoryFilter: "student",
    label: "Students & Scholarships",
    queryTemplate: (state) =>
      state
        ? `I am a college student in ${state} with Rs 1.5 lakh family annual income looking for scholarships.`
        : "I am a college student with Rs 1.5 lakh family annual income looking for scholarships.",
  },
  {
    id: "farmer",
    categoryFilter: "farmer",
    label: "Farmers & Agriculture",
    queryTemplate: (state) =>
      state
        ? `I am a farmer in ${state} with 2 acres of land and Rs 1.2 lakh family annual income.`
        : "I am a farmer with 2 acres of land and Rs 1.2 lakh family annual income.",
  },
  {
    id: "women",
    categoryFilter: "women",
    label: "Women & Child Welfare",
    queryTemplate: (state) =>
      state
        ? `I am a woman aged 32 in ${state} with Rs 1.8 lakh family annual income.`
        : "I am a woman aged 32 in Maharashtra with Rs 1.8 lakh family annual income.",
  },
  {
    id: "housing",
    categoryFilter: "housing",
    label: "Housing (PMAY)",
    queryTemplate: (state) =>
      state
        ? `I live in ${state} and need housing support with Rs 2.2 lakh family annual income.`
        : "I need PMAY housing support with Rs 2.2 lakh family annual income.",
  },
  {
    id: "msme",
    categoryFilter: "business",
    label: "MSME & Self-Employment Loans",
    queryTemplate: (state) =>
      state
        ? `I am self-employed in ${state} looking for Mudra or Vishwakarma business loans.`
        : "I am self-employed looking for Mudra or Vishwakarma business loans.",
  },
  {
    id: "health",
    categoryFilter: "health",
    label: "Health & Insurance",
    queryTemplate: (state) =>
      state
        ? `I live in ${state} with Rs 1.5 lakh family annual income and want health insurance like Ayushman Bharat.`
        : "I want Ayushman Bharat health coverage for my family with Rs 1.5 lakh annual income.",
  },
  {
    id: "senior",
    categoryFilter: "senior_citizen",
    label: "Senior Citizens (60+ / 70+)",
    queryTemplate: (state) =>
      state
        ? `I am a 68 year old senior citizen in ${state} with Rs 1.2 lakh annual family income.`
        : "I am a 68 year old senior citizen with Rs 1.2 lakh annual family income.",
  },
  {
    id: "pregnant",
    categoryFilter: "women",
    label: "Maternity & New Mothers",
    queryTemplate: (state) =>
      state
        ? `I am an expectant mother aged 26 in ${state} with Rs 1.5 lakh family annual income.`
        : "I am a pregnant woman aged 26 with Rs 1.5 lakh family annual income.",
  },
  {
    id: "widow",
    categoryFilter: "widow",
    label: "Widow Support & Pension",
    queryTemplate: (state) =>
      state
        ? `I am a 44 year old widow in ${state} with Rs 1 lakh annual family income.`
        : "I am a 44 year old widow with Rs 1 lakh annual family income.",
  },
  {
    id: "disability",
    categoryFilter: "disability",
    label: "Persons with Disabilities",
    queryTemplate: (state) =>
      state
        ? `I have a disability (UDID) and live in ${state} with Rs 1.4 lakh family annual income.`
        : "I have a disability (UDID) with Rs 1.4 lakh family annual income.",
  },
  {
    id: "worker",
    categoryFilter: "worker",
    label: "Workers & Skilling",
    queryTemplate: (state) =>
      state
        ? `I am an unorganized worker in ${state} with Rs 1.2 lakh family annual income looking for welfare & skilling.`
        : "I am a daily-wage worker looking for pension and skilling support.",
  },
  {
    id: "exservicemen",
    categoryFilter: "ex_servicemen",
    label: "Ex-Servicemen & Others",
    queryTemplate: (state) =>
      state
        ? `I am an ex-serviceman dependent student in ${state} with Rs 3 lakh family annual income.`
        : "I am an ex-serviceman dependent student with Rs 3 lakh family annual income.",
  },
];

const CORE_PROFILE_KEYS: Array<{ key: string; label: string }> = [
  { key: "occupation", label: "Occupation" },
  { key: "annual_income", label: "Family annual income" },
  { key: "state", label: "State / UT" },
  { key: "social_category", label: "Category (SC/ST/OBC/Gen)" },
  { key: "age", label: "Age" },
  { key: "gender", label: "Gender" },
];

export default function HomePage() {
  const { user, lang } = useAuth();
  const t = getUiText(lang);
  const langMeta = getLanguageMeta(lang);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [stateScope, setStateScope] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [activeTabs, setActiveTabs] = useState<Record<string, EligibilityTab>>({});
  const [tabSortOrder, setTabSortOrder] = useState<SchemeSortOrder>("best_match");
  const [tabUrgencyFilter, setTabUrgencyFilter] = useState<DeadlineUrgencyFilter>("all");
  const [selectedIntentCategory, setSelectedIntentCategory] = useState<string>("");
  const [openOverflowId, setOpenOverflowId] = useState<string | null>(null);
  const [showProfileEditor, setShowProfileEditor] = useState(false);

  const [officeCategory, setOfficeCategory] = useState<{ category: string; title: string } | null>(null);
  const [profileSnapshot, setProfileSnapshot] = useState<Record<string, unknown>>({});
  const [coverage, setCoverage] = useState<{ schemesCount: number; chunksCount: number; statesCount: number }>({
    schemesCount: 88,
    chunksCount: 89,
    statesCount: 36,
  });

  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [comparedSchemes, setComparedSchemes] = useState<ComparableScheme[]>([]);
  const [shortlist, setShortlist] = useState<SavedShortlistItem[]>([]);
  const [trackers, setTrackers] = useState<Record<string, AppTrackerStatus>>({});

  const [whatIfOpen, setWhatIfOpen] = useState(false);
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [masterKitOpen, setMasterKitOpen] = useState(false);
  const [printSummaryOpen, setPrintSummaryOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<EligibilityItem | null>(null);
  const [ruleLedgerState, setRuleLedgerState] = useState<{ open: boolean; slug: string | null }>({
    open: false,
    slug: null,
  });
  const [activeCategoryDrawer, setActiveCategoryDrawer] = useState<{
    id: string;
    categoryFilter: string;
    label: string;
    defaultQuery: string;
  } | null>(null);

  const [quickFormOpen, setQuickFormOpen] = useState(false);
  const [qfAge, setQfAge] = useState("22");
  const [qfGender, setQfGender] = useState("female");
  const [qfCategory, setQfCategory] = useState("GENERAL");
  const [qfIncome, setQfIncome] = useState("150000");
  const [qfOccupation, setQfOccupation] = useState("student");

  const [actionPlanState, setActionPlanState] = useState<{
    scheme: EligibilityItem;
    breakdown?: SchemeBenefitBreakdown | null;
  } | null>(null);
  const [ruleProofState, setRuleProofState] = useState<{
    scheme: EligibilityItem;
    sources: ChatSource[];
    breakdown?: SchemeBenefitBreakdown | null;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasConversation = turns.length > 0;

  useEffect(() => {
    setCheckedDocs(loadCheckedDocuments());
    setShortlist(loadShortlist());
    setTrackers(loadLocalTrackers());
    const syncDocs = () => setCheckedDocs(loadCheckedDocuments());
    const syncShortlist = () => setShortlist(loadShortlist());
    const onAddCompare = (ev: Event) => {
      const detail = (ev as CustomEvent<ComparableScheme>).detail;
      if (!detail) return;
      setComparedSchemes((prev) => {
        if (prev.some((x) => x.schemeId === detail.schemeId)) return prev;
        if (prev.length >= 3) {
          setError("You can compare up to 3 schemes side-by-side. Remove one from the comparison bar to add another.");
          return prev;
        }
        return [...prev, detail];
      });
    };
    window.addEventListener(CHECKED_DOCS_EVENT, syncDocs);
    window.addEventListener(SHORTLIST_EVENT, syncShortlist);
    window.addEventListener(COMPARE_ADD_EVENT, onAddCompare);
    window.addEventListener("storage", () => {
      syncDocs();
      syncShortlist();
      setTrackers(loadLocalTrackers());
    });
    return () => {
      window.removeEventListener(CHECKED_DOCS_EVENT, syncDocs);
      window.removeEventListener(SHORTLIST_EVENT, syncShortlist);
      window.removeEventListener(COMPARE_ADD_EVENT, onAddCompare);
    };
  }, []);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<{ schemesSeeded?: number; chunksIndexed?: number }>("/api/health"),
      apiFetch<string[]>("/api/states"),
    ]).then(([healthRes, statesRes]) => {
      setCoverage((prev) => ({
        schemesCount:
          healthRes.status === "fulfilled" && typeof healthRes.value.schemesSeeded === "number"
            ? healthRes.value.schemesSeeded
            : prev.schemesCount,
        chunksCount:
          healthRes.status === "fulfilled" && typeof healthRes.value.chunksIndexed === "number"
            ? healthRes.value.chunksIndexed
            : prev.chunksCount,
        statesCount:
          statesRes.status === "fulfilled" && Array.isArray(statesRes.value) && statesRes.value.length > 0
            ? statesRes.value.length
            : prev.statesCount,
      }));
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<Record<string, unknown>>("/api/profile")
      .then((prof) => {
        if (prof && Object.keys(prof).length > 0) {
          setProfileSnapshot(prof);
          if (typeof prof.state === "string" && prof.state) {
            setStateScope(prof.state);
          }
        }
      })
      .catch(() => {
        // ignore if profile empty or offline
      });
  }, [user]);

  const handleToggleDoc = (docLabel: string, currentlyChecked: boolean) => {
    const updated = toggleDocumentChecked(docLabel, currentlyChecked, checkedDocs);
    setCheckedDocs(updated);
    saveCheckedDocuments(updated);
  };

  const handleToggleShortlist = (item: EligibilityItem, benefitDisplay?: string) => {
    const { next, added } = toggleShortlistScheme(fromEligibilityItem(item, benefitDisplay), shortlist);
    setShortlist(next);
    void pushShortlistToggleToServer(item.schemeId, added);
  };

  const handleToggleCompare = (item: EligibilityItem, benefitDisplay?: string) => {
    setError(null);
    setComparedSchemes((prev) => {
      if (prev.some((x) => x.schemeId === item.schemeId)) {
        return prev.filter((x) => x.schemeId !== item.schemeId);
      }
      if (prev.length >= 3) {
        setError("You can compare up to 3 schemes side-by-side. Remove one from the comparison bar to add another.");
        return prev;
      }
      return [...prev, fromEligibilityItem(item, benefitDisplay)];
    });
  };

  const reevaluateWithProfile = async (nextProfile: Record<string, unknown>) => {
    setProfileSnapshot(nextProfile);
    if (typeof nextProfile.state === "string") {
      setStateScope(nextProfile.state);
    } else if (!nextProfile.state) {
      setStateScope("");
    }
    try {
      const endpoint = user ? "/api/schemes/evaluate" : "/api/schemes/evaluate-guest";
      const evalData = await apiFetch<EvaluateProfileResponse>(endpoint, {
        method: "POST",
        body: JSON.stringify(nextProfile),
      });
      if (user) {
        await apiFetch("/api/profile", {
          method: "PUT",
          body: JSON.stringify(nextProfile),
        }).catch(() => {});
      }
      setTurns((prev) => {
        const lastAssistantIdx = [...prev].reverse().findIndex((t) => t.role === "ASSISTANT");
        if (lastAssistantIdx < 0) return prev;
        const targetIdx = prev.length - 1 - lastAssistantIdx;
        return prev.map((turn, idx) =>
          idx === targetIdx
            ? {
                ...turn,
                eligibility: evalData.results,
                benefitStack: evalData.benefitStack,
                profileWarnings: evalData.profileWarnings || [],
                nearMisses: evalData.nearMisses || [],
                nextQuestion:
                  evalData.nextQuestion?.field && evalData.nextQuestion?.schemesUnlocked
                    ? {
                        field: evalData.nextQuestion.field,
                        schemesUnlocked: evalData.nextQuestion.schemesUnlocked,
                      }
                    : null,
              }
            : turn
        );
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not re-evaluate profile");
    }
  };

  const handleBatchProfileApply = async (updates: Record<string, unknown>) => {
    const merged = { ...profileSnapshot, ...updates };
    if (Object.keys(updates).length > 0) {
      await reevaluateWithProfile(merged);
    }
  };

  const handleRemoveProfileKey = async (key: string) => {
    const copy = { ...profileSnapshot };
    delete copy[key];
    await reevaluateWithProfile(copy);
  };

  const handleClearGuestData = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("sahayai_checked_docs_v1");
      localStorage.removeItem("sahayai_digilocker_docs_v1");
      localStorage.removeItem("sahayai_shortlist_v1");
      localStorage.removeItem("sahayai_trackers_v1");
      localStorage.removeItem("sahayai_guest_household_v1");
      localStorage.removeItem("sahayai_offline_schemes");
    }
    setCheckedDocs([]);
    setShortlist([]);
    setTrackers({});
    setTurns([]);
    setProfileSnapshot({});
    setConversationId(null);
    setReminderStatus("Local session & browser storage cleared (DPDP right-to-erasure).");
  };

  const sendMessage = async (textToSend?: string, overrideProfile?: Record<string, unknown>) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    setError(null);
    setOpenOverflowId(null);

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "USER",
      content,
    };
    setTurns((prev) => [...prev, userTurn]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const endpoint = user ? "/api/chat" : "/api/chat/guest";
      const payload = user
        ? {
            conversationId,
            message: content,
            lang,
            state: stateScope || undefined,
          }
        : {
            message: content,
            lang,
            state: stateScope || undefined,
            profile: overrideProfile ?? profileSnapshot,
          };

      if (user && overrideProfile && Object.keys(overrideProfile).length > 0) {
        await apiFetch("/api/profile", {
          method: "PUT",
          body: JSON.stringify(overrideProfile),
        }).catch(() => {});
      }

      const res = await apiFetch<ChatResponse>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.conversationId) {
        setConversationId(res.conversationId);
      }
      const nextProf = res.profile || {};
      setProfileSnapshot(nextProf);
      if (typeof nextProf.state === "string" && nextProf.state) {
        setStateScope(nextProf.state);
      }
      const turnKey = res.messageId || `a-${Date.now()}`;
      const eligibleCount = (res.eligibility || []).filter((e) => e.status === "ELIGIBLE").length;
      setActiveTabs((prev) => ({
        ...prev,
        [turnKey]: eligibleCount > 0 ? "ELIGIBLE" : "NEED_INFO",
      }));
      setTurns((prev) => [
        ...prev,
        {
          id: turnKey,
          role: "ASSISTANT",
          content: res.answer,
          messageId: res.messageId,
          sources: res.sources,
          eligibility: res.eligibility,
          nextQuestion: res.nextQuestion,
          benefitStack: res.benefitStack ?? null,
          profileWarnings: res.profileWarnings || [],
          nearMisses: res.nearMisses || [],
          feedbackGiven: null,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check eligibility");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFormSubmit = async () => {
    const structured: Record<string, unknown> = {
      ...profileSnapshot,
      occupation: qfOccupation,
      gender: qfGender,
      social_category: qfCategory,
      age: Number(qfAge || 25),
      annual_income: Number(qfIncome || 150000),
    };
    if (stateScope) {
      structured.state = stateScope;
    }
    const promptText = `I am a ${structured.age} year old ${qfGender} ${qfOccupation.replaceAll("_", " ")} (${qfCategory})${stateScope ? ` in ${stateScope}` : ""} with Rs ${Number(qfIncome || 150000).toLocaleString("en-IN")} family annual income.`;
    setQuickFormOpen(false);
    await sendMessage(promptText, structured);
  };

  const handleStateScopeChange = (newState: string) => {
    setStateScope(newState);
    setProfileSnapshot((prev) => {
      const updated = { ...prev };
      if (newState) {
        updated.state = newState;
      } else {
        delete updated.state;
      }
      return updated;
    });
  };

  const handleLifeStageClick = (chip: LifeStageCategoryChip) => {
    setSelectedIntentCategory(chip.categoryFilter);
    setActiveCategoryDrawer({
      id: chip.id,
      categoryFilter: chip.categoryFilter,
      label: chip.label,
      defaultQuery: chip.queryTemplate(stateScope),
    });
  };

  const submitFeedback = async (turnId: string, messageId: string | null | undefined, helpful: boolean) => {
    if (!messageId) {
      setTurns((prev) =>
        prev.map((turn) => (turn.id === turnId ? { ...turn, feedbackGiven: helpful } : turn))
      );
      return;
    }
    try {
      await apiFetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify({ messageId, helpful }),
      });
      setTurns((prev) =>
        prev.map((turn) => (turn.id === turnId ? { ...turn, feedbackGiven: helpful } : turn))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Feedback failed");
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition })
        .webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Web Speech API is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = langMeta.bcp47;
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript || "";
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Speech synthesis is not supported in this browser.");
      return;
    }
    setVoiceNotice(null);
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replaceAll("*", ""));
    const targetLocale = langMeta.bcp47;
    utter.lang = targetLocale;
    const voices = window.speechSynthesis.getVoices();
    const langPrefix = lang.toLowerCase();
    if (
      langPrefix !== "en" &&
      voices.length > 0 &&
      !voices.some((v) => v.lang.toLowerCase().startsWith(langPrefix))
    ) {
      setVoiceNotice(
        `${langMeta.englishName} (${targetLocale}) TTS voice is not installed in this browser; playing default voice.`
      );
    }
    window.speechSynthesis.speak(utter);
  };

  const handleQuickRemind = async (schemeId: string, title: string) => {
    setReminderStatus(null);
    if (!user) {
      setReminderStatus(`Saved locally! Download ".ics" calendar invite from ${title}'s action menu or sign in for email reminders.`);
      return;
    }
    try {
      await apiFetch("/api/reminders", {
        method: "POST",
        body: JSON.stringify({ schemeId, remindBeforeDays: 7 }),
      });
      setReminderStatus(`Deadline reminder scheduled for "${title}" (view/cancel on Profile).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule reminder");
    }
  };

  const handleTrackerChange = async (schemeId: string, status: AppTrackerStatus) => {
    const updated = saveLocalTracker(schemeId, status);
    setTrackers(updated);
    if (user) {
      await apiFetch("/api/tracker", {
        method: "PUT",
        body: JSON.stringify({ schemeId, status }),
      }).catch(() => {});
    }
  };

  const latestAssistantTurn = [...turns].reverse().find((t) => t.role === "ASSISTANT") || null;
  const baselineEligibleCount = (latestAssistantTurn?.eligibility || []).filter((e) => e.status === "ELIGIBLE").length;
  const baselineAnnualCashInr = latestAssistantTurn?.benefitStack?.estimatedAnnualDirectCashInr || 0;

  const samplePrompts = [
    {
      id: "sample-student",
      label: "I am a college student with Rs 1.5 lakh family annual income looking for scholarships.",
    },
    { id: "sample-1", label: t.sample1 },
    { id: "sample-2", label: t.sample2 },
    { id: "sample-3", label: t.sample3 },
    { id: "sample-4", label: t.sample4 },
  ];

  const understoodEntries = useMemo(
    () =>
      Object.entries(profileSnapshot).filter(
        ([k, v]) =>
          v !== null &&
          v !== undefined &&
          v !== "" &&
          !k.endsWith("_operator") &&
          !k.endsWith("_raw_max") &&
          k !== "verified"
      ),
    [profileSnapshot]
  );

  const missingCoreFields = useMemo(
    () =>
      CORE_PROFILE_KEYS.filter(
        ({ key }) =>
          profileSnapshot[key] === undefined ||
          profileSnapshot[key] === null ||
          profileSnapshot[key] === ""
      ),
    [profileSnapshot]
  );

  const completenessPct = Math.round(
    ((CORE_PROFILE_KEYS.length - missingCoreFields.length) / CORE_PROFILE_KEYS.length) * 100
  );

  const renderConfidenceBadge = (item: EligibilityItem) => {
    const conf = item.confidenceState || (item.status === "ELIGIBLE" ? "CONFIRMED" : item.status === "NEED_INFO" ? "NEEDS_INFO" : "NOT_ELIGIBLE");
    if (conf === "CONFIRMED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
          Confirmed
        </span>
      );
    }
    if (conf === "LIKELY") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
          <Sparkles className="h-3.5 w-3.5 text-teal-700" />
          Likely (Verify 1 item)
        </span>
      );
    }
    if (conf === "NEEDS_INFO") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
          <HelpCircle className="h-3.5 w-3.5 text-amber-700" />
          Needs info
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
        <XCircle className="h-3.5 w-3.5 text-slate-600" />
        Not eligible
      </span>
    );
  };

  const renderChatInputForm = (compact: boolean) => (
    <div className={compact ? "sticky bottom-14 z-20 md:bottom-3" : ""}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className={`flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white shadow-sm sm:flex-row sm:items-center ${
          compact ? "p-2.5 shadow-md" : "p-3 shadow-md ring-1 ring-emerald-100"
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="voice-input-btn"
            onClick={startVoiceInput}
            title={listening ? t.voiceStop : `${t.voiceStart} (${langMeta.nativeName})`}
            aria-label="Speak your situation using microphone"
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              listening
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{listening ? t.voiceStop : t.voiceStart}</span>
          </button>

          <button
            type="button"
            data-testid="quick-form-toggle-btn"
            aria-expanded={quickFormOpen}
            onClick={() => setQuickFormOpen((o) => !o)}
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition ${
              quickFormOpen
                ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
            <span>Quick Form</span>
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <select
              aria-label="Filter schemes by Indian State or Union Territory"
              data-testid="state-scope-selector"
              value={stateScope}
              onChange={(e) => handleStateScopeChange(e.target.value)}
              className="max-w-[130px] bg-transparent text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="">{t.allIndiaState}</option>
              {INDIA_STATES_AND_UTS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chatPlaceholder}
          aria-label="Describe your situation or ask about welfare schemes"
          className="min-h-[44px] flex-1 bg-transparent px-2.5 text-base text-slate-800 outline-none placeholder:text-sm placeholder:text-slate-400"
        />

        <button
          type="submit"
          data-testid="send-chat-btn"
          disabled={loading || !input.trim()}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
            loading || !input.trim()
              ? "cursor-not-allowed border border-slate-300 bg-slate-200 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              : "bg-[#059669] text-white shadow-xs hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950 dark:hover:bg-[#059669]"
          }`}
        >
          <Send className="h-4 w-4" />
          {t.send}
        </button>
      </form>

      {quickFormOpen && (
        <div
          data-testid="quick-form-panel"
          className="mt-2 rounded-2xl border border-emerald-200 bg-white p-4 text-xs shadow-lg"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">
              Guided 30-Second Quick-Fill (Deterministic Rule Check)
            </span>
            <span className="text-[11px] text-slate-500">
              Scope synced with State/UT &amp; deterministic rule engine
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Age</span>
              <input
                type="number"
                min={1}
                max={110}
                value={qfAge}
                onChange={(e) => setQfAge(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Gender</span>
              <select
                value={qfGender}
                onChange={(e) => setQfGender(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">State / UT</span>
              <select
                data-testid="quick-form-state-select"
                value={stateScope}
                onChange={(e) => handleStateScopeChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              >
                <option value="">All India (Central)</option>
                {INDIA_STATES_AND_UTS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Category</span>
              <select
                value={qfCategory}
                onChange={(e) => setQfCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              >
                <option value="GENERAL">GENERAL</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="EWS">EWS</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Annual Income (₹)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={qfIncome}
                onChange={(e) => setQfIncome(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Occupation</span>
              <select
                value={qfOccupation}
                onChange={(e) => setQfOccupation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
              >
                <option value="student">Student</option>
                <option value="farmer">Farmer</option>
                <option value="self_employed">Self-Employed</option>
                <option value="labourer">Worker / Labourer</option>
                <option value="salaried">Salaried</option>
                <option value="unemployed">Unemployed</option>
                <option value="homemaker">Homemaker</option>
                <option value="retired">Retired</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickFormOpen(false)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="quick-form-submit-btn"
              disabled={loading}
              onClick={() => void handleQuickFormSubmit()}
              className="rounded-lg bg-[#059669] px-4 py-1.5 font-semibold text-white hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950"
            >
              Run Deterministic Check →
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4 pb-24">
      {/* Compact Hero where Chat Input IS the Hero (collapsed on active chat) */}
      {!hasConversation && (
        <section
          data-testid="hero-banner"
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1 text-xs font-semibold text-emerald-900">
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
              {t.tagline} · Deterministic Verification
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                data-testid="dpdp-guest-badge"
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Privacy-First Guest Mode (No login needed)
              </span>
              <button
                type="button"
                data-testid="clear-local-data-btn"
                onClick={handleClearGuestData}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                <Trash2 className="h-3 w-3" />
                Clear Local Data
              </button>
            </div>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t.heroTitle}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.heroSub}
          </p>

          <div className="mt-4">{renderChatInputForm(false)}</div>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Sample prompts */}
          <div className="mt-3 flex flex-wrap gap-2">
            {samplePrompts.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => void sendMessage(s.label)}
                className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-emerald-900 transition hover:bg-emerald-50"
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Featured Schemes Quick-Check Strip */}
          <div
            data-testid="featured-schemes-strip"
            className="mt-4 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-2xs"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                Featured Flagship Schemes — 1-Click Eligibility Check
              </div>
              <span className="text-[11px] text-slate-500">
                Central + Odisha flagship welfare programs
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
              {[
                {
                  slug: "pm-kisan",
                  name: "PM-KISAN",
                  scope: "Central · Farmers",
                  benefit: "₹6,000 / year",
                },
                {
                  slug: "pm-vidyalaxmi",
                  name: "PM-Vidyalaxmi",
                  scope: "Central · Students",
                  benefit: "3%–100% Interest Subsidy",
                },
                {
                  slug: "ayushman-bharat-pmjay",
                  name: "Ayushman Bharat PM-JAY",
                  scope: "Central · Health",
                  benefit: "₹5 Lakh / family cover",
                },
                {
                  slug: "subhadra-yojana-odisha",
                  name: "SUBHADRA",
                  scope: "Odisha · Women",
                  benefit: "₹10,000 / year",
                },
                {
                  slug: "kalia-odisha",
                  name: "KALIA",
                  scope: "Odisha · Farmers",
                  benefit: "₹4,000 / year + Cover",
                },
                {
                  slug: "pm-vishwakarma",
                  name: "PM Vishwakarma",
                  scope: "Central · Artisans",
                  benefit: "₹15k Toolkit + 5% Loan",
                },
              ].map((feat) => (
                <div
                  key={feat.slug}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{feat.name}</div>
                    <div className="text-[10px] font-medium text-slate-500">{feat.scope}</div>
                    <div className="mt-1 text-[11px] font-semibold text-emerald-700">
                      {feat.benefit}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`test-scheme-${feat.slug}`}
                    onClick={() => setRuleLedgerState({ open: true, slug: feat.slug })}
                    className="w-full rounded-lg bg-[#059669] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#047857] dark:bg-[#10b981] dark:text-slate-950"
                  >
                    Test Eligibility
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3-Column Trust & Audited Sources + Life-Stage Intent Grid (Vertically Balanced) */}
          <div
            data-testid="quick-explore-grid"
            className="mt-5 grid items-stretch gap-4 md:grid-cols-3"
          >
            <div className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-2xs">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  Coverage &amp; Verification
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50/80 p-2">
                    <div className="text-base font-extrabold text-emerald-800">{coverage.statesCount}</div>
                    <div className="text-[10px] font-medium text-slate-600">States &amp; UTs</div>
                  </div>
                  <div className="rounded-xl bg-amber-50/90 p-2">
                    <div className="text-base font-extrabold text-amber-800">{coverage.schemesCount}+</div>
                    <div className="text-[10px] font-medium text-slate-600">Schemes</div>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-2">
                    <div className="text-base font-extrabold text-slate-800">23</div>
                    <div className="text-[10px] leading-tight font-medium text-slate-600">
                      Languages (22+EN)
                    </div>
                  </div>
                </div>

                <div
                  data-testid="recently-audited-sources"
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                    <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>Recently Audited Official Sources</span>
                  </div>
                  <div className="flex flex-col gap-1.5 text-[11px]">
                    {[
                      { file: "pm-vidyalaxmi.pdf", slug: "pm-vidyalaxmi" },
                      { file: "pmay-urban.pdf", slug: "pmay-urban" },
                      { file: "nsp-post-matric.pdf", slug: "nsp-post-matric-sc" },
                      { file: "pm-kisan.pdf", slug: "pm-kisan" },
                    ].map((src) => (
                      <button
                        key={src.slug}
                        type="button"
                        onClick={() => setRuleLedgerState({ open: true, slug: src.slug })}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        <span className="break-all">{src.file}</span>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Audited ✓
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                <span>{coverage.chunksCount} official PDF chunks audited</span>
                <button
                  type="button"
                  data-testid="inspect-rule-ledger-btn"
                  onClick={() => setRuleLedgerState({ open: true, slug: "pm-vidyalaxmi" })}
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 underline hover:text-emerald-800"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Inspect Rule Ledger
                </button>
              </div>
            </div>

            <div className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-2xs md:col-span-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-700">
                    <Sparkles className="h-4 w-4" />
                    Browse by Life Stage &amp; Intent (12 Categories)
                  </div>
                  <Link
                    href="/intermediary"
                    data-testid="workspace-csc-toggle"
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Users className="h-3.5 w-3.5" />
                    CSC / Helper Mode →
                  </Link>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {LIFE_STAGE_CHIPS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      data-testid={`life-stage-${chip.id}`}
                      onClick={() => handleLifeStageClick(chip)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                <span><strong>1.</strong> Describe, speak, or Quick Form</span>
                <span><strong>2.</strong> Deterministic rule audit + missing facts</span>
                <span><strong>3.</strong> Citizen Kit PDF checklist &amp; verified .gov.in link</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active consultation header bar */}
      {hasConversation && (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
            <Sparkles className="h-4 w-4 text-emerald-700" />
            <span>{t.activeConsultation}</span>
            {stateScope && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-emerald-800 ring-1 ring-emerald-200">
                Scope: {stateScope}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="open-household-btn"
              onClick={() => setHouseholdOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Users className="h-3.5 w-3.5 text-emerald-600" />
              Family Members
            </button>
            <button
              type="button"
              data-testid="open-what-if-btn"
              onClick={() => setWhatIfOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.whatIfBtn}
            </button>
            <button
              type="button"
              data-testid="open-master-doc-kit-btn"
              onClick={() => setMasterKitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Master Doc Kit
            </button>
            <button
              type="button"
              data-testid="open-print-summary-btn"
              onClick={() => setPrintSummaryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5 text-emerald-600" />
              Print Summary
            </button>
            <button
              type="button"
              data-testid="open-share-plan-btn"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5 text-emerald-600" />
              Share Plan
            </button>
            <button
              type="button"
              onClick={() => {
                setTurns([]);
                setConversationId(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {t.newChat}
            </button>
          </div>
        </section>
      )}

      {/* Interactive Extracted Profile Bar (editable pills, completeness meter, contradictions, DigiLocker docs) */}
      {hasConversation && (
        <section
          aria-live="polite"
          className="space-y-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-800">{t.citizenProfile}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                Profile {completenessPct}% complete
              </span>
              {missingCoreFields.length > 0 && (
                <span className="text-[11px] text-amber-800">
                  Missing:{" "}
                  {missingCoreFields.slice(0, 3).map((m, i) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => {
                        setInput(`My ${m.label.toLowerCase()} is `);
                        inputRef.current?.focus();
                      }}
                      className="mx-0.5 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-900 underline decoration-amber-400 hover:bg-amber-100"
                    >
                      ? {m.label}
                      {i < Math.min(2, missingCoreFields.length - 1) ? "" : ""}
                    </button>
                  ))}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const updated = importDigiLockerSampleDocs(checkedDocs);
                  setCheckedDocs(updated);
                  setReminderStatus("Imported verified Aadhaar, Income, Caste & Marksheets from DigiLocker checklist.");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-900 hover:bg-sky-100"
              >
                <CheckCircle2 className="h-3 w-3" />
                Connect DigiLocker Docs
              </button>
              <button
                type="button"
                onClick={() => setShowProfileEditor((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                {showProfileEditor ? "Hide Editor" : "Edit & Confirm"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {understoodEntries.map(([k, v]) => {
              const pill = formatProfilePill(k, v);
              return (
                <span
                  key={k}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[11px] font-medium text-emerald-950"
                >
                  <span>
                    {pill.label}: <strong>{pill.value}</strong>
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${k} from profile`}
                    onClick={() => void handleRemoveProfileKey(k)}
                    className="rounded-full p-0.5 text-emerald-700 hover:bg-emerald-200/70"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>

          {showProfileEditor && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-[11px] font-semibold text-slate-600">Quick Correct:</span>
              <button
                type="button"
                onClick={() => void reevaluateWithProfile({ ...profileSnapshot, verified: true })}
                className="rounded-lg bg-[#059669] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#047857]"
              >
                Confirm Understood Facts &amp; Refresh
              </button>
              <button
                type="button"
                onClick={() => setWhatIfOpen(true)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                Adjust Income / Category / Age Sliders
              </button>
            </div>
          )}

          {latestAssistantTurn?.profileWarnings && latestAssistantTurn.profileWarnings.length > 0 && (
            <div
              data-testid="profile-contradiction-warnings"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
            >
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                Please Clarify Profile Consistency:
              </div>
              <ul className="mt-1 space-y-0.5 text-[11px]">
                {latestAssistantTurn.profileWarnings.map((w) => (
                  <li key={`${w.code}-${w.field}`}>• {w.message}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="animate-pulse space-y-3 rounded-2xl border border-emerald-200 bg-white p-5">
          <div className="h-4 w-2/3 rounded bg-emerald-100" />
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="grid gap-3 pt-2 md:grid-cols-2">
            <div className="h-28 rounded-xl bg-slate-100" />
            <div className="h-28 rounded-xl bg-slate-100" />
          </div>
        </div>
      )}

      {/* Chat Conversation & Results Workspace */}
      {hasConversation && (
        <div className="space-y-4">
          {turns.map((turn) => {
            if (turn.role === "USER") {
              return (
                <div key={turn.id} className="flex justify-end">
                  <div className="max-w-2xl rounded-2xl rounded-br-sm bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-xs">
                    {turn.content}
                  </div>
                </div>
              );
            }

            const allEligibility = turn.eligibility || [];
            const availableCategories = Array.from(new Set(allEligibility.map((e) => e.category)));
            const categoryScoped = selectedIntentCategory
              ? allEligibility.filter((e) => e.category === selectedIntentCategory)
              : allEligibility;

            const eligibleSchemesRaw = categoryScoped.filter((e) => e.status === "ELIGIBLE");
            const needInfoSchemesRaw = categoryScoped.filter((e) => e.status === "NEED_INFO");
            const notEligibleSchemesRaw = categoryScoped.filter((e) => e.status === "NOT_ELIGIBLE");

            const breakdownMap: Record<string, SchemeBenefitBreakdown> = {};
            const breakdownValueMap: Record<string, number> = {};
            for (const b of turn.benefitStack?.schemeBreakdowns || []) {
              breakdownMap[b.slug] = b;
              breakdownValueMap[b.slug] =
                (b.annualCashInr || 0) +
                (b.oneTimeGrantInr || 0) +
                (b.estimatedInterestSavingsInr || 0) +
                (b.healthCoverInr || 0);
            }

            const activeTab: EligibilityTab =
              activeTabs[turn.id] || (eligibleSchemesRaw.length > 0 ? "ELIGIBLE" : "NEED_INFO");

            const rawTabSchemes =
              activeTab === "ELIGIBLE"
                ? eligibleSchemesRaw
                : activeTab === "NEED_INFO"
                ? needInfoSchemesRaw
                : notEligibleSchemesRaw;

            const visibleSchemes = sortEligibilityItems(
              rawTabSchemes.filter((item) => matchesDeadlineFilter(item.deadline, tabUrgencyFilter)),
              tabSortOrder,
              breakdownValueMap
            );

            return (
              <div
                key={turn.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-6"
              >
                {/* Concise Summary First + Top Listen Button + Feedback */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="prose prose-slate max-w-none flex-1 text-base leading-relaxed prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-strong:text-slate-900">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{turn.content}</ReactMarkdown>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="top-listen-btn"
                      onClick={() => speakText(turn.content)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      <Volume2 className="h-4 w-4 text-emerald-700" />
                      {t.listenBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => void submitFeedback(turn.id, turn.messageId, true)}
                      aria-label={t.helpfulYes}
                      className={`rounded-lg p-2 ${
                        turn.feedbackGiven === true
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50"
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void submitFeedback(turn.id, turn.messageId, false)}
                      aria-label={t.helpfulNo}
                      className={`rounded-lg p-2 ${
                        turn.feedbackGiven === false
                          ? "bg-rose-100 text-rose-700"
                          : "bg-slate-100 text-slate-600 hover:bg-rose-50"
                      }`}
                    >
                      <ThumbsDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Separated Benefit Stacker Banner (Cash / Grants / Loans+Slider / Health Limit) */}
                {turn.benefitStack && turn.benefitStack.eligibleCount > 0 && (
                  <BenefitStackerBanner stack={turn.benefitStack} />
                )}

                {/* Counterfactual Near-Miss Insights */}
                {turn.nearMisses && turn.nearMisses.length > 0 && (
                  <div
                    data-testid="near-miss-insights"
                    className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <TrendingUp className="h-4 w-4 text-amber-700" />
                        Almost Eligible (&ldquo;Near-Miss&rdquo; Threshold Insights)
                      </span>
                      <button
                        type="button"
                        onClick={() => setWhatIfOpen(true)}
                        className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100"
                      >
                        Test in What-If Simulator →
                      </button>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-amber-900">
                      {turn.nearMisses.slice(0, 3).map((nm) => (
                        <li key={`${nm.slug}-${nm.field}`}>
                          • <strong>{nm.schemeName}:</strong> {nm.gapSummary} —{" "}
                          <span className="italic">{nm.whatIfHint}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Batched Missing-Fields Collector + Quick Follow-Up */}
                {needInfoSchemesRaw.length > 0 && (
                  <BatchedFollowupCard
                    profile={profileSnapshot}
                    needInfoSchemes={needInfoSchemesRaw}
                    stateScope={stateScope}
                    onApplyBatch={handleBatchProfileApply}
                  />
                )}

                {turn.nextQuestion && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-950">
                    <div className="font-semibold">
                      {(FIELD_QUESTION_PROMPTS[lang]?.[turn.nextQuestion.field] ||
                        FIELD_QUESTION_PROMPTS.en?.[turn.nextQuestion.field] ||
                        `Confirm ${turn.nextQuestion.field.replaceAll("_", " ")}`)}{" "}
                      <span className="font-normal text-amber-800">
                        (unlocks {turn.nextQuestion.schemesUnlocked} {t.unlocksSchemes})
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(
                        QUICK_REPLY_CHIPS[lang]?.[turn.nextQuestion.field] ||
                        QUICK_REPLY_CHIPS.en?.[turn.nextQuestion.field] || [
                          {
                            label: "Answer now",
                            reply: `My ${turn.nextQuestion.field.replaceAll("_", " ")} is `,
                          },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            if (opt.reply.endsWith(" ")) {
                              setInput(opt.reply);
                              inputRef.current?.focus();
                            } else {
                              void sendMessage(opt.reply);
                            }
                          }}
                          className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Intent-Aware Category Filter + Status Tabs */}
                {allEligibility.length > 0 && (
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    {availableCategories.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-600">Intent Filter:</span>
                        <button
                          type="button"
                          onClick={() => setSelectedIntentCategory("")}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            selectedIntentCategory === ""
                              ? "bg-slate-800 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          All Matched ({allEligibility.length})
                        </button>
                        {availableCategories.slice(0, 8).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedIntentCategory(cat)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                              selectedIntentCategory === cat
                                ? "bg-emerald-700 text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-emerald-50"
                            }`}
                          >
                            {cat.replaceAll("_", " ")}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2 text-xs font-semibold">
                        <button
                          type="button"
                          data-testid={`tab-eligible-${turn.id}`}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "ELIGIBLE" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition ${
                            activeTab === "ELIGIBLE"
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.eligible}: {eligibleSchemesRaw.length}
                        </button>
                        <button
                          type="button"
                          data-testid={`tab-need-info-${turn.id}`}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "NEED_INFO" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition ${
                            activeTab === "NEED_INFO"
                              ? "bg-amber-600 text-white shadow-xs"
                              : "bg-amber-100 text-amber-900 hover:bg-amber-200"
                          }`}
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          {t.needInfo}: {needInfoSchemesRaw.length}
                        </button>
                        <button
                          type="button"
                          data-testid={`tab-not-eligible-${turn.id}`}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "NOT_ELIGIBLE" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition ${
                            activeTab === "NOT_ELIGIBLE"
                              ? "bg-slate-700 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t.notEligible}: {notEligibleSchemesRaw.length}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <label className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">
                          <ArrowUpDown className="h-3 w-3 text-emerald-600" />
                          <select
                            aria-label="Sort matched schemes"
                            value={tabSortOrder}
                            onChange={(e) => setTabSortOrder(e.target.value as SchemeSortOrder)}
                            className="bg-transparent outline-none"
                          >
                            <option value="best_match">Unified Match Rank</option>
                            <option value="highest_benefit">Highest Benefit</option>
                            <option value="soonest_deadline">Soonest Deadline</option>
                          </select>
                        </label>
                        <select
                          aria-label="Filter by deadline urgency"
                          value={tabUrgencyFilter}
                          onChange={(e) => setTabUrgencyFilter(e.target.value as DeadlineUrgencyFilter)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                        >
                          <option value="all">All Deadlines</option>
                          <option value="approaching">Approaching (≤ 30d)</option>
                          <option value="urgent_and_upcoming">Open / Upcoming</option>
                          <option value="rolling">Rolling / Open</option>
                          <option value="past">Past Deadline</option>
                        </select>
                      </div>
                    </div>

                    {/* Scheme Cards */}
                    {visibleSchemes.length === 0 ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                        No schemes in this tab match the active filter. Try another tab or clear filters.
                      </div>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2">
                        {visibleSchemes.slice(0, 10).map((item) => {
                          const title = item.name?.[lang] || item.name?.en || item.slug;
                          const benefitText = item.benefits?.[lang] || item.benefits?.en || "";
                          const br = breakdownMap[item.slug];
                          const isCompared = comparedSchemes.some((c) => c.schemeId === item.schemeId);
                          const shortlisted = isSchemeShortlisted(item.schemeId, shortlist);
                          const matchInfo = getMatchProgress(item);
                          const overflowKey = `${turn.id}-${item.schemeId}`;
                          const overflowOpen = openOverflowId === overflowKey;
                          const trackerVal = trackers[item.schemeId] || "NOT_STARTED";

                          return (
                            <article
                              key={item.schemeId}
                              data-testid={`scheme-card-${item.slug}`}
                              className="relative flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/40 p-4 shadow-2xs transition hover:border-emerald-300 hover:bg-white"
                            >
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {renderConfidenceBadge(item)}
                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                      {item.level}
                                      {item.state ? ` · ${item.state}` : " · All India"}
                                    </span>
                                    <DeadlineStatusBadge deadline={item.deadline} />
                                    {isOfficialGovDomain(item.applyUrl || item.sourceUrl) && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-200">
                                        <ShieldCheck className="h-3 w-3" />
                                        .gov.in
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakText(`${title}. ${benefitText}`)}
                                    aria-label={`Listen to ${title}`}
                                    title={`Read ${title} aloud`}
                                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div>
                                  <h3 className="text-base font-bold text-slate-900">{title}</h3>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                    <span className="capitalize">{item.category.replaceAll("_", " ")}</span>
                                    <span>·</span>
                                    <span title={matchInfo.detail}>{matchInfo.headline}</span>
                                    {item.lastVerified && (
                                      <span className="inline-flex items-center gap-1 text-emerald-700">
                                        <CalendarCheck2 className="h-3 w-3" />
                                        Verified {item.lastVerified}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                                    {benefitText}
                                  </p>
                                </div>

                                {br && (
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                    <span
                                      className={`rounded-md px-2 py-0.5 font-semibold ${
                                        br.excludedFromStack
                                          ? "bg-amber-100 text-amber-900"
                                          : "bg-emerald-100 text-emerald-900"
                                      }`}
                                    >
                                      {br.excludedFromStack
                                        ? `Mutual-Exclusive (${br.displayValue})`
                                        : `Est. Benefit: ${br.displayValue}`}
                                    </span>
                                  </div>
                                )}

                                {/* Inline Rule Check Summary (✓ / ✗ / ?) */}
                                {item.ruleTrace && item.ruleTrace.length > 0 && (
                                  <div className="space-y-1 rounded-xl border border-slate-200/80 bg-white p-2.5 text-[11px]">
                                    {item.ruleTrace.slice(0, 4).map((chk, idx) => (
                                      <div key={`${chk.field}-${idx}`} className="flex items-start gap-1.5">
                                        <span
                                          className={`font-bold ${
                                            chk.status === "TRUE"
                                              ? "text-emerald-700"
                                              : chk.status === "FALSE"
                                              ? "text-rose-700"
                                              : "text-amber-700"
                                          }`}
                                        >
                                          {chk.status === "TRUE" ? "✓" : chk.status === "FALSE" ? "✗" : "?"}
                                        </span>
                                        <span className="text-slate-700">{chk.summary}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <DocumentReadinessWidget
                                  schemeId={item.schemeId}
                                  requiredDocs={item.documentsRequired}
                                  checkedDocs={checkedDocs}
                                  onToggleDoc={handleToggleDoc}
                                  compact
                                />
                              </div>

                              {/* Clean Card Footer: Primary CTA + Shortlist + Tracker + ⋯ Overflow */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    data-testid={`action-plan-btn-${item.slug}`}
                                    onClick={() =>
                                      setActionPlanState({ scheme: item, breakdown: br || null })
                                    }
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
                                  >
                                    <ClipboardList className="h-3.5 w-3.5" />
                                    Start action plan
                                  </button>
                                  <button
                                    type="button"
                                    data-testid={`shortlist-btn-${item.slug}`}
                                    onClick={() => handleToggleShortlist(item, br?.displayValue)}
                                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${
                                      shortlisted
                                        ? "bg-amber-100 text-amber-900 ring-amber-300"
                                        : "bg-white text-slate-700 ring-slate-200 hover:bg-amber-50"
                                    }`}
                                  >
                                    <Bookmark className="h-3.5 w-3.5" />
                                    {shortlisted ? "Shortlisted ✓" : "Shortlist"}
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <select
                                    aria-label={`Application status tracker for ${title}`}
                                    value={trackerVal}
                                    onChange={(e) =>
                                      void handleTrackerChange(item.schemeId, e.target.value as AppTrackerStatus)
                                    }
                                    className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                                  >
                                    {TRACKER_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>

                                  <div className="relative">
                                    <button
                                      type="button"
                                      data-testid={`overflow-btn-${item.slug}`}
                                      aria-label={`More actions for ${title}`}
                                      aria-expanded={overflowOpen}
                                      onClick={() =>
                                        setOpenOverflowId(overflowOpen ? null : overflowKey)
                                      }
                                      className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:bg-slate-100"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                    {overflowOpen && (
                                      <div className="absolute bottom-10 right-0 z-30 w-52 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 text-xs shadow-xl">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenOverflowId(null);
                                            setRuleProofState({
                                              scheme: item,
                                              sources: turn.sources || [],
                                              breakdown: br || null,
                                            });
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                                        >
                                          <FileSearch className="h-3.5 w-3.5 text-emerald-600" />
                                          {t.viewRuleProof}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenOverflowId(null);
                                            handleToggleCompare(item, br?.displayValue);
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                                        >
                                          <Columns3 className="h-3.5 w-3.5 text-emerald-600" />
                                          {isCompared ? "Remove from Compare" : "Compare Side-by-Side"}
                                        </button>
                                        <a
                                          href={checklistPdfUrl(item.schemeId, checkedDocs, lang)}
                                          target="_blank"
                                          rel="noreferrer"
                                          onClick={() => setOpenOverflowId(null)}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-emerald-50"
                                        >
                                          <FileDown className="h-3.5 w-3.5 text-emerald-600" />
                                          {t.pdfBtn}
                                        </a>
                                        <a
                                          href={deadlineIcsUrl(item.schemeId)}
                                          download
                                          onClick={() => setOpenOverflowId(null)}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-emerald-50"
                                        >
                                          <CalendarPlus className="h-3.5 w-3.5 text-emerald-600" />
                                          Download Deadline (.ics)
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenOverflowId(null);
                                            setOfficeCategory({ category: item.category, title });
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                                        >
                                          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                                          {t.officeBtn}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenOverflowId(null);
                                            void handleQuickRemind(item.schemeId, title);
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-amber-800 hover:bg-amber-50"
                                        >
                                          <Bell className="h-3.5 w-3.5" />
                                          {t.remindBtn}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenOverflowId(null);
                                            setReportTarget(item);
                                          }}
                                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-rose-700 hover:bg-rose-50"
                                        >
                                          <AlertOctagon className="h-3.5 w-3.5" />
                                          Report an Error
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Verdict-Tied Official Sources */}
                {turn.sources && turn.sources.length > 0 && (
                  <div
                    data-testid="official-sources-block"
                    className="space-y-2 border-t border-slate-100 pt-3 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-700">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{t.citations} (Tied to Matched Schemes)</span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {turn.sources.map((src, idx) => {
                        const schemeTitle =
                          src.scheme_name?.[lang] || src.scheme_name?.en || src.slug || src.source_file;
                        return (
                          <div
                            key={`${src.source_file}-${idx}`}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-[11px]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-slate-800">
                              <span>{schemeTitle}</span>
                              {src.verdict_status && (
                                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-emerald-800 ring-1 ring-emerald-200">
                                  {src.verdict_status}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-slate-600">
                              {src.source_file} · Page {src.page ?? "?"}
                              {src.section ? ` · ${src.section}` : ""}
                            </div>
                            {src.source_url && (
                              <a
                                href={src.source_url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-block font-semibold text-emerald-700 underline"
                              >
                                Verify Official Circular ↗
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {voiceNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          {voiceNotice}
        </div>
      )}

      {reminderStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {reminderStatus}
        </div>
      )}

      {hasConversation && error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {hasConversation && renderChatInputForm(true)}

      <NearestOfficeDrawer
        category={officeCategory?.category || null}
        schemeTitle={officeCategory?.title}
        onClose={() => setOfficeCategory(null)}
      />

      <ActionPlanDrawer
        scheme={actionPlanState?.scheme || null}
        lang={lang}
        checkedDocs={checkedDocs}
        benefitBreakdown={actionPlanState?.breakdown || null}
        onToggleDoc={handleToggleDoc}
        onAnswerMissingField={(field) => {
          setInput(`My ${field.replaceAll("_", " ")} is `);
          inputRef.current?.focus();
        }}
        onOpenWhatIf={() => setWhatIfOpen(true)}
        onOpenNearestOffice={(category, title) => setOfficeCategory({ category, title })}
        onScheduleReminder={handleQuickRemind}
        onClose={() => setActionPlanState(null)}
      />

      <MasterDocumentKitDrawer
        open={masterKitOpen}
        lang={lang}
        eligibleSchemes={(latestAssistantTurn?.eligibility || []).filter((e) => e.status === "ELIGIBLE")}
        needInfoSchemes={(latestAssistantTurn?.eligibility || []).filter((e) => e.status === "NEED_INFO")}
        checkedDocs={checkedDocs}
        onToggleDoc={handleToggleDoc}
        onClose={() => setMasterKitOpen(false)}
      />

      <PrintSummaryModal
        open={printSummaryOpen}
        lang={lang}
        stateScope={stateScope}
        profile={profileSnapshot}
        eligibility={latestAssistantTurn?.eligibility || []}
        benefitStack={latestAssistantTurn?.benefitStack || null}
        sources={latestAssistantTurn?.sources || []}
        checkedDocs={checkedDocs}
        onClose={() => setPrintSummaryOpen(false)}
      />

      <RuleProofDrawer
        scheme={ruleProofState?.scheme || null}
        lang={lang}
        chatSources={ruleProofState?.sources || []}
        benefitBreakdown={ruleProofState?.breakdown || null}
        checkedDocs={checkedDocs}
        onToggleDoc={handleToggleDoc}
        onReportError={(scheme) => {
          setRuleProofState(null);
          setReportTarget(scheme);
        }}
        onClose={() => setRuleProofState(null)}
      />

      <RuleLedgerModal
        open={ruleLedgerState.open}
        initialSlug={ruleLedgerState.slug}
        lang={lang}
        profile={profileSnapshot}
        onRunEligibilityCheck={(schemeName) => {
          const query = stateScope
            ? `Am I eligible for ${schemeName} in ${stateScope}? Please check my eligibility.`
            : `Am I eligible for ${schemeName}? Please check my eligibility.`;
          void sendMessage(query);
        }}
        onClose={() => setRuleLedgerState({ open: false, slug: null })}
      />

      <CategorySchemesDrawer
        category={activeCategoryDrawer}
        stateScope={stateScope}
        lang={lang}
        checkedDocs={checkedDocs}
        onCheckEligibility={(queryText) => {
          setActiveCategoryDrawer(null);
          void sendMessage(queryText);
        }}
        onInspectRule={(slug) => {
          setActiveCategoryDrawer(null);
          setRuleLedgerState({ open: true, slug });
        }}
        onClose={() => setActiveCategoryDrawer(null)}
      />

      <ReportIssueModal
        open={Boolean(reportTarget)}
        schemeSlug={reportTarget?.slug || ""}
        schemeTitle={reportTarget?.name?.[lang] || reportTarget?.name?.en || reportTarget?.slug || ""}
        onClose={() => setReportTarget(null)}
      />

      <HouseholdDrawer
        open={householdOpen}
        authenticated={Boolean(user)}
        sharedProfile={profileSnapshot}
        onSelectResult={(memberLabel, evalData) => {
          setTurns((prev) => [
            ...prev,
            {
              id: `household-${Date.now()}`,
              role: "ASSISTANT",
              content: `**Household Check (${memberLabel}):** ${
                evalData.results.filter((r) => r.status === "ELIGIBLE").length
              } confirmed schemes, ${
                evalData.results.filter((r) => r.status === "NEED_INFO").length
              } need info.`,
              eligibility: evalData.results,
              benefitStack: evalData.benefitStack,
              nearMisses: evalData.nearMisses || [],
              profileWarnings: evalData.profileWarnings || [],
              sources: [],
            },
          ]);
        }}
        onClose={() => setHouseholdOpen(false)}
      />

      <SharePlanModal
        open={shareOpen}
        lang={lang}
        profile={profileSnapshot}
        eligible={(latestAssistantTurn?.eligibility || []).filter((e) => e.status === "ELIGIBLE")}
        benefitStack={latestAssistantTurn?.benefitStack || null}
        checkedDocs={checkedDocs}
        onClose={() => setShareOpen(false)}
      />

      <SchemeComparisonBarAndModal
        selectedSchemes={comparedSchemes}
        checkedDocs={checkedDocs}
        lang={lang}
        onRemoveScheme={(id) =>
          setComparedSchemes((prev) => prev.filter((x) => x.schemeId !== id))
        }
        onClearAll={() => setComparedSchemes([])}
      />

      <WhatIfDrawer
        open={whatIfOpen}
        lang={lang}
        initialProfile={profileSnapshot}
        baselineEligibleCount={baselineEligibleCount}
        baselineAnnualCashInr={baselineAnnualCashInr}
        isAuthenticated={Boolean(user)}
        onClose={() => setWhatIfOpen(false)}
        onViewRuleProof={(scheme, breakdown) =>
          setRuleProofState({
            scheme,
            sources: latestAssistantTurn?.sources || [],
            breakdown: breakdown || null,
          })
        }
        onProfileSaved={(savedProfile, evalData) => {
          setProfileSnapshot(savedProfile);
          if (typeof savedProfile.state === "string") {
            setStateScope(savedProfile.state);
          }
          if (latestAssistantTurn) {
            setTurns((prev) =>
              prev.map((turn) =>
                turn.id === latestAssistantTurn.id
                  ? {
                      ...turn,
                      eligibility: evalData.results,
                      benefitStack: evalData.benefitStack,
                      profileWarnings: evalData.profileWarnings || [],
                      nearMisses: evalData.nearMisses || [],
                      nextQuestion:
                        evalData.nextQuestion?.field && evalData.nextQuestion?.schemesUnlocked
                          ? {
                              field: evalData.nextQuestion.field,
                              schemesUnlocked: evalData.nextQuestion.schemesUnlocked,
                            }
                          : null,
                    }
                  : turn
              )
            );
          }
        }}
      />
    </div>
  );
}
