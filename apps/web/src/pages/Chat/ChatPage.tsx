import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Edit2,
  History,
  MessageSquare,
  PieChart,
  PlusCircle,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  User,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../../lib/api/client';
import { DEMO_CALCULATIONS } from '../../lib/demo/demo-data';
import { CalculationCard } from '../../components/advisor/CalculationCard';
import { GlassCard } from '../../components/ui/GlassCard';
import { GlassTabs, type GlassTab } from '../../components/ui/GlassTabs';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

interface SavedChatSession {
  id: string;
  title: string;
  engineId: string;
  messages: { id: string; role: 'user' | 'ai'; content: string; timestamp: string }[];
  updatedAt: string;
}

type CategoryKey = 'budget' | 'investing' | 'research';

interface AiEngineConfig {
  id: string;
  label: string;
  category: CategoryKey;
  icon: LucideIcon;
  tagline: string;
  welcomeMessage: string;
  sampleMessages: string[];
}

const AI_ENGINES: AiEngineConfig[] = [
  {
    id: 'kuber_ai',
    label: 'Kuber.AI',
    category: 'budget',
    icon: DollarSign,
    tagline: "India's #1 AI Personal Finance Companion",
    welcomeMessage:
      'Namaste! I am **Kuber.AI**, your 24/7 personal finance companion for UPI spending insights, Section 80C ELSS tax planning, and SIP compounding.',
    sampleMessages: [
      'Where should I invest my money for better returns in India?',
      'How can I save tax under Section 80C?',
      'Calculate returns for a ₹10,000 monthly SIP for 10 years',
    ],
  },
  {
    id: 'copilot_money',
    label: 'Copilot Money',
    category: 'budget',
    icon: Calculator,
    tagline: 'Central Financial Command Center',
    welcomeMessage:
      'Welcome to **Copilot Money AI**! Ask me about smart expense categorization, recurring subscriptions, or monthly cash flow surplus.',
    sampleMessages: [
      'Where should I allocate my leftover monthly cash flow?',
      'Show my dining & food spending breakdown this month',
      'Which recurring subscriptions am I paying for?',
    ],
  },
  {
    id: 'free_financial_plan',
    label: 'FreeFinancialPlan',
    category: 'budget',
    icon: PieChart,
    tagline: 'Retirement & Debt Reduction Planner',
    welcomeMessage:
      'Hello! I am **FreeFinancialPlan AI**. I build multi-year roadmaps for retirement, debt avalanche payoff plans, and emergency runway targets.',
    sampleMessages: [
      'Give me the best step-by-step plan to invest for retirement',
      'Build a debt payoff plan for my credit card balance',
      'How much do I need to save monthly to retire by age 60?',
    ],
  },
  {
    id: 'portfolio_pilot',
    label: 'PortfolioPilot',
    category: 'investing',
    icon: Shield,
    tagline: 'Institutional Portfolio & Risk Audit AI',
    welcomeMessage:
      'Greetings! I am **PortfolioPilot AI**. I evaluate asset allocation, risk scores (1–100), Sharpe ratio, and rebalancing actions.',
    sampleMessages: [
      'Where should I invest my money for better returns with low risk?',
      'Audit my current portfolio risk score',
      'Suggest a risk-adjusted rebalancing for a moderate profile',
    ],
  },
  {
    id: 'wealthfront_ai',
    label: 'Wealthfront AI',
    category: 'investing',
    icon: Zap,
    tagline: 'Automated Investing & Tax-Loss Harvesting',
    welcomeMessage:
      'Hello! I am **Wealthfront AI Automated Advisor**, focused on diversified index allocation, rebalancing, and tax-loss harvesting.',
    sampleMessages: [
      'Where should I invest my money for better long-term returns?',
      'How does Tax-Loss Harvesting increase my net returns?',
      'What is the optimal allocation for an 80/20 growth portfolio?',
    ],
  },
  {
    id: 'danelfin_ai',
    label: 'Danelfin AI',
    category: 'investing',
    icon: Sparkles,
    tagline: 'AI-Driven Stock Scoring & Alpha Engine',
    welcomeMessage:
      'Welcome! I am **Danelfin AI**. I score stocks (1–10) using fundamental, technical, and sentiment indicators.',
    sampleMessages: [
      'Which stocks should I buy right now for maximum returns?',
      'Give me the Danelfin AI Smart Score for AAPL',
      'Analyze technical & fundamental sub-scores for NVDA',
    ],
  },
  {
    id: 'alpha_sense',
    label: 'AlphaSense',
    category: 'research',
    icon: Search,
    tagline: 'Enterprise Market Intelligence & Research',
    welcomeMessage:
      'Hello! I am **AlphaSense Enterprise AI**. Ask me to synthesize SEC filings, earnings call transcripts, and margin trends.',
    sampleMessages: [
      'What market sectors offer the highest growth opportunities?',
      'Extract key takeaways from latest earnings transcripts',
      'Summarize gross margin trends across top cloud firms',
    ],
  },
  {
    id: 'finchat_io',
    label: 'FinChat.io',
    category: 'research',
    icon: Bot,
    tagline: 'Institutional Company Financials & Multiples',
    welcomeMessage:
      'Welcome to **FinChat.io AI**. Ask me for company financial tables, valuation multiples (P/E, EV/EBITDA, P/FCF), and segment breakdowns.',
    sampleMessages: [
      'Compare P/E ratios and free cash flow growth for MSFT vs GOOGL',
      'Where should I invest based on company fundamentals?',
      "Break down Apple's revenue by product segment",
    ],
  },
];

