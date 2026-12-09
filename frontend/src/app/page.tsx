"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/context/AuthContext";
import {
  BenefitStackSummary,
  ChatResponse,
  ChatSource,
  EligibilityItem,
  SchemeBenefitBreakdown,
  apiFetch,
  checklistPdfUrl,
} from "@/lib/api";
import { FIELD_QUESTION_PROMPTS, QUICK_REPLY_CHIPS, getUiText } from "@/lib/i18n";
import { getLanguageMeta } from "@/lib/languages";
import { INDIA_STATES_AND_UTS } from "@/lib/states";
import {
  ArrowUpDown,
  Bell,
  Bookmark,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Coins,
  Columns3,
  FileDown,
  FileSearch,
  Globe,
  HelpCircle,
  MapPin,
  MessageSquarePlus,
  Mic,
  MicOff,
  PackageCheck,
  Printer,
  Scale,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Volume2,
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
import {
  CHECKED_DOCS_EVENT,
  COMPARE_ADD_EVENT,
  ComparableScheme,
  DeadlineUrgencyFilter,
  OPEN_SHORTLIST_EVENT,
  SHORTLIST_EVENT,
  SavedShortlistItem,
  SchemeSortOrder,
  formatProfilePill,
  fromEligibilityItem,
  getMatchProgress,
  isSchemeShortlisted,
  loadCheckedDocuments,
  loadShortlist,
  matchesDeadlineFilter,
  pushShortlistToggleToServer,
  saveCheckedDocuments,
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
  messageId?: string;
  sources?: ChatSource[];
  eligibility?: EligibilityItem[];
  nextQuestion?: { field: string; schemesUnlocked: number } | null;
  benefitStack?: BenefitStackSummary | null;
  feedbackGiven?: boolean | null;
}

interface LifeStageCategoryChip {
  id: string;
  label: string;
  queryTemplate: (state: string) => string;
}

const LIFE_STAGE_CHIPS: LifeStageCategoryChip[] = [
  {
    id: "student",
    label: "Students & Scholarships",
    queryTemplate: (state) =>
      state
        ? `I am a college student in ${state} with Rs 1.5 lakh annual family income looking for scholarships.`
        : "I am a college student with Rs 1.5 lakh annual family income looking for scholarships.",
  },
  {
    id: "farmer",
    label: "Farmers & Agriculture",
    queryTemplate: (state) =>
      state
        ? `I am a farmer in ${state} with 2 acres of land and Rs 1.2 lakh income.`
        : "I am a farmer with 2 acres of land and Rs 1.2 lakh annual income.",
  },
  {
    id: "women",
    label: "Women & Child Welfare",
    queryTemplate: (state) =>
      state
        ? `I am a woman aged 32 in ${state} with Rs 1.8 lakh annual income.`
        : "I am a woman aged 32 in Maharashtra with Rs 1.8 lakh annual income.",
  },
  {
    id: "housing",
    label: "Housing & MSME Loans",
    queryTemplate: (state) =>
      state
        ? `I live in ${state} in an urban area with Rs 3 lakh income and no pucca house.`
        : "I live in an urban area with Rs 3 lakh annual income, no pucca house, looking for housing and business schemes.",
  },
  {
    id: "senior",
    label: "Senior Citizens & Health",
    queryTemplate: (state) =>
      state
        ? `I am a senior citizen aged 65 in ${state} with Rs 1 lakh annual income.`
        : "I am a senior citizen aged 65 with Rs 1 lakh annual income looking for pension and health cover.",
  },
];

export default function ChatPage() {
  const { user, lang, ready } = useAuth();
  const t = getUiText(lang);
  const langMeta = getLanguageMeta(lang);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [activeTabs, setActiveTabs] = useState<Record<string, EligibilityTab>>({});
  const [input, setInput] = useState("");
  const [stateScope, setStateScope] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [officeCategory, setOfficeCategory] = useState<{ category: string; title: string } | null>(null);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [profileSnapshot, setProfileSnapshot] = useState<Record<string, unknown>>({});

  // Coverage strip live metrics
  const [coverage, setCoverage] = useState<{ schemesCount: number; statesCount: number; chunksCount: number }>({
    schemesCount: 77,
    statesCount: 36,
    chunksCount: 78,
  });

  // Rule Audit Trail drawer + What-If drawer state
  const [ruleProofState, setRuleProofState] = useState<{
    scheme: EligibilityItem;
    sources: ChatSource[];
    breakdown: SchemeBenefitBreakdown | null;
  } | null>(null);
  const [whatIfOpen, setWhatIfOpen] = useState(false);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [comparedSchemes, setComparedSchemes] = useState<ComparableScheme[]>([]);
  const [actionPlanState, setActionPlanState] = useState<{
    scheme: EligibilityItem;
    breakdown: SchemeBenefitBreakdown | null;
  } | null>(null);
  const [printSummaryOpen, setPrintSummaryOpen] = useState(false);
  const [masterKitOpen, setMasterKitOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<SchemeSortOrder>("best_match");
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineUrgencyFilter>("all");
  const [expandedTurns, setExpandedTurns] = useState<Record<string, boolean>>({});
  const [shortlist, setShortlist] = useState<SavedShortlistItem[]>([]);

  const hasConversation = turns.length > 0;

  useEffect(() => {
    setCheckedDocs(loadCheckedDocuments());
    setShortlist(loadShortlist());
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
    });
    return () => {
      window.removeEventListener(CHECKED_DOCS_EVENT, syncDocs);
      window.removeEventListener(SHORTLIST_EVENT, syncShortlist);
      window.removeEventListener(COMPARE_ADD_EVENT, onAddCompare);
    };
  }, []);

  const handleToggleDoc = (docLabel: string, currentlyChecked: boolean) => {
    const updated = toggleDocumentChecked(docLabel, currentlyChecked, checkedDocs);
    setCheckedDocs(updated);
    saveCheckedDocuments(updated);
  };

  const handleToggleShortlist = (item: EligibilityItem, benefitDisplay?: string) => {
    const { next, added } = toggleShortlistScheme(
      fromEligibilityItem(item, benefitDisplay),
      shortlist
    );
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

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    setError(null);

    if (!user) {
      setError(t.signInPrompt);
      return;
    }

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: "USER",
      content,
    };
    setTurns((prev) => [...prev, userTurn]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<ChatResponse>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          conversationId,
          message: content,
          lang,
          state: stateScope || undefined,
        }),
      });
      setConversationId(res.conversationId);
      const nextProf = res.profile || {};
      setProfileSnapshot(nextProf);
      if (typeof nextProf.state === "string" && nextProf.state) {
        setStateScope(nextProf.state);
      }
      const eligibleCount = (res.eligibility || []).filter((e) => e.status === "ELIGIBLE").length;
      setActiveTabs((prev) => ({
        ...prev,
        [res.messageId]: eligibleCount > 0 ? "ELIGIBLE" : "NEED_INFO",
      }));
      setTurns((prev) => [
        ...prev,
        {
          id: res.messageId,
          role: "ASSISTANT",
          content: res.answer,
          messageId: res.messageId,
          sources: res.sources,
          eligibility: res.eligibility,
          nextQuestion: res.nextQuestion,
          benefitStack: res.benefitStack ?? null,
          feedbackGiven: null,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setLoading(false);
    }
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
    const query = chip.queryTemplate(stateScope);
    if (user) {
      void sendMessage(query);
    } else {
      setInput(query);
      inputRef.current?.focus();
    }
  };

  const submitFeedback = async (messageId: string, helpful: boolean) => {
    try {
      await apiFetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify({ messageId, helpful }),
      });
      setTurns((prev) =>
        prev.map((turn) =>
          turn.messageId === messageId ? { ...turn, feedbackGiven: helpful } : turn
        )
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
        `${langMeta.englishName} (${targetLocale}) TTS voice is not installed in this browser; playing with default fallback voice.`
      );
    }
    window.speechSynthesis.speak(utter);
  };

  const handleQuickRemind = async (schemeId: string, title: string) => {
    setReminderStatus(null);
    try {
      await apiFetch("/api/reminders", {
        method: "POST",
        body: JSON.stringify({ schemeId, remindBeforeDays: 7 }),
      });
      setReminderStatus(`Reminder scheduled for ${title} (manage on Profile page).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create reminder");
    }
  };

  const handleResetChat = () => {
    setTurns([]);
    setConversationId(null);
    setActiveTabs({});
    setError(null);
    setVoiceNotice(null);
    setReminderStatus(null);
  };

  const latestAssistantTurn = [...turns]
    .reverse()
    .find((turn) => turn.role === "ASSISTANT" && turn.eligibility);
  const baselineEligibleCount = latestAssistantTurn?.eligibility
    ? latestAssistantTurn.eligibility.filter((e) => e.status === "ELIGIBLE").length
    : 0;
  const baselineAnnualCashInr =
    latestAssistantTurn?.benefitStack?.estimatedAnnualDirectCashInr || 0;

  const canSend = Boolean(input.trim()) && !loading;

  const renderChatInputForm = (compact: boolean) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sendMessage();
      }}
      className={`flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white ${
        compact ? "p-2.5" : "p-3"
      } shadow-sm sm:flex-row sm:items-center`}
    >
      <div className="flex shrink-0 items-center">
        <label htmlFor="state-scope-pill" className="sr-only">
          State or Union Territory Scope
        </label>
        <div className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-900">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
          <select
            id="state-scope-pill"
            data-testid="state-scope-selector"
            value={stateScope}
            onChange={(e) => handleStateScopeChange(e.target.value)}
            className="max-w-[155px] bg-transparent text-xs font-semibold text-emerald-900 outline-none"
            title="Scope scheme discovery by State / UT"
          >
            <option value="">{t.allIndiaState || "All India"}</option>
            {INDIA_STATES_AND_UTS.map((s) => (
              <option key={s} value={s}>
                {s}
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
        className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
      />

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={startVoiceInput}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
            listening
              ? "bg-rose-100 text-rose-700"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {listening ? t.voiceStop : t.voiceStart}
        </button>
        <button
          type="submit"
          data-testid="chat-send-btn"
          disabled={!canSend}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
            canSend
              ? "bg-[#059669] text-white shadow-sm hover:bg-[#047857]"
              : "cursor-not-allowed bg-slate-200 text-slate-500"
          }`}
        >
          <Send className="h-4 w-4" />
          {loading ? "..." : t.send}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-4">
      {!hasConversation ? (
        <section
          data-testid="hero-banner"
          className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {t.heroTitle}
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-600">{t.heroSub}</p>
            </div>
            <button
              type="button"
              onClick={() => setWhatIfOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.whatIfBtn}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[t.sample1, t.sample2, t.sample3, t.sample4].map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (user) {
                    void sendMessage(sample);
                  } else {
                    setInput(sample);
                    inputRef.current?.focus();
                  }
                }}
                className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-2 text-xs">
          <span className="font-semibold text-emerald-900">{t.activeConsultation}</span>
          <div className="flex flex-wrap items-center gap-2">
            {latestAssistantTurn && (
              <button
                type="button"
                data-testid="print-summary-top-btn"
                onClick={() => setPrintSummaryOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5 text-emerald-600" />
                Print / Save Summary
              </button>
            )}
            <button
              type="button"
              onClick={() => setWhatIfOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.whatIfBtn}
            </button>
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {t.newChat}
            </button>
          </div>
        </div>
      )}

      {ready && !user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>{t.signInPrompt}</span>
          <div className="flex gap-2">
            <Link
              href="/login"
              className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
            >
              {t.navLogin}
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Register
            </Link>
          </div>
        </div>
      )}

      {!hasConversation && (
        <>
          {renderChatInputForm(false)}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* 3-Column Quick Explore & Live Coverage Strip (pre-chat only) */}
          <section
            data-testid="quick-explore-grid"
            className="grid gap-3 md:grid-cols-3"
          >
            {/* Column 1: Coverage & Trust Metrics */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Coverage & Trust Metrics
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-emerald-50/70 p-2.5">
                  <div className="text-lg font-extrabold text-slate-900">
                    {coverage.statesCount}
                  </div>
                  <div className="text-[11px] font-medium text-slate-600">
                    States & UTs Covered
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-2.5">
                  <div className="text-lg font-extrabold text-slate-900">
                    {coverage.schemesCount}
                  </div>
                  <div className="text-[11px] font-medium text-slate-600">
                    Central + State Schemes
                  </div>
                </div>
              </div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                100% Deterministic Rule Engine · {coverage.chunksCount} Official PDF Citations
              </p>
            </div>

            {/* Column 2: Browse by Life Stage / Category Chips */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Browse by Life Stage
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {stateScope
                  ? `Scoped to ${stateScope} + Central schemes:`
                  : "Pick a category to pre-fill or run a check:"}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {LIFE_STAGE_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleLifeStageClick(chip)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Column 3: Quick Capability & State Scope Info */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <Globe className="h-4 w-4 text-emerald-600" />
                Platform Capabilities
              </div>
              <ul className="mt-2.5 space-y-1.5 text-[11px] text-slate-600">
                <li className="flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="text-slate-800">22 Scheduled Languages + English</strong> voice & script support
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="text-slate-800">Glass-Box Rule Proof</strong> & What-If income simulator
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="text-slate-800">Benefit Stacker</strong> + 1-click Checklist PDF export
                  </span>
                </li>
              </ul>
              <div className="mt-2.5 flex gap-2 text-[11px] font-semibold">
                <Link href="/schemes" className="text-emerald-700 hover:underline">
                  Explore All Schemes →
                </Link>
                <Link href="/offices" className="text-slate-600 hover:underline">
                  Find CSC Offices →
                </Link>
              </div>
            </div>
          </section>
        </>
      )}

      {Object.keys(profileSnapshot).length > 0 && hasConversation && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-2xs">
          <span className="font-semibold text-slate-900">{t.citizenProfile}</span>
          {Object.entries(profileSnapshot).map(([k, v]) => {
            const pill = formatProfilePill(k, v);
            return (
              <span
                key={k}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900 ring-1 ring-emerald-200/70"
              >
                <span className="text-emerald-700">{pill.label}:</span>
                <span className="font-semibold">{pill.value}</span>
              </span>
            );
          })}
        </div>
      )}

      {hasConversation && (
        <div className="space-y-4">
          {turns.map((turn) => {
            const allEligibility = turn.eligibility || [];
            const eligibleList = allEligibility.filter((e) => e.status === "ELIGIBLE");
            const needInfoList = allEligibility.filter((e) => e.status === "NEED_INFO");
            const notEligibleList = allEligibility.filter((e) => e.status === "NOT_ELIGIBLE");
            const currentTab: EligibilityTab = activeTabs[turn.id] || "ELIGIBLE";

            const breakdownBySlug: Record<string, SchemeBenefitBreakdown> = {};
            const benefitValueBySlug: Record<string, number> = {};
            for (const b of turn.benefitStack?.schemeBreakdowns || []) {
              breakdownBySlug[b.slug] = b;
              benefitValueBySlug[b.slug] =
                b.annualCashInr > 0 ? b.annualCashInr : b.oneTimeGrantInr > 0 ? b.oneTimeGrantInr : b.healthCoverInr;
            }

            const rawVisibleList =
              currentTab === "ELIGIBLE"
                ? eligibleList
                : currentTab === "NEED_INFO"
                ? needInfoList
                : notEligibleList;
            const filteredByDeadline = rawVisibleList.filter((e) =>
              matchesDeadlineFilter(e.deadline, deadlineFilter)
            );
            const visibleList = sortEligibilityItems(filteredByDeadline, sortOrder, benefitValueBySlug);
            const isTurnExpanded = Boolean(expandedTurns[turn.id]);
            const displayedList = isTurnExpanded ? visibleList : visibleList.slice(0, 8);

            return (
              <div
                key={turn.id}
                className={`rounded-2xl p-4 shadow-2xs ${
                  turn.role === "USER"
                    ? "ml-auto max-w-2xl bg-emerald-700 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {turn.role === "USER" ? (
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">{turn.content}</div>
                ) : (
                  <div className="prose prose-sm max-w-none text-sm leading-relaxed text-slate-800">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                        strong: ({ children }) => (
                          <strong className="font-semibold text-slate-950">{children}</strong>
                        ),
                        ul: ({ children }) => (
                          <ul className="my-2 list-disc space-y-1.5 pl-5">{children}</ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="my-2 list-decimal space-y-1.5 pl-5">{children}</ol>
                        ),
                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                        h1: ({ children }) => <h3 className="mb-1 text-base font-bold">{children}</h3>,
                        h2: ({ children }) => <h4 className="mb-1 text-sm font-bold">{children}</h4>,
                        h3: ({ children }) => <h4 className="mb-1 text-sm font-semibold">{children}</h4>,
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-emerald-700 underline"
                          >
                            {children}
                          </a>
                        ),
                      }}
                    >
                      {turn.content}
                    </ReactMarkdown>
                  </div>
                )}

                {turn.role === "ASSISTANT" && (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                    {allEligibility.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-2 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTabs((prev) => ({ ...prev, [turn.id]: "ELIGIBLE" }))
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                                currentTab === "ELIGIBLE"
                                  ? "bg-emerald-600 text-white shadow-2xs"
                                  : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t.eligible}: {eligibleList.length}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTabs((prev) => ({ ...prev, [turn.id]: "NEED_INFO" }))
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                                currentTab === "NEED_INFO"
                                  ? "bg-amber-600 text-white shadow-2xs"
                                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                              }`}
                            >
                              <HelpCircle className="h-3.5 w-3.5" />
                              {t.needInfo}: {needInfoList.length}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTabs((prev) => ({ ...prev, [turn.id]: "NOT_ELIGIBLE" }))
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                                currentTab === "NOT_ELIGIBLE"
                                  ? "bg-slate-700 text-white shadow-2xs"
                                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                              }`}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {t.notEligible}: {notEligibleList.length}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              data-testid="chat-shortlist-btn"
                              onClick={() => window.dispatchEvent(new Event(OPEN_SHORTLIST_EVENT))}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                            >
                              <Bookmark className="h-3.5 w-3.5 text-emerald-700" />
                              Shortlist ({shortlist.length})
                            </button>
                            {(eligibleList.length > 0 || needInfoList.length > 0) && (
                              <button
                                type="button"
                                data-testid="master-doc-kit-btn"
                                onClick={() => setMasterKitOpen(true)}
                                className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                              >
                                <PackageCheck className="h-3.5 w-3.5 text-amber-700" />
                                Master Document Kit
                              </button>
                            )}
                            {rawVisibleList.length > 0 && (
                              <label className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                                <CalendarClock className="h-3 w-3 text-emerald-600" />
                                <select
                                  aria-label="Filter by deadline urgency"
                                  data-testid="deadline-urgency-select"
                                  value={deadlineFilter}
                                  onChange={(e) =>
                                    setDeadlineFilter(e.target.value as DeadlineUrgencyFilter)
                                  }
                                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
                                >
                                  <option value="all">Deadlines: All</option>
                                  <option value="approaching">Approaching (≤ 30d)</option>
                                  <option value="urgent_and_upcoming">Active Dated</option>
                                  <option value="rolling">Rolling / Open</option>
                                  <option value="past">Past / Renewal</option>
                                </select>
                              </label>
                            )}
                            {visibleList.length > 1 && (
                              <label className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                                <ArrowUpDown className="h-3 w-3 text-emerald-600" />
                                <select
                                  aria-label="Sort matched schemes"
                                  data-testid="scheme-sort-select"
                                  value={sortOrder}
                                  onChange={(e) => setSortOrder(e.target.value as SchemeSortOrder)}
                                  className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
                                >
                                  <option value="best_match">
                                    {currentTab === "NEED_INFO"
                                      ? "Sort: Closest to Eligible"
                                      : "Sort: Best Match"}
                                  </option>
                                  <option value="highest_benefit">Sort: Highest Benefit</option>
                                  <option value="soonest_deadline">Sort: Soonest Deadline</option>
                                </select>
                              </label>
                            )}
                            <button
                              type="button"
                              data-testid="print-summary-toolbar-btn"
                              onClick={() => setPrintSummaryOpen(true)}
                              className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                            >
                              <Printer className="h-3.5 w-3.5 text-emerald-600" />
                              Print / Save Summary
                            </button>
                            <button
                              type="button"
                              onClick={() => setWhatIfOpen(true)}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              {t.whatIfBtn}
                            </button>
                          </div>
                        </div>

                        {currentTab === "ELIGIBLE" && (
                          <BenefitStackerBanner stack={turn.benefitStack} />
                        )}

                        {rawVisibleList.length > 0 && visibleList.length === 0 && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                            <span>No schemes in this tab match the selected deadline filter.</span>
                            <button
                              type="button"
                              onClick={() => setDeadlineFilter("all")}
                              className="font-semibold text-emerald-700 hover:underline"
                            >
                              Show All Deadlines
                            </button>
                          </div>
                        )}

                        {displayedList.length > 0 && (
                          <div className="space-y-2.5">
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {displayedList.map((item) => {
                              const br = breakdownBySlug[item.slug];
                              const matchProgress = getMatchProgress(item);
                              const benefitTag = br?.displayValue || item.benefitDisplayValue || null;
                              return (
                                <div
                                  key={item.schemeId}
                                  className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs ${
                                    currentTab === "ELIGIBLE"
                                      ? "border-emerald-200 bg-emerald-50/45"
                                      : currentTab === "NEED_INFO"
                                      ? "border-amber-200 bg-amber-50/45"
                                      : "border-slate-200 bg-slate-50"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="font-semibold text-slate-900">
                                        {item.name?.[lang] || item.name?.en || item.slug}
                                      </div>
                                      {currentTab === "ELIGIBLE" && br ? (
                                        <span
                                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                            br.excludedFromStack
                                              ? "bg-amber-100 text-amber-900"
                                              : "bg-white text-emerald-800 ring-1 ring-emerald-200"
                                          }`}
                                          title={
                                            br.excludedFromStack
                                              ? `Overlaps with ${br.conflictWithSlugs.join(", ")}`
                                              : br.note
                                          }
                                        >
                                          {br.excludedFromStack ? `Overlap (${br.displayValue})` : br.displayValue}
                                        </span>
                                      ) : benefitTag && currentTab === "NEED_INFO" ? (
                                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                                          {benefitTag}
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                      <span>
                                        {item.level} {item.state ? `· ${item.state}` : "· Central"}
                                      </span>
                                      <DeadlineStatusBadge deadline={item.deadline} />
                                      {currentTab === "ELIGIBLE" && matchProgress.total > 0 && (
                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                          {matchProgress.verified}/{matchProgress.total} rules ✓
                                        </span>
                                      )}
                                    </div>
                                    {currentTab === "NEED_INFO" && (
                                      <div className="mt-2 rounded-lg border border-amber-200/80 bg-white/80 p-2">
                                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                              matchProgress.missingFieldsCount === 1
                                                ? "bg-emerald-100 text-emerald-800"
                                                : "bg-amber-100 text-amber-900"
                                            }`}
                                          >
                                            {matchProgress.headline}
                                          </span>
                                          <span className="font-medium text-slate-600">
                                            {matchProgress.percent}% verified
                                          </span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-100">
                                          <div
                                            className="h-full bg-emerald-500 transition-all"
                                            style={{ width: `${matchProgress.percent}%` }}
                                          />
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                                          <span>{matchProgress.detail}</span>
                                          {item.missingFields?.[0] && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setInput(`My ${item.missingFields[0].replaceAll("_", " ")} is `);
                                                inputRef.current?.focus();
                                              }}
                                              className="font-semibold text-emerald-700 hover:underline"
                                            >
                                              Confirm {item.missingFields[0].replaceAll("_", " ")} →
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                    {currentTab === "NOT_ELIGIBLE" && item.reasons?.length > 0 && (
                                      <div className="mt-1 text-[11px] text-slate-600">
                                        {item.reasons[0]}
                                      </div>
                                    )}
                                    {(currentTab === "ELIGIBLE" || currentTab === "NEED_INFO") &&
                                      item.documentsRequired?.length > 0 && (
                                        <div className="mt-2">
                                          <DocumentReadinessWidget
                                            schemeId={item.schemeId}
                                            requiredDocs={item.documentsRequired}
                                            checkedDocs={checkedDocs}
                                            onToggleDoc={handleToggleDoc}
                                            compact
                                          />
                                        </div>
                                      )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(currentTab === "ELIGIBLE" || currentTab === "NEED_INFO") && (
                                      <button
                                        type="button"
                                        data-testid={`action-plan-btn-${item.slug}`}
                                        onClick={() =>
                                          setActionPlanState({
                                            scheme: item,
                                            breakdown: br || null,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-2.5 py-1 font-semibold text-white hover:bg-[#047857]"
                                      >
                                        <ClipboardList className="h-3.5 w-3.5" />
                                        Action Plan
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      data-testid={`shortlist-btn-${item.slug}`}
                                      onClick={() => handleToggleShortlist(item, br?.displayValue)}
                                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium ring-1 transition ${
                                        isSchemeShortlisted(item.schemeId, shortlist)
                                          ? "bg-amber-100 text-amber-900 ring-amber-300"
                                          : "bg-white text-slate-700 ring-slate-300 hover:bg-amber-50 hover:text-amber-900"
                                      }`}
                                    >
                                      <Bookmark className="h-3.5 w-3.5" />
                                      {isSchemeShortlisted(item.schemeId, shortlist)
                                        ? "Saved ✓"
                                        : "Save"}
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`compare-btn-${item.slug}`}
                                      onClick={() => handleToggleCompare(item, br?.displayValue)}
                                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium ring-1 transition ${
                                        comparedSchemes.some((x) => x.schemeId === item.schemeId)
                                          ? "bg-emerald-600 text-white ring-emerald-600"
                                          : "bg-white text-slate-700 ring-slate-300 hover:bg-emerald-50 hover:text-emerald-900"
                                      }`}
                                    >
                                      <Columns3 className="h-3.5 w-3.5" />
                                      {comparedSchemes.some((x) => x.schemeId === item.schemeId)
                                        ? "Compared ✓"
                                        : "Compare"}
                                    </button>
                                    <button
                                      type="button"
                                      data-testid={`rule-proof-btn-${item.slug}`}
                                      onClick={() =>
                                        setRuleProofState({
                                          scheme: item,
                                          sources: turn.sources || [],
                                          breakdown: br || null,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-emerald-50 hover:text-emerald-900"
                                    >
                                      <FileSearch className="h-3.5 w-3.5 text-emerald-600" />
                                      {t.viewRuleProof}
                                    </button>
                                    {currentTab === "ELIGIBLE" && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setOfficeCategory({
                                              category: item.category,
                                              title: item.name?.[lang] || item.name?.en || item.slug,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                                        >
                                          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                                          {t.officeBtn}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleQuickRemind(
                                              item.schemeId,
                                              item.name?.[lang] || item.name?.en || item.slug
                                            )
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-amber-700 ring-1 ring-amber-200 hover:bg-amber-50"
                                        >
                                          <Bell className="h-3.5 w-3.5" />
                                          {t.remindBtn}
                                        </button>
                                        <a
                                          href={checklistPdfUrl(item.schemeId, checkedDocs)}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                                        >
                                          <FileDown className="h-3.5 w-3.5" />
                                          {t.pdfBtn}
                                        </a>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {visibleList.length > 8 && (
                            <div className="flex justify-center pt-1">
                              <button
                                type="button"
                                data-testid="toggle-show-all-btn"
                                onClick={() =>
                                  setExpandedTurns((prev) => ({ ...prev, [turn.id]: !isTurnExpanded }))
                                }
                                className="rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {isTurnExpanded
                                  ? "Show top 8"
                                  : `Show all ${visibleList.length} ${currentTab === "ELIGIBLE" ? "Eligible" : currentTab === "NEED_INFO" ? "Need Info" : "Not Eligible"} schemes`}
                              </button>
                            </div>
                          )}
                          </div>
                        )}
                      </div>
                    )}

                    {turn.nextQuestion?.field && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const field = turn.nextQuestion!.field;
                              setInput(`My ${field.replaceAll("_", " ")} is `);
                              inputRef.current?.focus();
                            }}
                            className="inline-flex items-center gap-1.5 text-left font-semibold text-emerald-900 hover:underline"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>
                              {FIELD_QUESTION_PROMPTS[lang]?.[turn.nextQuestion.field] ||
                                FIELD_QUESTION_PROMPTS.en[turn.nextQuestion.field] ||
                                `Share your ${turn.nextQuestion.field.replaceAll("_", " ")}`}{" "}
                              <span className="font-normal text-emerald-700">
                                (+{turn.nextQuestion.schemesUnlocked} {t.unlocksSchemes})
                              </span>
                            </span>
                          </button>
                        </div>
                        {(QUICK_REPLY_CHIPS[lang]?.[turn.nextQuestion.field] ||
                          QUICK_REPLY_CHIPS.en[turn.nextQuestion.field]) && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(
                              QUICK_REPLY_CHIPS[lang]?.[turn.nextQuestion.field] ||
                              QUICK_REPLY_CHIPS.en[turn.nextQuestion.field]
                            ).map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => void sendMessage(chip.reply)}
                                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-300 transition hover:bg-[#059669] hover:text-white"
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {turn.sources && turn.sources.length > 0 && (
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{t.citations}: </span>
                        {turn.sources.map((s, i) => (
                          <span
                            key={`${s.source_file}-${i}`}
                            className="mr-1.5 inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px]"
                          >
                            {s.source_file} (p.{s.page ?? "?"})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {turn.messageId && (
                        <>
                          <button
                            type="button"
                            onClick={() => submitFeedback(turn.messageId!, true)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 transition ${
                              turn.feedbackGiven === true
                                ? "bg-emerald-600 text-white ring-emerald-600"
                                : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            {t.helpfulYes}
                          </button>
                          <button
                            type="button"
                            onClick={() => submitFeedback(turn.messageId!, false)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 transition ${
                              turn.feedbackGiven === false
                                ? "bg-rose-600 text-white ring-rose-600"
                                : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                            {t.helpfulNo}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => speakText(turn.content)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {t.listenBtn}
                      </button>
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
        onClose={() => setRuleProofState(null)}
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
