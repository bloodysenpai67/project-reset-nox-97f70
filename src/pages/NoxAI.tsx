import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  History,
  X,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Lock,
  Play,
  ArrowRight,
  Eraser,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavRoute, NoxActionProposal, NoxMessage } from '../types';
import { ParticleEngine } from '../components/ui/ParticleEngine';
import {
  buildPermittedAppContext,
  checkNoxHealth,
  generateOfflineFallbackReply,
  sendToLiveNoxApi,
  type NoxApiError,
  type NoxHealthResponse,
} from '../utils/noxChatClient';
import { formatDurationMinutes, getLocalDateKey } from '../utils/date';

const QUICK_PROMPTS = [
  'Analyse my day.',
  'Create a study plan.',
  'Check my progress.',
  'Help me regain focus.',
  'Review my habits.',
  'Start a focus session.',
];

function makeMsgId(): string {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const NoxAI: React.FC = () => {
  const {
    data,
    updateSettings,
    setActiveRoute,
    startStudyTimerWithPreset,
    addHabit,
    addSubject,
    addChapter,
    createNoxConversation,
    appendNoxMessage,
    updateNoxActionStatus,
    deleteNoxConversation,
    clearNoxConversation,
    clearAllNoxConversations,
    showToast,
  } = useApp();

  const [activeConvId, setActiveConvId] = useState<string>(() => {
    return data.noxConversations[0]?.id || '';
  });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [health, setHealth] = useState<NoxHealthResponse>({ configured: false });
  const [responseReady, setResponseReady] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    checkNoxHealth().then(setHealth);
  }, []);

  // Ensure activeConvId points to an existing conversation if available
  useEffect(() => {
    if (activeConvId && data.noxConversations.some((c) => c.id === activeConvId)) {
      return;
    }
    if (data.noxConversations.length > 0) {
      setActiveConvId(data.noxConversations[0].id);
    } else {
      setActiveConvId('');
    }
  }, [activeConvId, data.noxConversations]);

  const activeConversation = data.noxConversations.find((c) => c.id === activeConvId) || null;
  const messages = activeConversation?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const ensureConversation = (): string => {
    if (activeConversation) return activeConversation.id;
    const newId = createNoxConversation();
    setActiveConvId(newId);
    return newId;
  };

  const handleNewChat = () => {
    const newId = createNoxConversation();
    setActiveConvId(newId);
    setApiError(null);
    setLastFailedPrompt(null);
    setHistoryOpen(false);
  };

  const executeActionProposal = (
    convId: string,
    msgId: string,
    proposal: NoxActionProposal
  ) => {
    if (proposal.status !== 'pending') return;

    const todayKey = getLocalDateKey();

    switch (proposal.type) {
      case 'start_study_timer': {
        const mins = Number(proposal.payload.minutes) || 25;
        const topic = typeof proposal.payload.topic === 'string' ? proposal.payload.topic : undefined;
        startStudyTimerWithPreset(mins, topic);
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        break;
      }
      case 'navigate_to': {
        const route = String(proposal.payload.route || 'dashboard') as NavRoute;
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        setActiveRoute(route);
        break;
      }
      case 'show_today_progress': {
        const todayMins = data.studySessions
          .filter((s) => s.date === todayKey)
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        const doneHabits = (data.habitCompletions[todayKey] || []).length;
        showToast(
          `Today: ${formatDurationMinutes(todayMins)}/${formatDurationMinutes(
            data.settings.dailyStudyTargetMinutes
          )} study • ${doneHabits}/${data.habits.length} habits`
        );
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        break;
      }
      case 'show_incomplete_habits': {
        const doneIds = data.habitCompletions[todayKey] || [];
        const pending = data.habits.filter((h) => !doneIds.includes(h.id));
        showToast(
          pending.length > 0
            ? `Pending habits (${pending.length}): ${pending.map((h) => h.title).slice(0, 3).join(', ')}`
            : 'All habits for today are complete.'
        );
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        break;
      }
      case 'show_daily_routine': {
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        setActiveRoute('routine');
        break;
      }
      case 'add_habit': {
        const title = String(proposal.payload.title || '').trim();
        const cat = (proposal.payload.category as 'discipline' | 'study' | 'health' | 'mindfulness') || 'discipline';
        const targetTime = typeof proposal.payload.targetTime === 'string' ? proposal.payload.targetTime : undefined;
        if (title) {
          addHabit(title, cat, targetTime);
        }
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        break;
      }
      case 'create_study_task': {
        const subjectName = String(proposal.payload.subjectName || '').trim();
        const chapterTitle = String(proposal.payload.chapterTitle || '').trim();
        const targetHours = Number(proposal.payload.targetHours) || 10;
        const existing = data.subjects.find(
          (s) => s.name.toLowerCase() === subjectName.toLowerCase()
        );
        if (existing) {
          if (chapterTitle) addChapter(existing.id, chapterTitle);
        } else if (subjectName) {
          addSubject(subjectName, '#E63950', targetHours);
        }
        updateNoxActionStatus(convId, msgId, proposal.id, 'executed');
        break;
      }
    }
  };

  const sendMessage = async (textToSend: string, isRetry = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    setApiError(null);
    setLastFailedPrompt(null);
    const convId = ensureConversation();

    const userMsg: NoxMessage = {
      id: makeMsgId(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    if (!isRetry) {
      appendNoxMessage(convId, userMsg);
      setInput('');
    }

    setIsSending(true);

    try {
      const currentHealth = await checkNoxHealth();
      setHealth(currentHealth);

      if (!currentHealth.configured) {
        // Clearly labelled offline fallback mode when no API credentials exist
        const fallback = generateOfflineFallbackReply(trimmed, data);
        const assistantMsg: NoxMessage = {
          id: makeMsgId(),
          role: 'assistant',
          content: fallback.content,
          timestamp: new Date().toISOString(),
          mode: 'offline-fallback',
          actionProposals: fallback.actionProposals,
        };
        appendNoxMessage(convId, assistantMsg);
        setResponseReady(true);
        setTimeout(() => setResponseReady(false), 1800);
        return;
      }

      const historyForApi = [...(isRetry ? messages : [...messages, userMsg])].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const appContext = buildPermittedAppContext(data);
      const result = await sendToLiveNoxApi(historyForApi, appContext);

      const assistantMsg: NoxMessage = {
        id: makeMsgId(),
        role: 'assistant',
        content: result.reply,
        timestamp: new Date().toISOString(),
        mode: 'live-ai',
        actionProposals: result.actionProposals,
      };
      appendNoxMessage(convId, assistantMsg);
      setResponseReady(true);
      setTimeout(() => setResponseReady(false), 1800);
    } catch (err) {
      const apiErr = err as NoxApiError;
      setApiError(apiErr?.message || 'Failed to communicate with NOX AI provider.');
      setLastFailedPrompt(trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Copy failed.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex h-[calc(100vh-11.5rem)] lg:h-[calc(100vh-8.5rem)] min-h-[520px] gap-4 relative">
      {/* Desktop Conversation History Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col rounded-xl border border-[#8B95A7]/15 bg-[#0D1220]/90 overflow-hidden">
        <div className="p-3 border-b border-[#8B95A7]/15 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B20D2D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E63950]"
          >
            <Plus className="h-3.5 w-3.5" /> New Chat
          </button>
          {data.noxConversations.length > 0 && (
            <button
              type="button"
              onClick={clearAllNoxConversations}
              aria-label="Clear all chat history"
              title="Clear all chat history"
              className="rounded-lg border border-[#8B95A7]/20 p-2 text-[#8B95A7] hover:text-[#E63950]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {data.noxConversations.length === 0 ? (
            <p className="p-3 text-xs text-[#8B95A7]">
              No saved conversations yet. Start chatting with NOX AI.
            </p>
          ) : (
            data.noxConversations.map((conv) => {
              const active = conv.id === activeConvId;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs border transition-colors ${
                    active
                      ? 'border-[#B20D2D]/50 bg-[#B20D2D]/15 text-[#F5F7FA]'
                      : 'border-transparent text-[#8B95A7] hover:bg-[#111827] hover:text-[#F5F7FA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="flex-1 text-left truncate"
                  >
                    <div className="font-medium truncate">{conv.title}</div>
                    <div className="text-[10px] opacity-70">{conv.messages.length} msgs</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNoxConversation(conv.id)}
                    aria-label={`Delete ${conv.title}`}
                    className="opacity-70 hover:opacity-100 p-1 text-[#8B95A7] hover:text-[#E63950]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Mobile History Drawer */}
      {historyOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-xs flex"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-[#0D1220] border-r border-[#8B95A7]/20 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#8B95A7]/15 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#F5F7FA]">
                Chat History
              </span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close chat history"
                className="p-1 text-[#8B95A7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 flex gap-2 border-b border-[#8B95A7]/15">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B20D2D] px-3 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> New Chat
              </button>
              {data.noxConversations.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllNoxConversations}
                  className="rounded-lg border border-[#8B95A7]/25 px-2.5 py-2 text-xs text-[#8B95A7]"
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {data.noxConversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                    conv.id === activeConvId
                      ? 'bg-[#B20D2D]/20 text-[#F5F7FA]'
                      : 'text-[#8B95A7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setHistoryOpen(false);
                    }}
                    className="flex-1 text-left truncate"
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNoxConversation(conv.id)}
                    aria-label={`Delete ${conv.title}`}
                    className="p-1 text-[#8B95A7] hover:text-[#E63950]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Window */}
      <div className="flex-1 flex flex-col rounded-xl border border-[#8B95A7]/15 bg-[#111827]/85 overflow-hidden min-w-0">
        {/* Chat Header */}
        <div className="border-b border-[#8B95A7]/15 bg-[#0D1220]/90 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Open chat history"
              className="md:hidden rounded-lg border border-[#8B95A7]/20 p-2 text-[#8B95A7] hover:text-[#F5F7FA]"
            >
              <History className="h-4 w-4" />
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B20D2D]/50 bg-[#111827] text-[#E63950]">
              <Bot className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-wider text-[#F5F7FA]">NOX AI</h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                    health.configured
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  }`}
                >
                  {health.configured ? `LIVE AI (${health.model || 'LLM'})` : 'OFFLINE FALLBACK'}
                </span>
              </div>
              <p className="text-[11px] text-[#8B95A7] truncate">
                Your personal discipline and productivity assistant.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeConversation && messages.length > 0 && (
              <button
                type="button"
                onClick={() => clearNoxConversation(activeConversation.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#8B95A7]/20 bg-[#111827] px-2.5 py-1.5 text-[11px] text-[#8B95A7] hover:text-[#F5F7FA]"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNewChat}
              className="md:hidden inline-flex items-center gap-1 rounded-lg bg-[#B20D2D] px-2.5 py-1.5 text-[11px] font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          </div>
        </div>

        {/* Status & Privacy Bar */}
        <div className="border-b border-[#8B95A7]/10 bg-[#070A12]/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#8B95A7] hover:text-[#F5F7FA]">
              <input
                type="checkbox"
                checked={data.settings.noxShareAppContext}
                onChange={(e) => updateSettings({ noxShareAppContext: e.target.checked })}
                className="accent-[#E63950]"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-[#E63950]" />
              <span>Share Study/Habit Context</span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#8B95A7] hover:text-[#F5F7FA]">
              <input
                type="checkbox"
                checked={data.settings.noxShareJournal}
                onChange={(e) => updateSettings({ noxShareJournal: e.target.checked })}
                className="accent-[#E63950]"
              />
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span>Permit Journal Access</span>
            </label>
          </div>

          {!health.configured && (
            <span className="text-amber-300/90">
              Set <code className="font-mono text-amber-200">NOX_AI_API_KEY</code> on backend for live LLM.
            </span>
          )}
        </div>

        {/* Messages Area */}
        <div className="relative flex-1 overflow-y-auto p-4 space-y-4">
          <ParticleEngine
            mode={isSending ? 'nox-processing' : responseReady ? 'nox-ready' : 'nox-idle'}
            interactive={true}
            className="pointer-events-none fixed md:absolute inset-0 z-0 opacity-35"
          />
          <div className="relative z-10 space-y-4 min-h-full flex flex-col">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B20D2D]/50 bg-[#0D1220] text-[#E63950] shadow-[0_0_24px_rgba(178,13,45,0.2)]">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-bold tracking-wider text-[#F5F7FA]">NOX AI</h2>
              <p className="mt-1 text-xs text-[#8B95A7] max-w-md">
                Your personal discipline and productivity assistant. Ask about your real study progress, pending habits, or trigger focus actions below.
              </p>
              {!health.configured && (
                <div className="mt-4 max-w-md rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-[11px] text-amber-200">
                  <strong>Offline Fallback Mode Active:</strong> Live AI requires <code className="font-mono">NOX_AI_API_KEY</code> in your backend environment variables. Local data queries and app actions still work.
                </div>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const timeStr = new Date(msg.timestamp).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed border ${
                      isUser
                        ? 'bg-[#B20D2D]/25 border-[#B20D2D]/50 text-[#F5F7FA] rounded-br-sm'
                        : 'bg-[#0D1220] border-[#8B95A7]/20 text-[#F5F7FA] rounded-bl-sm'
                    }`}
                  >
                    {!isUser && msg.mode === 'offline-fallback' && (
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                        Offline Fallback Mode
                      </div>
                    )}
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>

                    {/* Action Proposals */}
                    {msg.actionProposals && msg.actionProposals.length > 0 && activeConversation && (
                      <div className="mt-3 space-y-2 border-t border-[#8B95A7]/15 pt-2.5">
                        {msg.actionProposals.map((act) => (
                          <div
                            key={act.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#8B95A7]/20 bg-[#111827] px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-[#F5F7FA]">{act.label}</span>
                            {act.status === 'pending' ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    executeActionProposal(activeConversation.id, msg.id, act)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#B20D2D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#E63950]"
                                >
                                  {act.requiresConfirmation ? (
                                    <>
                                      <Check className="h-3 w-3" /> Confirm
                                    </>
                                  ) : (
                                    <>
                                      {act.type === 'start_study_timer' ? (
                                        <Play className="h-3 w-3" />
                                      ) : (
                                        <ArrowRight className="h-3 w-3" />
                                      )}
                                      Execute
                                    </>
                                  )}
                                </button>
                                {act.requiresConfirmation && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateNoxActionStatus(
                                        activeConversation.id,
                                        msg.id,
                                        act.id,
                                        'cancelled'
                                      )
                                    }
                                    className="rounded-lg border border-[#8B95A7]/25 px-2 py-1 text-[11px] text-[#8B95A7] hover:text-[#F5F7FA]"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span
                                className={`text-[10px] font-semibold uppercase ${
                                  act.status === 'executed' ? 'text-emerald-400' : 'text-[#8B95A7]'
                                }`}
                              >
                                {act.status}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-[#8B95A7]">
                    <span>{timeStr}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        aria-label="Copy response"
                        className="inline-flex items-center gap-1 hover:text-[#F5F7FA]"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Typing Indicator */}
          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-bl-sm border border-[#8B95A7]/20 bg-[#0D1220] px-4 py-3 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#E63950] animate-bounce" />
                <span
                  className="h-2 w-2 rounded-full bg-[#E63950] animate-bounce"
                  style={{ animationDelay: '150ms' }}
                />
                <span
                  className="h-2 w-2 rounded-full bg-[#E63950] animate-bounce"
                  style={{ animationDelay: '300ms' }}
                />
                <span className="ml-1 text-xs text-[#8B95A7]">NOX AI is processing...</span>
              </div>
            </div>
          )}

          {/* API Error Banner with Retry */}
          {apiError && (
            <div className="rounded-xl border border-[#E63950]/50 bg-[#B20D2D]/15 p-3 text-xs text-[#F5F7FA] flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-[#E63950] shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
              {lastFailedPrompt && (
                <button
                  type="button"
                  onClick={() => sendMessage(lastFailedPrompt, true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#B20D2D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#E63950] shrink-0"
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Quick Actions + Input */}
        <div className="border-t border-[#8B95A7]/15 bg-[#0D1220]/90 p-3 space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSending}
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full border border-[#8B95A7]/25 bg-[#111827] px-3 py-1 text-[11px] text-[#8B95A7] hover:border-[#E63950]/50 hover:text-[#F5F7FA] transition-colors disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Ask NOX AI anything about your study, habits, or focus..."
              className="flex-1 resize-none rounded-xl border border-[#8B95A7]/25 bg-[#111827] px-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder:text-[#8B95A7]/60 focus:border-[#E63950] focus:outline-none max-h-32"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B20D2D] text-white hover:bg-[#E63950] disabled:opacity-40 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