const CATEGORY_TABS: GlassTab<CategoryKey>[] = [
  { id: 'budget', label: 'Personal Finance' },
  { id: 'investing', label: 'Portfolio & Alpha' },
  { id: 'research', label: 'Deep Research' },
];

const LOCAL_STORAGE_KEY = 'wertbot_ai_chat_sessions_v2';

function generateDynamicAiResponse(engineId: string, userQuery: string): string {
  const query = userQuery.trim().toLowerCase();

  if (engineId === 'wealthfront_ai') {
    if (
      query.includes('invest') ||
      query.includes('return') ||
      query.includes('where') ||
      query.includes('money')
    ) {
      return (
        `📊 **Wealthfront AI Portfolio Recommendation**\n\n` +
        `For "${userQuery}", an **80/20 Globally Diversified Index Portfolio** balances growth and tax efficiency:\n\n` +
        `• US Total Stock Market (VTI): 45%\n` +
        `• International Developed (VEA): 20%\n` +
        `• Emerging Markets (VWO): 15%\n` +
        `• US Real Estate (VNQ): 10%\n` +
        `• Municipal Bonds (VTEB): 10%\n\n` +
        `• **Tax-Loss Harvesting & Automated DRIP:** Offsets capital gains and reinvests dividends with zero cash drag.`
      );
    }
    return `📊 **Wealthfront Automated Investing System**\n\nRegarding "${userQuery}": 80/20 global indexing is active, with $420.50 in harvestable tax losses identified.`;
  }

  if (engineId === 'danelfin_ai') {
    return (
      `🎯 **Danelfin AI Stock Scoring & Alpha Engine**\n\n` +
      `Analysis for "${userQuery}":\n\n` +
      `• **NVDA** — AI Score **10/10** (Fundamental 9 · Technical 10 · Sentiment 10 · +9.4% 60D alpha)\n` +
      `• **MSFT** — AI Score **9/10** (Fundamental 9 · Technical 8 · Sentiment 9 · +6.8% 60D alpha)\n` +
      `• **AAPL** — AI Score **9/10** (Fundamental 8 · Technical 9 · Sentiment 8 · +5.9% 60D alpha)`
    );
  }

  if (engineId === 'portfolio_pilot') {
    return (
      `🛡️ **PortfolioPilot Institutional Audit**\n\n` +
      `Audit for "${userQuery}":\n` +
      `• **Health Score:** 84 / 100 (Sharpe Ratio: 1.82)\n` +
      `• **Allocation:** 60% Core ETFs · 25% Dividend/Healthcare · 15% Treasury Bills & Alternatives`
    );
  }

  if (engineId === 'kuber_ai') {
    return (
      `🇮🇳 **Kuber.AI Personal Finance Companion**\n\n` +
      `Namaste! Roadmap for "${userQuery}":\n` +
      `1. **Nifty 50 / Flexi-Cap Mutual Funds:** Target 12%–14% long-term CAGR.\n` +
      `2. **ELSS Mutual Funds (Sec 80C):** Save up to ₹46,800/yr in tax (3-year lock-in).\n` +
      `3. **Emergency Reserve:** Maintain 6 months expenses in Sweep-in FDs / Liquid Funds.`
    );
  }

  if (engineId === 'finchat_io') {
    return (
      `📈 **FinChat.io Financial Deep-Dive**\n\n` +
      `Valuation snapshot for "${userQuery}":\n` +
      `• **MSFT:** 31.2x P/E · 21.4x EV/EBITDA · +16.2% YoY Revenue\n` +
      `• **GOOGL:** 21.5x P/E · 14.8x EV/EBITDA · 4.8% FCF Yield\n` +
      `• **AAPL:** 32.5x P/E · 24.1x EV/EBITDA · 3.6% FCF Yield`
    );
  }

  if (engineId === 'alpha_sense') {
    return (
      `🔍 **AlphaSense Market Intelligence**\n\n` +
      `Summary for "${userQuery}": Consensus bullish across 28 research reports; cloud AI demand driving +220 bps operating margin expansion.`
    );
  }

  if (engineId === 'copilot_money') {
    return (
      `🍎 **Copilot Money Command Center**\n\n` +
      `Cash flow insight for "${userQuery}": Net monthly surplus +₹52,600 after fixed bills and recurring subscriptions.`
    );
  }

  if (engineId === 'free_financial_plan') {
    return (
      `📋 **FreeFinancialPlan Roadmap**\n\n` +
      `Plan for "${userQuery}": Build 4.6-month emergency runway → clear >8% APR debt → automate 20% monthly index investing.`
    );
  }

  return `🤖 **WertBot AI Advisor**\n\nProcessed "${userQuery}". See the verified calculation cards on the right for exact figures.`;
}

