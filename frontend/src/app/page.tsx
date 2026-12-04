"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ChatResponse,
  ChatSource,
  EligibilityItem,
  apiFetch,
  checklistPdfUrl,
} from "@/lib/api";
import { UI_TEXT } from "@/lib/i18n";
import {
  Bell,
  CheckCircle2,
  FileDown,
  HelpCircle,
  MapPin,
  Mic,
  MicOff,
  Send,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  XCircle,
} from "lucide-react";
import { NearestOfficeDrawer } from "@/components/NearestOfficeDrawer";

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

interface ChatTurn {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  messageId?: string;
  sources?: ChatSource[];
  eligibility?: EligibilityItem[];
  nextQuestion?: { field: string; schemesUnlocked: number } | null;
  feedbackGiven?: boolean | null;
}

export default function ChatPage() {
  const { user, lang, ready } = useAuth();
  const t = UI_TEXT[lang];

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [officeCategory, setOfficeCategory] = useState<{ category: string; title: string } | null>(null);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [profileSnapshot, setProfileSnapshot] = useState<Record<string, unknown>>({});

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
        }),
      });
      setConversationId(res.conversationId);
      setProfileSnapshot(res.profile || {});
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
          feedbackGiven: null,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setLoading(false);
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
    recognition.lang = lang === "hi" ? "hi-IN" : lang === "or" ? "or-IN" : "en-IN";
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
    const targetLocale = lang === "hi" ? "hi-IN" : lang === "or" ? "or-IN" : "en-IN";
    utter.lang = targetLocale;
    const voices = window.speechSynthesis.getVoices();
    if (lang === "or" && voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith("or"))) {
      setVoiceNotice("Odia TTS voice is not installed in this browser; playing with default fallback voice.");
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

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t.heroTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">{t.heroSub}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {[t.sample1, t.sample2, t.sample3].map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (user) {
                  void sendMessage(sample);
                } else {
                  setInput(sample);
                }
              }}
              className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {ready && !user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>{t.signInPrompt}</span>
          <div className="flex gap-2">
            <Link
              href="/login"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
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

      {Object.keys(profileSnapshot).length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-xs">
          <span className="font-semibold text-slate-900">Extracted Citizen Profile: </span>
          {Object.entries(profileSnapshot).map(([k, v]) => (
            <span
              key={k}
              className="mr-2 inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px]"
            >
              {k}={String(v)}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {turns.map((turn) => {
          const eligibleList = (turn.eligibility || []).filter((e) => e.status === "ELIGIBLE");
          const needInfoCount = (turn.eligibility || []).filter((e) => e.status === "NEED_INFO").length;
          const notEligibleCount = (turn.eligibility || []).filter((e) => e.status === "NOT_ELIGIBLE").length;

          return (
            <div
              key={turn.id}
              className={`rounded-2xl p-4 shadow-xs ${
                turn.role === "USER"
                  ? "ml-auto max-w-2xl bg-emerald-700 text-white"
                  : "border border-slate-200 bg-white text-slate-800"
              }`}
            >
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{turn.content}</div>

              {turn.role === "ASSISTANT" && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                  {turn.eligibility && turn.eligibility.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.eligible}: {eligibleList.length}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                          <HelpCircle className="h-3.5 w-3.5" />
                          {t.needInfo}: {needInfoCount}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {t.notEligible}: {notEligibleCount}
                        </span>
                      </div>

                      {eligibleList.length > 0 && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {eligibleList.slice(0, 6).map((item) => (
                            <div
                              key={item.schemeId}
                              className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-slate-900">
                                  {item.name?.[lang] || item.name?.en || item.slug}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {item.level} {item.state ? `· ${item.state}` : ""}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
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
                                  Office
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
                                  Remind
                                </button>
                                <a
                                  href={checklistPdfUrl(item.schemeId)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                                >
                                  <FileDown className="h-3.5 w-3.5" />
                                  PDF
                                </a>
                              </div>
                            </div>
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
                      Listen
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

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

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <NearestOfficeDrawer
        category={officeCategory?.category || null}
        schemeTitle={officeCategory?.title}
        onClose={() => setOfficeCategory(null)}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chatPlaceholder}
          className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
        <div className="flex items-center gap-2">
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
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {loading ? "..." : t.send}
          </button>
        </div>
      </form>
    </div>
  );
}
