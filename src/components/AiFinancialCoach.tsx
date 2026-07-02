import React, { useState, useRef, useEffect } from "react";
import { Transaction, Budget, ChatMessage } from "../types";
import { MessageSquare, Sparkles, Send, Loader2, RefreshCw, X, ShieldCheck } from "lucide-react";

interface AiFinancialCoachProps {
  transactions: Transaction[];
  budgets: Budget[];
}

export default function AiFinancialCoach({ transactions, budgets }: AiFinancialCoachProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      text: "Hello! I am your AI Finance Coach, WealthWiser. 🌿 I can answer questions about your logged expenses, compare items, and draft custom budget goals. Try asking: **'Where did I spend the most?'** or **'Is my balance healthy?'**",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          // Exclude first welcome message from API history to avoid conflicts
          history: messages.slice(1).map((m) => ({ role: m.role, text: m.text })),
          transactions,
          budgets,
        }),
      });

      const data = await response.json();
      if (data.success && data.text) {
        setMessages((prev) => [
          ...prev,
          {
            id: Math.random().toString(),
            role: "model",
            text: data.text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            offlineFallback: data.offlineFallback
          },
        ]);
      } else {
        throw new Error(data.error || "Failed to generate reply.");
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          role: "model",
          text: "I encountered an error analyzing that. Could you please rephrase or try again?",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "model",
        text: "Hello! I am your AI Finance Coach, WealthWiser. 🌿 I can answer questions about your logged expenses, compare items, and draft custom budget goals. Try asking: **'Where did I spend the most?'** or **'Is my balance healthy?'**",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const quickPrompts = [
    "Where did I spend the most?",
    "Give me 3 savings tips",
    "Calculate my savings rate",
    "How is my food budget?"
  ];

  return (
    <div className="bg-white dark:bg-zinc-900/40 border border-neutral-200 dark:border-zinc-800/80 rounded-2xl flex flex-col h-[520px] shadow-sm" id="ai-coach-chat-container">
      {/* Header */}
      <div className="p-4 border-b border-neutral-200 dark:border-zinc-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 rounded-lg">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-1">
              Coaching Workspace
              <Sparkles className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
            </h3>
            <span className="text-[9px] text-neutral-500 dark:text-zinc-500 font-medium">WealthWiser Financial Advisor</span>
          </div>
        </div>

        <button
          onClick={clearChat}
          className="p-1 text-neutral-500 hover:text-neutral-700 dark:text-zinc-500 dark:hover:text-zinc-300 rounded hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          title="Clear session history"
          id="clear-chat-btn"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 min-h-[220px]">
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div
              key={m.id}
              className={`flex flex-col max-w-[85%] ${isUser ? "ml-auto items-end" : "mr-auto items-start"}`}
            >
              <div
                className={`p-3 rounded-2xl text-xs leading-relaxed ${
                  isUser
                    ? "bg-emerald-500 text-black font-semibold rounded-tr-none shadow-md shadow-emerald-500/5"
                    : "bg-neutral-100 dark:bg-zinc-950/80 text-neutral-800 dark:text-zinc-200 border border-neutral-200/60 dark:border-zinc-800/60 rounded-tl-none"
                }`}
              >
                {/* Parse Markdown-like bold formatting safely */}
                {m.text.split("**").map((part, i) =>
                  i % 2 === 1 ? <strong key={i} className="font-extrabold">{part}</strong> : part
                )}

                {m.offlineFallback && (
                  <div className="mt-2 text-[9px] text-amber-600 dark:text-amber-400 font-semibold border-t border-neutral-200 dark:border-zinc-800/80 pt-1.5 flex items-center gap-1">
                    <span>⚡ Local Rule Fallback Active</span>
                  </div>
                )}
              </div>
              <span className="text-[8px] text-neutral-400 dark:text-zinc-500 font-bold mt-1 font-mono uppercase">
                {isUser ? "You" : "WealthWiser"} • {m.timestamp}
              </span>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-neutral-500 dark:text-zinc-500 bg-neutral-100 dark:bg-zinc-950/40 border border-neutral-200 dark:border-zinc-900/60 p-3 rounded-2xl mr-auto max-w-[80%] rounded-tl-none">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-500 dark:text-emerald-400" />
            <span className="text-xs font-medium italic">WealthWiser is formulating response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Drawer */}
      <div className="px-4 py-2 bg-neutral-50 dark:bg-zinc-950/20 border-t border-neutral-200 dark:border-zinc-800/40 flex gap-2 overflow-x-auto scrollbar-none shrink-0">
        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(p)}
            id={`chat-quick-prompt-${idx}`}
            className="shrink-0 px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200 text-[10px] font-semibold rounded-lg border border-neutral-200 dark:border-zinc-800 transition-all cursor-pointer shadow-sm"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputValue);
        }}
        className="p-3 border-t border-neutral-200 dark:border-zinc-800/80 bg-neutral-50 dark:bg-zinc-950/40 flex gap-2 shrink-0 rounded-b-2xl"
      >
        <input
          type="text"
          id="chat-user-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask WealthWiser anything about your money..."
          className="flex-1 bg-white dark:bg-zinc-950 border border-neutral-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-neutral-900 dark:text-zinc-100 placeholder-neutral-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
          disabled={loading}
        />
        <button
          type="submit"
          id="chat-send-btn"
          disabled={!inputValue.trim() || loading}
          className="p-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-100 dark:disabled:bg-zinc-800 disabled:text-neutral-400 dark:disabled:text-zinc-500 text-black rounded-xl transition-all cursor-pointer flex items-center justify-center shadow-sm"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