function makeInitialSession(engine: AiEngineConfig): SavedChatSession {
  const welcomeId = `welcome_${Date.now()}`;
  return {
    id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: `${engine.label} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
    engineId: engine.id,
    messages: [
      {
        id: welcomeId,
        role: 'ai',
        content: engine.welcomeMessage,
        timestamp: new Date().toISOString(),
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function ChatPage() {
  const [category, setCategory] = useState<CategoryKey>('budget');
  const [activeEngine, setActiveEngine] = useState<AiEngineConfig>(AI_ENGINES[0]);
  const [savedSessions, setSavedSessions] = useState<SavedChatSession[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SavedChatSession[];
        if (parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore storage errors */
    }
    return [makeInitialSession(AI_ENGINES[0])];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => savedSessions[0]?.id ?? '');
  const [messages, setMessages] = useState<Message[]>(() =>
    (savedSessions[0]?.messages ?? []).map((m) => ({
      ...m,
      timestamp: new Date(m.timestamp),
    })),
  );
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const persistSessions = useCallback((updated: SavedChatSession[]) => {
    setSavedSessions(updated);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const createNewChatSession = useCallback(
    (engine: AiEngineConfig = activeEngine) => {
      const fresh = makeInitialSession(engine);
      setActiveSessionId(fresh.id);
      setActiveEngine(engine);
      setCategory(engine.category);
      setMessages(fresh.messages.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })));
      persistSessions([fresh, ...savedSessions]);
    },
    [activeEngine, persistSessions, savedSessions],
  );

  const selectSession = (session: SavedChatSession) => {
    setActiveSessionId(session.id);
    const matched = AI_ENGINES.find((e) => e.id === session.engineId) ?? AI_ENGINES[0];
    setActiveEngine(matched);
    setCategory(matched.category);
    setMessages(session.messages.map((m) => ({ ...m, timestamp: new Date(m.timestamp) })));
  };

  const handleStartRename = (e: React.MouseEvent, session: SavedChatSession) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditingTitle(session.title);
  };

  const handleSaveRename = (e: React.FormEvent, sessionId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editingTitle.trim()) return;
    persistSessions(
      savedSessions.map((s) => (s.id === sessionId ? { ...s, title: editingTitle.trim() } : s)),
    );
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    const updated = savedSessions.filter((s) => s.id !== sessionId);
    if (updated.length === 0) {
      const fresh = makeInitialSession(activeEngine);
      persistSessions([fresh]);
      selectSession(fresh);
      return;
    }
    persistSessions(updated);
    if (activeSessionId === sessionId) selectSession(updated[0]);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (content = input.trim()) => {
    if (!content) return;
    const userMsg: Message = { id: `${Date.now()}`, role: 'user', content, timestamp: new Date() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    let aiText = '';
    try {
      const res = await api.post('/ai/chat', {
        sessionType: activeEngine.id,
        userMessage: content,
        sessionId: activeSessionId,
      });
      aiText =
        (res.data as { data?: { response?: string }; response?: string })?.data?.response ??
        (res.data as { response?: string })?.response ??
        generateDynamicAiResponse(activeEngine.id, content);
    } catch {
      aiText = generateDynamicAiResponse(activeEngine.id, content);
    } finally {
      setIsTyping(false);
      const aiMsg: Message = { id: `${Date.now() + 1}`, role: 'ai', content: aiText, timestamp: new Date() };
      const finalMessages = [...newMessages, aiMsg];
      setMessages(finalMessages);

      const currentSession = savedSessions.find((s) => s.id === activeSessionId);
      const isDefault = currentSession?.title.includes('(');
      const nextTitle = isDefault
        ? content.slice(0, 32) + (content.length > 32 ? '...' : '')
        : (currentSession?.title ?? content.slice(0, 32));

      persistSessions(
        savedSessions.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                title: nextTitle,
                engineId: activeEngine.id,
                messages: finalMessages.map((m) => ({
                  id: m.id,
                  role: m.role,
                  content: m.content,
                  timestamp: m.timestamp.toISOString(),
                })),
                updatedAt: new Date().toISOString(),
              }
            : s,
        ),
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/60">AI Financial Advisor · 8 specialized personas</p>
          <p className="text-lg font-semibold">
            Ask questions backed by verified calculations & persistent history.
          </p>
        </div>
        <GlassTabs
          tabs={CATEGORY_TABS}
          value={category}
          onChange={(nextCat) => {
            setCategory(nextCat);
            const firstEngine = AI_ENGINES.find((e) => e.category === nextCat);
            if (firstEngine) setActiveEngine(firstEngine);
          }}
          label="Advisor categories"
        />
      </div>

      {/* Engine selector pills */}
      <div className="flex flex-wrap gap-2">
        {AI_ENGINES.filter((e) => e.category === category).map((engine) => {
          const Icon = engine.icon;
          const active = activeEngine.id === engine.id;
          return (
            <button
              key={engine.id}
              type="button"
              onClick={() => {
                setActiveEngine(engine);
                if (messages.length <= 1) {
                  setMessages([
                    {
                      id: `welcome_${Date.now()}`,
                      role: 'ai',
                      content: engine.welcomeMessage,
                      timestamp: new Date(),
                    },
                  ]);
                }
              }}
              className={`glass-focus inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                active ? 'glass-pill text-white' : 'glass-card text-white/70 hover:text-white'
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{engine.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-4">
        {/* Left: Chat History Drawer */}
        <div className={isSidebarOpen ? 'xl:col-span-1' : 'xl:col-span-1'}>
          <GlassCard
            id="chat-history"
            title={isSidebarOpen ? `History (${savedSessions.length})` : undefined}
            action={
              <button
                type="button"
                onClick={() => setIsSidebarOpen((o) => !o)}
                className="glass-focus rounded-full p-1 text-white/60 hover:text-white"
                aria-label="Toggle history drawer"
              >
                {isSidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            }
          >
            {isSidebarOpen ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => createNewChatSession(activeEngine)}
                  className="glass-focus flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  <PlusCircle size={14} />
                  New Chat Session
                </button>
                <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
                  {savedSessions.map((session) => {
                    const isActive = session.id === activeSessionId;
                    const isEditing = editingSessionId === session.id;
                    const engineCfg = AI_ENGINES.find((e) => e.id === session.engineId);
                    const Icon = engineCfg?.icon ?? MessageSquare;

                    return (
                      <div
                        key={session.id}
                        onClick={() => selectSession(session)}
                        className={`flex cursor-pointer items-center gap-2 rounded-2xl border p-2.5 transition ${
                          isActive
                            ? 'border-white/30 bg-white/15'
                            : 'border-transparent bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <Icon size={14} className="shrink-0 text-cyan-300" />
                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveRename(e, session.id)}
                            className="flex flex-1 items-center gap-1"
                          >
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              autoFocus
                              className="w-full rounded-lg border border-white/25 bg-slate-900 px-2 py-1 text-xs text-white outline-none"
                            />
                            <button type="submit" className="text-emerald-300" aria-label="Save name">
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingSessionId(null);
                              }}
                              className="text-rose-300"
                              aria-label="Cancel rename"
                            >
                              <X size={14} />
                            </button>
                          </form>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-white">{session.title}</p>
                              <p className="text-[11px] text-white/50">{engineCfg?.label ?? 'AI'}</p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleStartRename(e, session)}
                              className="p-1 text-white/50 hover:text-white"
                              aria-label="Rename chat"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSession(e, session.id)}
                              className="p-1 text-rose-300/70 hover:text-rose-300"
                              aria-label="Delete chat"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-white/60">
                <History size={18} />
                <span className="text-xs">{savedSessions.length}</span>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Center: Active Conversation */}
        <div className="space-y-4 xl:col-span-2">
          <GlassCard id="advisor-chat-panel" title={`${activeEngine.label} — ${activeEngine.tagline}`}>
            <div className="flex h-[420px] flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto pr-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] text-white/50">
                      {msg.role === 'user' ? <User size={12} /> : <Bot size={12} className="text-cyan-300" />}
                      <span>{msg.role === 'user' ? 'You' : activeEngine.label}</span>
                      <span>
                        · {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div
                      className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-violet-500/80 to-cyan-500/80 text-white'
                          : 'border border-white/15 bg-white/10 text-white/90'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs text-white/70">
                    <Sparkles size={14} className="animate-pulse text-cyan-300" />
                    Thinking...
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeEngine.sampleMessages.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="glass-focus rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/70 hover:bg-white/15 hover:text-white"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="mt-3 flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3 py-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask ${activeEngine.label} anything...`}
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/40"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="glass-focus inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send size={15} />
                </button>
              </form>
            </div>
          </GlassCard>
        </div>

        {/* Right: Code-computed CalculationResult cards */}
        <div className="space-y-4 xl:col-span-1">
          <GlassCard id="advisor-calcs" title="Verified Calculations">
            <div className="space-y-3 text-slate-900 dark:text-slate-100">
              {DEMO_CALCULATIONS.map((calc) => (
                <CalculationCard key={calc.id} calc={calc} />
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

export default ChatPage;
