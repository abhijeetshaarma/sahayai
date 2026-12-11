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
  TransparencyReport,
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
  FileDown,
  FileSearch,
  HelpCircle,
  Layers,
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
  ChevronDown,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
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
import { BrowseCategoriesModal } from "@/components/BrowseCategoriesModal";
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

type EligibilityTab = "ELIGIBLE" | "NEED_INFO" | "NOT_ELIGIBLE" | "ALL";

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
    schemesCount: 135,
    chunksCount: 136,
    statesCount: 36,
  });
  const [transparency, setTransparency] = useState<TransparencyReport | null>(null);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);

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
  const [browseCategoriesOpen, setBrowseCategoriesOpen] = useState(false);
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
      apiFetch<TransparencyReport>("/api/transparency"),
    ]).then(([healthRes, statesRes, trRes]) => {
      if (trRes.status === "fulfilled") {
        setTransparency(trRes.value);
      }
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
      label: t.sample1,
      query:
        lang === "en"
          ? "I am a college student with Rs 1.5 lakh family income looking for scholarships."
          : t.sample1,
    },
    {
      id: "sample-farmer",
      label: t.sample2,
      query:
        lang === "en"
          ? "I am a farmer in Odisha with 2 acres land and Rs 1.2 lakh family income."
          : t.sample2,
    },
    {
      id: "sample-woman",
      label: t.sample3,
      query:
        lang === "en"
          ? "I am a woman aged 32 in Maharashtra with Rs 1.8 lakh family income."
          : t.sample3,
    },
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
          Confirmed Eligible
        </span>
      );
    }
    if (conf === "LIKELY") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-900">
          <Sparkles className="h-3.5 w-3.5 text-teal-700" />
          Almost Eligible · Verify 1 field
        </span>
      );
    }
    if (conf === "NEEDS_INFO") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
          <HelpCircle className="h-3.5 w-3.5 text-amber-700" />
          Needs More Info
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
        <XCircle className="h-3.5 w-3.5 text-slate-600" />
        Not Eligible
      </span>
    );
  };

  const renderChatInputForm = (compact: boolean) => (
    <div className={compact ? "sticky bottom-14 z-20 -mx-2 bg-[var(--bg-canvas)]/95 px-2 pb-2 pt-2 backdrop-blur-sm md:bottom-0" : ""}>
      <form
        data-testid="search-bar-form"
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className={`flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white shadow-sm transition focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-400/70 sm:flex-row sm:items-center ${
          compact ? "p-2.5 shadow-md" : "p-3 shadow-md ring-1 ring-emerald-100 dark:ring-slate-700"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 sm:border-r sm:border-slate-200 sm:pr-2 dark:sm:border-slate-700">
          <button
            type="button"
            data-testid="voice-input-btn"
            onClick={startVoiceInput}
            title={listening ? t.voiceStop : `${t.voiceStart} (${langMeta.nativeName})`}
            aria-label="Speak your situation using microphone"
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              listening
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{listening ? t.voiceStop : t.voiceStart}</span>
          </button>

          <span className="hidden h-6 w-px bg-slate-200 sm:inline-block dark:bg-slate-700" aria-hidden="true" />

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs focus-within:ring-2 focus-within:ring-emerald-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <select
              aria-label="Filter schemes by Indian State or Union Territory"
              data-testid="state-scope-selector"
              value={stateScope}
              onChange={(e) => handleStateScopeChange(e.target.value)}
              className="max-w-[130px] bg-transparent text-xs font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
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
          className="min-h-[44px] flex-1 bg-transparent px-2.5 text-base text-slate-900 outline-none placeholder:text-sm placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-emerald-400 dark:text-slate-100 dark:placeholder:text-slate-300"
        />

        <button
          type="submit"
          data-testid="send-chat-btn"
          disabled={loading || !input.trim()}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 ${
            loading || !input.trim()
              ? "cursor-not-allowed border border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
              : "bg-[#059669] text-white shadow-xs hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#020617] dark:hover:bg-[#34d399]"
          }`}
        >
          <Send className="h-4 w-4" />
          {t.send}
        </button>
      </form>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <button
          type="button"
          data-testid="quick-form-toggle-btn"
          aria-expanded={quickFormOpen}
          onClick={() => setQuickFormOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline dark:text-emerald-300"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>
            {quickFormOpen ? "Hide Quick Form" : "Prefer a guided form? Open Quick Form"}
          </span>
        </button>
      </div>

      {quickFormOpen && (
        <div
          data-testid="quick-form-panel"
          className="mt-2 rounded-2xl border border-emerald-200 bg-white p-4 text-xs shadow-lg"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">
              Guided 5-Field Quick Form (Deterministic Rule Check)
            </span>
            <span className="text-[11px] text-slate-500">
              Scope: {stateScope || "All India"} (synced with State/UT bar above)
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-5">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Age</span>
              <input
                type="number"
                min={1}
                max={110}
                value={qfAge}
                onChange={(e) => setQfAge(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Gender</span>
              <select
                value={qfGender}
                onChange={(e) => setQfGender(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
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

  const activeStateCoverage = stateScope && transparency?.stateCoverage?.find((s) => s.state === stateScope);

  return (
    <div className="space-y-4 pb-36">
      {/* Compact Hero where Chat Input IS the Hero (collapsed on active chat) */}
      {!hasConversation && (
        <section
          data-testid="hero-banner"
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 p-6 shadow-xs sm:p-8"
        >
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {t.heroTitle}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t.heroSub}
            </p>
          </div>

          <div className="mt-5">{renderChatInputForm(false)}</div>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Starter prompt chips — crisp 3-column horizontal row */}
          <div
            data-testid="starter-chips-row"
            className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-3"
          >
            {samplePrompts.map((s) => (
              <button
                key={s.id}
                type="button"
                data-testid={s.id}
                onClick={() => void sendMessage(s.query)}
                className="flex h-full items-center justify-center rounded-xl border border-emerald-200 bg-white px-3 py-2 text-center text-xs font-medium text-emerald-900 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Low-Profile Summary Bar */}
          <div
            data-testid="landing-summary-bar"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 text-xs shadow-2xs"
          >
            <div className="space-y-0.5 font-medium text-slate-700">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>{coverage.statesCount}</strong> States &amp; UTs ·{" "}
                  <strong>{coverage.schemesCount}</strong> Schemes · <strong>23</strong> Languages ·{" "}
                  <strong>{coverage.chunksCount}</strong> Audited PDFs
                  {activeStateCoverage && (
                    <span className="ml-1.5 font-semibold text-emerald-800">
                      ({stateScope}: {activeStateCoverage.stateSchemes} state + {activeStateCoverage.centralSchemes} central = {activeStateCoverage.totalAccessible} accessible)
                    </span>
                  )}
                </span>
              </div>
              <p className="pl-6 text-[11px] text-slate-500">
                Verified catalog updated 2026-12-12; India’s broader central &amp; state welfare landscape spans thousands of schemes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="browse-categories-btn"
                onClick={() => setBrowseCategoriesOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Layers className="h-3.5 w-3.5 text-emerald-600" />
                Browse 12 Categories
              </button>
              <button
                type="button"
                data-testid="inspect-rule-ledger-btn"
                onClick={() => setRuleLedgerState({ open: true, slug: "pm-vidyalaxmi" })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Scale className="h-3.5 w-3.5" />
                Inspect Rule Ledger
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
            <span>Privacy-first DPDP Guest Mode</span>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/offices" className="font-medium text-emerald-700 hover:underline">
                Nearest CSC &amp; Offices
              </Link>
              <Link href="/intermediary" className="font-medium text-emerald-700 hover:underline">
                CSC / Helper Mode
              </Link>
              <Link href="/how-we-decided" className="font-medium text-emerald-700 hover:underline">
                DPDP &amp; Accuracy Report
              </Link>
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
              data-testid="open-what-if-btn"
              onClick={() => setWhatIfOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.whatIfBtn}
            </button>
            <button
              type="button"
              data-testid="active-inspect-rule-ledger-btn"
              onClick={() => setRuleLedgerState({ open: true, slug: "pm-vidyalaxmi" })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Scale className="h-3.5 w-3.5 text-emerald-600" />
              Rule Ledger
            </button>
            <div className="relative">
              <button
                type="button"
                data-testid="more-tools-btn"
                aria-expanded={moreToolsOpen}
                onClick={() => setMoreToolsOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <span>More Tools</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>
              {moreToolsOpen && (
                <div
                  data-testid="more-tools-menu"
                  className="absolute right-0 top-10 z-30 w-48 space-y-1 rounded-xl border border-slate-200 bg-white p-1.5 text-xs shadow-xl"
                >
                  <button
                    type="button"
                    data-testid="open-household-btn"
                    onClick={() => {
                      setMoreToolsOpen(false);
                      setHouseholdOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                  >
                    <Users className="h-3.5 w-3.5 text-emerald-600" />
                    Family Members
                  </button>
                  <button
                    type="button"
                    data-testid="open-master-doc-kit-btn"
                    onClick={() => {
                      setMoreToolsOpen(false);
                      setMasterKitOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-amber-900 hover:bg-amber-50"
                  >
                    <PackageCheck className="h-3.5 w-3.5 text-amber-700" />
                    Master Doc Kit
                  </button>
                  <button
                    type="button"
                    data-testid="open-print-summary-btn"
                    onClick={() => {
                      setMoreToolsOpen(false);
                      setPrintSummaryOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                  >
                    <Printer className="h-3.5 w-3.5 text-emerald-600" />
                    Print Summary
                  </button>
                  <button
                    type="button"
                    data-testid="open-share-plan-btn"
                    onClick={() => {
                      setMoreToolsOpen(false);
                      setShareOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-emerald-50"
                  >
                    <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                    Share Plan
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              data-testid="new-chat-btn"
              onClick={() => {
                setMoreToolsOpen(false);
                setTurns([]);
                setConversationId(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-400"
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
              activeTab === "ALL"
                ? [...eligibleSchemesRaw, ...needInfoSchemesRaw, ...notEligibleSchemesRaw]
                : activeTab === "ELIGIBLE"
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

                {/* Single Unified Missing-Details & Quick-Unlock Card */}
                {(needInfoSchemesRaw.length > 0 || turn.nextQuestion) && (
                  <BatchedFollowupCard
                    profile={profileSnapshot}
                    needInfoSchemes={needInfoSchemesRaw}
                    stateScope={stateScope}
                    onApplyBatch={handleBatchProfileApply}
                    nextQuestion={turn.nextQuestion}
                    quickQuestionPrompt={
                      turn.nextQuestion
                        ? FIELD_QUESTION_PROMPTS[lang]?.[turn.nextQuestion.field] ||
                          FIELD_QUESTION_PROMPTS.en?.[turn.nextQuestion.field] ||
                          `Quick tap (${turn.nextQuestion.field.replaceAll("_", " ")}):`
                        : undefined
                    }
                    quickReplyChips={
                      turn.nextQuestion
                        ? QUICK_REPLY_CHIPS[lang]?.[turn.nextQuestion.field] ||
                          QUICK_REPLY_CHIPS.en?.[turn.nextQuestion.field] || [
                            {
                              label: "Answer now",
                              reply: `My ${turn.nextQuestion.field.replaceAll("_", " ")} is `,
                            },
                          ]
                        : undefined
                    }
                    onQuickReply={(reply) => {
                      if (reply.endsWith(" ")) {
                        setInput(reply);
                        inputRef.current?.focus();
                      } else {
                        void sendMessage(reply);
                      }
                    }}
                  />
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
                          aria-pressed={activeTab === "ELIGIBLE"}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "ELIGIBLE" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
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
                          aria-pressed={activeTab === "NEED_INFO"}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "NEED_INFO" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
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
                          aria-pressed={activeTab === "NOT_ELIGIBLE"}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "NOT_ELIGIBLE" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            activeTab === "NOT_ELIGIBLE"
                              ? "bg-slate-700 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t.notEligible}: {notEligibleSchemesRaw.length}
                        </button>
                        <button
                          type="button"
                          data-testid={`tab-all-${turn.id}`}
                          aria-pressed={activeTab === "ALL"}
                          onClick={() => setActiveTabs((p) => ({ ...p, [turn.id]: "ALL" }))}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            activeTab === "ALL"
                              ? "bg-slate-900 text-white shadow-xs dark:bg-slate-100 dark:text-slate-950"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          All: {categoryScoped.length}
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
                                  <h3>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActionPlanState({ scheme: item, breakdown: br || null })
                                      }
                                      className="text-left text-base font-bold text-slate-900 hover:text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-400"
                                    >
                                      {title}
                                    </button>
                                  </h3>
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
                                  <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white p-2.5 text-[11px]">
                                    {item.ruleTrace.slice(0, 4).map((chk, idx) => (
                                      <div key={`${chk.field}-${idx}`} className="flex items-start gap-1.5">
                                        <span
                                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                            chk.status === "TRUE"
                                              ? "bg-emerald-50 text-emerald-800"
                                              : chk.status === "FALSE"
                                              ? "bg-rose-50 text-rose-800"
                                              : "bg-amber-50 text-amber-800"
                                          }`}
                                        >
                                          {chk.status === "TRUE"
                                            ? "TRUE ✅"
                                            : chk.status === "FALSE"
                                            ? "FALSE ❌"
                                            : "UNKNOWN ⚠️"}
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
                                    How &amp; Docs Guide
                                  </button>
                                  <button
                                    type="button"
                                    data-testid={`view-rule-proof-${item.slug}`}
                                    onClick={() =>
                                      setRuleProofState({
                                        scheme: item,
                                        sources: turn.sources || [],
                                        breakdown: br || null,
                                      })
                                    }
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 focus-visible:ring-2 focus-visible:ring-emerald-400"
                                  >
                                    <FileSearch className="h-3.5 w-3.5 text-emerald-600" />
                                    Rule Proof
                                  </button>
                                  <button
                                    type="button"
                                    data-testid={`shortlist-btn-${item.slug}`}
                                    onClick={() => handleToggleShortlist(item, br?.displayValue)}
                                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition focus-visible:ring-2 focus-visible:ring-emerald-400 ${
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

      <BrowseCategoriesModal
        open={browseCategoriesOpen}
        categories={LIFE_STAGE_CHIPS.map((c) => ({
          id: c.id,
          categoryFilter: c.categoryFilter,
          label: c.label,
          defaultQuery: c.queryTemplate(stateScope),
        }))}
        stateScope={stateScope}
        lang={lang}
        onSelectCategory={(cat) => {
          setBrowseCategoriesOpen(false);
          setSelectedIntentCategory(cat.categoryFilter);
          setActiveCategoryDrawer(cat);
        }}
        onCheckEligibility={(queryText) => {
          setBrowseCategoriesOpen(false);
          void sendMessage(queryText);
        }}
        onInspectRule={(slug) => {
          setBrowseCategoriesOpen(false);
          setRuleLedgerState({ open: true, slug });
        }}
        onClose={() => setBrowseCategoriesOpen(false)}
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
