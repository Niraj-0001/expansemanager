import React, { useState } from "react";
import { Budget } from "../types";
import { getCategoryIcon } from "./TransactionForm";
import { Sliders, Edit2, Check, X, AlertTriangle } from "lucide-react";

interface BudgetListProps {
  budgets: Budget[];
  onUpdateBudget: (category: string, newLimit: number) => void;
}

export default function BudgetList({ budgets, onUpdateBudget }: BudgetListProps) {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editLimitValue, setEditLimitValue] = useState("");

  const handleStartEdit = (b: Budget) => {
    setEditingCategory(b.category);
    setEditLimitValue(b.limit.toString());
  };

  const handleSaveEdit = (category: string) => {
    const limitNum = parseFloat(editLimitValue);
    if (!isNaN(limitNum) && limitNum >= 0) {
      onUpdateBudget(category, limitNum);
    }
    setEditingCategory(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="expanse-card" id="budget-list-container">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-bold text-neutral-900 dark:text-zinc-100 flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-emerald-500" />
            Category Budgets
          </h3>
          <p className="text-[10px] text-neutral-500 dark:text-zinc-500 font-medium">Configure monthly limits for categories</p>
        </div>
      </div>

      <div className="space-y-4">
        {budgets.map((b) => {
          const ratio = b.limit > 0 ? (b.spent / b.limit) * 100 : 0;
          const isOverspent = b.spent > b.limit && b.limit > 0;
          const isWarning = b.spent >= b.limit * 0.75 && !isOverspent && b.limit > 0;
          
          let barColor = "bg-emerald-500";
          if (isOverspent) {
            barColor = "bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]";
          } else if (isWarning) {
            barColor = "bg-amber-500";
          }

          const isEditing = editingCategory === b.category;

          return (
            <div key={b.category} className="group flex flex-col gap-1.5" id={`budget-item-${b.category}`}>
              <div className="flex items-center justify-between text-xs">
                {/* Category title / Icon */}
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-neutral-100 dark:bg-zinc-800 text-neutral-600 dark:text-zinc-300">
                    {getCategoryIcon(b.category, "w-3.5 h-3.5")}
                  </div>
                  <span className="font-semibold text-neutral-800 dark:text-zinc-200">{b.category}</span>
                </div>

                {/* Limit values & actions */}
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <span className="text-neutral-400 dark:text-zinc-500 font-medium text-[10px]">₹</span>
                      <input
                        type="number"
                        id={`edit-budget-input-${b.category}`}
                        value={editLimitValue}
                        onChange={(e) => setEditLimitValue(e.target.value)}
                        className="w-16 bg-white dark:bg-zinc-950 border border-neutral-200 dark:border-zinc-800 rounded px-1.5 py-0.5 text-[10px] font-bold font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 text-neutral-900 dark:text-zinc-100"
                        placeholder="Limit"
                        min="0"
                      />
                      <button
                        onClick={() => handleSaveEdit(b.category)}
                        id={`save-budget-btn-${b.category}`}
                        className="p-1 bg-emerald-500 text-black rounded hover:bg-emerald-400 transition-all cursor-pointer shadow-sm"
                        title="Save limit"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setEditingCategory(null)}
                        className="p-1 bg-neutral-100 dark:bg-zinc-800 text-neutral-500 dark:text-zinc-400 rounded hover:bg-neutral-200 dark:hover:bg-zinc-700 transition-all cursor-pointer shadow-sm"
                        title="Cancel"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-neutral-900 dark:text-zinc-300 font-bold font-mono">
                        {formatCurrency(b.spent)}
                      </span>
                      <span className="text-zinc-500">/</span>
                      <span className="text-zinc-500 font-semibold font-mono">
                        {b.limit === 0 ? "No limit" : formatCurrency(b.limit)}
                      </span>
                      <button
                        onClick={() => handleStartEdit(b)}
                        id={`edit-budget-trigger-${b.category}`}
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 rounded hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
                        title="Edit limit"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress Bar Container */}
              <div className="w-full h-2 bg-neutral-200 dark:bg-zinc-950 rounded-full overflow-hidden flex items-center relative">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.min(ratio, 100)}%` }}
                />
              </div>

              {/* Status and warnings under the bar */}
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-zinc-500 font-medium">
                  {b.limit > 0 ? `${ratio.toFixed(0)}% spent` : "Set a limit"}
                </span>
                {isOverspent && (
                  <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1 bg-rose-500/10 px-1.5 py-0.5 rounded-md">
                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                    Overspent by {formatCurrency(b.spent - b.limit)}
                  </span>
                )}
                {isWarning && (
                  <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                    Close to limit
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
