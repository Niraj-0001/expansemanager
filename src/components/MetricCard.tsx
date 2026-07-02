import React from "react";
import { ArrowUpRight, ArrowDownRight, TrendingUp, Wallet } from "lucide-react";
import { motion } from "motion/react";

interface MetricCardProps {
  title: string;
  value: number;
  subtitle?: string;
  type: "income" | "expense" | "balance" | "savings";
}

export default function MetricCard({ title, value, subtitle, type }: MetricCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const getStyles = () => {
    switch (type) {
      case "income":
        return {
          icon: <ArrowUpRight className="w-5 h-5 text-emerald-500" />,
          bgColor: "bg-emerald-500/10",
          textColor: "text-emerald-700 dark:text-emerald-400",
          ringColor: "ring-emerald-500/20",
          badge: "Income",
        };
      case "expense":
        return {
          icon: <ArrowDownRight className="w-5 h-5 text-rose-500" />,
          bgColor: "bg-rose-500/10",
          textColor: "text-rose-700 dark:text-rose-400",
          ringColor: "ring-rose-500/20",
          badge: "Spending",
        };
      case "balance":
        return {
          icon: <Wallet className="w-5 h-5 text-sky-500" />,
          bgColor: "bg-sky-500/10",
          textColor: "text-sky-700 dark:text-sky-400",
          ringColor: "ring-sky-500/20",
          badge: "Net Worth",
        };
      case "savings":
        return {
          icon: <TrendingUp className="w-5 h-5 text-violet-500" />,
          bgColor: "bg-violet-500/10",
          textColor: "text-violet-700 dark:text-violet-400",
          ringColor: "ring-violet-500/20",
          badge: "Savings Rate",
        };
    }
  };

  const styles = getStyles();

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative overflow-hidden expanse-card bg-white/40 dark:bg-zinc-950/40 border border-neutral-200/50 dark:border-zinc-800/40 p-5 shadow-sm"
      id={`metric-card-${type}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-500 dark:text-zinc-400 font-display tracking-tight">
          {title}
        </span>
        <div className={`p-2 rounded-xl ${styles.bgColor} ring-1 ${styles.ringColor} transition-transform group-hover:scale-105`}>
          {styles.icon}
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white font-display">
            {type === "savings" ? `${value.toFixed(1)}%` : formatCurrency(value)}
          </span>
        </div>
        {subtitle && (
          <p className="mt-1.5 text-[10px] text-neutral-400 dark:text-zinc-500 font-medium">
            {subtitle}
          </p>
        )}
      </div>

      {/* Dynamic bottom glow indicators */}
      <div className={`absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent ${
        type === "income"
          ? "via-emerald-500/40"
          : type === "expense"
          ? "via-rose-500/40"
          : type === "balance"
          ? "via-sky-500/40"
          : "via-violet-500/40"
      } to-transparent`} />
    </motion.div>
  );
}
