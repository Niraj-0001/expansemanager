import React, { useState } from "react";
import { Transaction } from "../types";

interface SpendChartProps {
  transactions: Transaction[];
}

export default function SpendChart({ transactions }: SpendChartProps) {
  const [filterType, setFilterType] = useState<"weekly" | "categories">("weekly");

  // Get last 7 days names
  const getPast7Days = () => {
    const days = [];
    const dateNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({
        dayName: dateNames[d.getDay()],
        dateStr: d.toISOString().split("T")[0],
        total: 0,
      });
    }
    return days;
  };

  const getWeeklyData = () => {
    const last7Days = getPast7Days();
    
    // Sum transaction amount of type expense
    transactions.forEach((tx) => {
      if (tx.type === "expense") {
        const matchingDay = last7Days.find((d) => d.dateStr === tx.date);
        if (matchingDay) {
          matchingDay.total += tx.amount;
        }
      }
    });

    const maxTotal = Math.max(...last7Days.map((d) => d.total), 1); // Avoid dividing by 0
    return last7Days.map((d) => ({
      label: d.dayName,
      amount: d.total,
      // Calculate responsive percentage height (minimum 8% for clean UI indicator)
      percent: Math.max((d.total / maxTotal) * 100, 8),
    }));
  };

  const getCategoryData = () => {
    const categoryTotals: Record<string, number> = {};
    
    transactions.forEach((tx) => {
      if (tx.type === "expense") {
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      }
    });

    // Make sure we have a clean array sorted by spending
    const sorted = Object.entries(categoryTotals)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5); // top 5

    if (sorted.length === 0) {
      return [
        { label: "Food", amount: 0, percent: 15 },
        { label: "Trans", amount: 0, percent: 15 },
        { label: "Util", amount: 0, percent: 15 },
      ];
    }

    const maxTotal = Math.max(...sorted.map((s) => s.total), 1);
    return sorted.map((s) => ({
      label: s.name.substring(0, 5).toUpperCase(),
      amount: s.total,
      percent: Math.max((s.total / maxTotal) * 100, 8),
    }));
  };

  const activeData = filterType === "weekly" ? getWeeklyData() : getCategoryData();

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="flex-1 expanse-card flex flex-col" id="spend-chart-container">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-display font-bold text-sm text-neutral-900 dark:text-zinc-100">Spend Analysis</h3>
          <p className="text-[9px] text-neutral-500 dark:text-zinc-500 font-bold uppercase tracking-wider font-display">Historical outlay</p>
        </div>
        <select
          id="chart-type-selector"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as any)}
          className="bg-neutral-100 dark:bg-zinc-800/80 hover:bg-neutral-200 dark:hover:bg-zinc-700/80 text-[10px] font-bold border border-neutral-200 dark:border-zinc-800/60 rounded-xl px-2.5 py-1.5 text-neutral-700 dark:text-zinc-300 outline-none transition-all focus:ring-1 focus:ring-emerald-500/50 cursor-pointer"
        >
          <option value="weekly">7-Day Trend</option>
          <option value="categories">Top Categories</option>
        </select>
      </div>

      {/* Dynamic Graph Visual with Hover State */}
      <div className="trend-bar-wrapper px-2">
        {activeData.map((d, index) => {
          const isHighest = d.amount > 0 && d.amount === Math.max(...activeData.map((x) => x.amount));
          
          return (
            <div
              key={index}
              className="flex-1 flex flex-col items-center group relative h-full justify-end cursor-pointer"
            >
              {/* Tooltip on Hover */}
              <div className="absolute -top-7 bg-neutral-950/90 dark:bg-zinc-950/90 text-[9px] font-bold text-white dark:text-zinc-100 px-2 py-1 rounded-lg border border-neutral-200/10 dark:border-zinc-800/80 opacity-0 group-hover:opacity-100 group-hover:-translate-y-1 transition-all duration-200 ease-out whitespace-nowrap pointer-events-none z-10 shadow-lg backdrop-blur-sm font-mono">
                {formatCurrency(d.amount)}
              </div>

              {/* Bar using custom selectors */}
              <div
                className={`w-full trend-bar ${
                  isHighest ? "bar-highest" : "bar-normal"
                } hover:scale-x-[1.03] transition-all`}
                style={{ height: `${d.percent}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Grid labels */}
      <div className="flex justify-between mt-3 text-[9px] text-neutral-400 dark:text-zinc-500 font-bold uppercase tracking-wider font-display">
        {activeData.map((d, index) => (
          <span key={index} className="flex-1 text-center truncate px-0.5">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
