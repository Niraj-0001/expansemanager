import React, { useState, useEffect } from "react";
import { Transaction, Budget, FinancialInsight } from "../types";
import { Sparkles, Loader2, RefreshCw, CheckCircle2, ShieldCheck, HelpCircle } from "lucide-react";

interface AiInsightsProps {
  transactions: Transaction[];
  budgets: Budget[];
}

export default function AiInsights({ transactions, budgets }: AiInsightsProps) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState<FinancialInsight | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactions,
          budgets,
          localTime: new Date().toISOString(),
        }),
      });

      const data = await response.json();
      if (data.success && data.data) {
        setInsight({
          ...data.data,
          offlineFallback: data.offlineFallback
        });
      } else {
        setError(data.error || "Failed to generate AI financial insights.");
      }
    } catch (err: any) {
      setError("Failed to reach financial coaching engine.");
    } finally {
      setLoading(false);
    }
  };

  // Re-run on transactions or budgets length changes to avoid spamming API on every keystroke
  useEffect(() => {
    fetchInsights();
  }, [transactions.length, budgets.length]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: "text-emerald-400", ring: "border-emerald-500/30", bg: "bg-emerald-500/10" };
    if (score >= 50) return { text: "text-amber-400", ring: "border-amber-500/30", bg: "bg-amber-500/10" };
    return { text: "text-rose-400", ring: "border-rose-500/30", bg: "bg-rose-500/10" };
  };

  const colors = insight ? getScoreColor(insight.budgetHealthScore) : { text: "text-emerald-400", ring: "border-emerald-500/30", bg: "bg-emerald-500/10" };

  return (
    <div className="bg-white dark:bg-zinc-900/40 border border-neutral-200 dark:border-zinc-800/80 rounded-2xl p-6 shadow-sm" id="ai-insights-container">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-1.5">
              AI Coach Report
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            </h3>
            <p className="text-[10px] text-neutral-500 dark:text-zinc-500 font-medium">Personalized financial diagnosis</p>
          </div>
        </div>

        <button
          onClick={fetchInsights}
          disabled={loading}
          id="refresh-insights-btn"
          className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800/60 dark:hover:bg-zinc-700/60 border border-neutral-200 dark:border-zinc-700/50 text-neutral-500 hover:text-neutral-700 dark:text-zinc-400 dark:hover:text-zinc-200 transition-all cursor-pointer shadow-sm"
          title="Refresh intelligence report"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500 dark:text-emerald-400" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {loading && !insight ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500 dark:text-emerald-400 mb-3" />
          <p className="text-xs font-semibold text-neutral-600 dark:text-zinc-400">WealthWiser is calculating your statistics...</p>
          <p className="text-[10px] text-neutral-500 dark:text-zinc-500 mt-1 max-w-[200px]">Running multi-vector budget health analysis</p>
        </div>
      ) : error ? (
        <div className="text-center py-8">
          <HelpCircle className="w-8 h-8 text-rose-500/40 mx-auto mb-2" />
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Failed to analyze finances</p>
          <p className="text-[10px] text-neutral-500 dark:text-zinc-500 mt-1">{error}</p>
          <button
            onClick={fetchInsights}
            className="mt-3 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 text-neutral-700 dark:text-zinc-300 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
          >
            Retry Analysis
          </button>
        </div>
      ) : insight ? (
        <div className="space-y-4">
          {insight.offlineFallback && (
            <div className="px-3 py-2 bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-[10px] rounded-lg flex items-center gap-1.5 leading-snug">
              <span className="shrink-0 text-amber-500 font-bold">⚠️</span>
              <span>
                <strong>Offline Diagnosis:</strong> Gemini is temporarily busy, so we computed these budget insights locally using high-speed programmatic rules.
              </span>
            </div>
          )}

          {/* Health Score & Headline */}
          <div className="flex items-center gap-4 bg-neutral-50/50 dark:bg-zinc-950/40 p-4 rounded-xl border border-neutral-200/60 dark:border-zinc-800/40">
            {/* Circular Dial Visual */}
            <div className={`w-14 h-14 shrink-0 rounded-full border-2 ${colors.ring} ${colors.bg} flex flex-col items-center justify-center shadow-inner`}>
              <span className={`text-base font-extrabold ${colors.text}`}>{insight.budgetHealthScore}</span>
              <span className="text-[8px] text-neutral-500 dark:text-zinc-500 font-bold uppercase tracking-tight">Score</span>
            </div>

            <div>
              <h4 className="text-xs font-bold text-neutral-900 dark:text-zinc-100 leading-snug">
                {insight.headline}
              </h4>
              <p className="text-[10px] text-neutral-500 dark:text-zinc-400 mt-0.5 font-medium leading-relaxed">
                {insight.generalAdvice}
              </p>
            </div>
          </div>

          {/* Actionable Recommendations */}
          <div>
            <h5 className="text-[10px] uppercase tracking-widest font-bold text-neutral-500 dark:text-zinc-500 mb-2">
              Actionable Directives
            </h5>
            <ul className="space-y-2">
              {insight.actionableTips && insight.actionableTips.map((tip, idx) => (
                <li key={idx} className="flex gap-2 text-xs text-neutral-800 dark:text-zinc-300 items-start leading-relaxed bg-neutral-50/30 dark:bg-zinc-950/20 p-2.5 rounded-lg border border-neutral-200 dark:border-zinc-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-neutral-500 dark:text-zinc-500 text-xs">
          Please log a transaction to generate your report.
        </div>
      )}
    </div>
  );
}
