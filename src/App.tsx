import React, { useState, useEffect } from "react";
import { Transaction, Budget, FinancialStats } from "./types";
import MetricCard from "./components/MetricCard";
import TransactionForm, { CATEGORIES } from "./components/TransactionForm";
import TransactionList from "./components/TransactionList";
import AiQuickAdd from "./components/AiQuickAdd";
import BudgetList from "./components/BudgetList";
import AiInsights from "./components/AiInsights";
import AiFinancialCoach from "./components/AiFinancialCoach";
import SpendChart from "./components/SpendChart";
import { Plus, LayoutDashboard, History, Sliders, Sparkles, MessageSquare, PlusCircle, MinusCircle, Wallet, LogOut, Sun, Moon } from "lucide-react";

// Pre-seeded transactions for high-quality dashboard look on first load
const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    amount: 18000.00,
    category: "Housing",
    type: "expense",
    date: "2026-06-01",
    description: "Monthly Rent Payment",
    paymentMethod: "Transfer",
    notes: "Direct deposit draft"
  },
  {
    id: "tx-2",
    amount: 75000.00,
    category: "Salary",
    type: "income",
    date: "2026-06-20",
    description: "Freelance Project Payment",
    paymentMethod: "Transfer",
    notes: "Contract mobile app design"
  },
  {
    id: "tx-3",
    amount: 2450.00,
    category: "Shopping",
    type: "expense",
    date: "2026-06-23",
    description: "Supermarket Groceries & Supplies",
    paymentMethod: "Card",
    notes: "Scanned Receipt"
  },
  {
    id: "tx-4",
    amount: 499.00,
    category: "Entertainment",
    type: "expense",
    date: "2026-06-18",
    description: "Netflix Premium Plan",
    paymentMethod: "Card",
    notes: "Autopay recurrent"
  },
  {
    id: "tx-5",
    amount: 1850.00,
    category: "Utilities",
    type: "expense",
    date: "2026-06-22",
    description: "Electricity Bill",
    paymentMethod: "Card"
  }
];

const INITIAL_BUDGETS: Budget[] = [
  { category: "Food", limit: 12000, spent: 0, color: "orange", icon: "Utensils" },
  { category: "Transport", limit: 5000, spent: 0, color: "blue", icon: "Car" },
  { category: "Utilities", limit: 6000, spent: 1850.00, color: "yellow", icon: "Zap" },
  { category: "Entertainment", limit: 3000, spent: 499.00, color: "purple", icon: "Film" },
  { category: "Health", limit: 4000, spent: 0, color: "red", icon: "HeartPulse" },
  { category: "Shopping", limit: 10000, spent: 2450.00, color: "pink", icon: "ShoppingBag" },
  { category: "Housing", limit: 25000, spent: 18000.00, color: "indigo", icon: "Home" },
  { category: "Production", limit: 8000, spent: 0, color: "cyan", icon: "Cpu" },
  { category: "Others", limit: 5000, spent: 0, color: "gray", icon: "HelpCircle" },
];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem("expanse_transactions");
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem("expanse_budgets");
    return saved ? JSON.parse(saved) : INITIAL_BUDGETS;
  });

  // Current selected tab on the main container
  const [activeTab, setActiveTab] = useState<"history" | "budgets" | "insights" | "coach">("history");

  // Show manual transaction addition overlay/form toggle
  const [showManualForm, setShowManualForm] = useState(false);

  // Theme support
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("wealthwiser-theme");
    return (saved === "light" || saved === "dark") ? saved : "light";
  });

  useEffect(() => {
    localStorage.setItem("wealthwiser-theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem("expanse_transactions", JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem("expanse_budgets", JSON.stringify(budgets));
  }, [budgets]);

  // Recalculate spending per budget whenever transactions or budgets update
  useEffect(() => {
    setBudgets((prevBudgets) => {
      return prevBudgets.map((b) => {
        // Calculate spent for this category in the current month/overall logged items
        const spentVal = transactions
          .filter((t) => t.category === b.category && t.type === "expense")
          .reduce((sum, current) => sum + current.amount, 0);
        return {
          ...b,
          spent: parseFloat(spentVal.toFixed(2)),
        };
      });
    });
  }, [transactions]);

  // Calculate high-level financial stats
  const calculateStats = (): FinancialStats => {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((tx) => {
      if (tx.type === "income") {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
      }
    });

    const balance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpense,
      balance,
      savingsRate: Math.max(savingsRate, 0),
    };
  };

  const stats = calculateStats();

  const handleAddTransaction = (newTx: Omit<Transaction, "id">) => {
    const transaction: Transaction = {
      ...newTx,
      id: "tx-" + Date.now(),
    };

    setTransactions((prev) => [transaction, ...prev]);
    setShowManualForm(false);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  const handleUpdateBudget = (category: string, newLimit: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.category === category ? { ...b, limit: newLimit } : b))
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  return (
    <div className={`${theme} min-h-screen flex flex-col font-sans overflow-x-hidden antialiased transition-colors duration-300 bg-white dark:bg-zinc-950 text-gray-900 dark:text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-900 dark:selection:text-emerald-300 relative`} id="app-root-container">
      {/* Soft Ambient Glows */}
      <div className="absolute top-20 left-1/4 w-[400px] h-[400px] bg-emerald-500/5 dark:bg-emerald-500/[0.015] rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-20 right-1/4 w-[350px] h-[350px] bg-teal-500/5 dark:bg-teal-500/[0.015] rounded-full blur-[100px] pointer-events-none z-0" />

      {/* Premium Elegant Header Navigation */}
      <nav className="h-20 px-4 md:px-8 flex items-center justify-between border-b border-neutral-200/60 dark:border-zinc-800/40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/25 transition-transform hover:scale-105">
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-xl font-display font-bold tracking-tight text-neutral-900 dark:text-zinc-100">
            EXPANSE<span className="text-emerald-500 font-extrabold">.</span>
          </span>
        </div>

        {/* User profile card & Plan details */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Theme Toggler */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-neutral-200/60 dark:border-zinc-800/40 text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition-all shadow-sm cursor-pointer hover:scale-105"
            id="theme-toggler-btn"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <div className="flex items-center gap-3 border-l border-neutral-200 dark:border-zinc-800 pl-3 md:pl-4">
            <div className="hidden sm:block text-right">
              <p className="text-[9px] text-emerald-600 dark:text-emerald-500 font-bold uppercase tracking-widest font-mono leading-none mb-1">Premium Workspace</p>
              <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-200">Niraj Sahani</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-zinc-900 border border-neutral-200/60 dark:border-zinc-700/60 flex items-center justify-center text-sm font-bold text-emerald-600 dark:text-emerald-400 shadow-sm relative group cursor-pointer">
              NS
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-zinc-950 rounded-full" />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col lg:flex-row gap-6 overflow-visible relative z-10">

        {/* Left Column: Core Financial Health Wallet & Analytics */}
        <section className="w-full lg:w-[350px] shrink-0 flex flex-col gap-6" id="dashboard-left-column">
          {/* Wealth Account Wallet Card */}
          <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-6 rounded-3xl shadow-xl shadow-emerald-950/10 dark:shadow-emerald-950/20 relative overflow-hidden group border border-emerald-500/20 hover:scale-[1.01] transition-transform duration-300">
            <div className="absolute -right-4 -top-4 w-28 h-28 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mb-1 font-display">Combined Account Value</p>
            <h2 className="text-3xl font-extrabold text-white tracking-tight mb-6 font-display">
              {formatCurrency(stats.balance)}
            </h2>
            <div className="flex justify-between items-end">
              <div className="text-white/80">
                <p className="text-[8px] uppercase font-bold tracking-widest text-white/50">Workspace ID</p>
                <p className="font-mono tracking-widest text-xs font-semibold text-white">+91 ***** **667</p>
              </div>
              <div className="w-10 h-6 bg-white/20 rounded flex items-center justify-center border border-white/10">
                <div className="w-3 h-3 bg-white/60 rounded-full -mr-1" />
                <div className="w-3 h-3 bg-white/40 rounded-full" />
              </div>
            </div>
          </div>

          {/* Core Mini Metrics (Income vs Spend vs Savings) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
            <MetricCard
              title="Gross Monthly Earnings"
              value={stats.totalIncome}
              type="income"
              subtitle="All salary, contract & investment keys"
            />
            <MetricCard
              title="Accumulated Spending"
              value={stats.totalExpense}
              type="expense"
              subtitle="All verified logged transactions"
            />
            <MetricCard
              title="Monthly Savings Index"
              value={stats.savingsRate}
              type="savings"
              subtitle="Ratio of retained balance"
            />
          </div>

          {/* Dynamic Spend Analytics Trend Component */}
          <SpendChart transactions={transactions} />

          {/* Fast Action Hotkeys */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                setActiveTab("history");
                setShowManualForm(true);
              }}
              id="hotkey-add-income"
              className="bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-neutral-300 dark:hover:border-zinc-700 p-4 rounded-2xl flex flex-col items-center gap-2 group transition-all text-neutral-800 dark:text-zinc-200 shadow-sm cursor-pointer"
            >
              <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:bg-emerald-500 group-hover:text-white dark:group-hover:text-black transition-all">
                <PlusCircle className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold">Manual Log</span>
            </button>
            <button
              onClick={() => {
                setActiveTab("coach");
              }}
              id="hotkey-open-coach"
              className="bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 hover:border-neutral-300 dark:hover:border-zinc-700 p-4 rounded-2xl flex flex-col items-center gap-2 group transition-all text-neutral-800 dark:text-zinc-200 shadow-sm cursor-pointer"
            >
              <div className="p-2 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl group-hover:bg-purple-500 group-hover:text-white dark:group-hover:text-black transition-all">
                <MessageSquare className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold">Consult AI Coach</span>
            </button>
          </div>
        </section>

        {/* Right Column: AI Log Desk, Interactive Tabs Workspace */}
        <section className="flex-1 flex flex-col gap-6" id="dashboard-right-column">
          {/* Master Intelligent Entry Desk */}
          <AiQuickAdd onAddTransaction={handleAddTransaction} />

          {/* Tab Selection Header Row */}
          <div className="bg-white dark:bg-zinc-900/30 border border-neutral-200 dark:border-zinc-800/80 rounded-[28px] overflow-hidden flex flex-col flex-1 shadow-sm">
            <div className="p-4 md:p-6 border-b border-neutral-200 dark:border-zinc-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-zinc-100">Financial Hub</h2>
                <p className="text-xs text-neutral-500 mt-0.5 font-medium">Realtime intelligence & history ledger</p>
              </div>

              {/* Responsive Navigation Pill Bar */}
              <div className="flex flex-wrap sm:flex-nowrap gap-1 bg-neutral-100 dark:bg-zinc-950 p-1 rounded-xl w-full sm:w-auto justify-start border border-neutral-200 dark:border-zinc-900">
                <button
                  onClick={() => setActiveTab("history")}
                  id="tab-btn-history"
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === "history"
                      ? "bg-white dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Ledger
                </button>
                <button
                  onClick={() => setActiveTab("budgets")}
                  id="tab-btn-budgets"
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === "budgets"
                      ? "bg-white dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Budgets
                </button>
                <button
                  onClick={() => setActiveTab("insights")}
                  id="tab-btn-insights"
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === "insights"
                      ? "bg-white dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Insights
                </button>
                <button
                  onClick={() => setActiveTab("coach")}
                  id="tab-btn-coach"
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === "coach"
                      ? "bg-white dark:bg-zinc-800 text-neutral-900 dark:text-zinc-100 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Coach
                </button>
              </div>
            </div>

            {/* Dynamic Content Panel rendering based on selection */}
            <div className="flex-1 p-4 md:p-6">
              {activeTab === "history" && (
                <div className="space-y-6">
                  {/* Manual entry form expansion drawer */}
                  {showManualForm ? (
                    <div className="animate-slideDown">
                      <TransactionForm
                        onAddTransaction={handleAddTransaction}
                        onCancel={() => setShowManualForm(false)}
                      />
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        onClick={() => setShowManualForm(true)}
                        id="show-manual-form-btn"
                        className="flex items-center gap-1.5 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 text-neutral-700 hover:text-neutral-900 dark:text-zinc-300 dark:hover:text-zinc-100 text-xs font-bold rounded-xl border border-neutral-200 dark:border-zinc-800 transition-all cursor-pointer shadow-sm"
                      >
                        <Plus className="w-4 h-4 text-emerald-500" />
                        Log Manual Entry
                      </button>
                    </div>
                  )}

                  <TransactionList
                    transactions={transactions}
                    onDeleteTransaction={handleDeleteTransaction}
                  />
                </div>
              )}

              {activeTab === "budgets" && (
                <BudgetList
                  budgets={budgets}
                  onUpdateBudget={handleUpdateBudget}
                />
              )}

              {activeTab === "insights" && (
                <AiInsights
                  transactions={transactions}
                  budgets={budgets}
                />
              )}

              {activeTab === "coach" && (
                <AiFinancialCoach
                  transactions={transactions}
                  budgets={budgets}
                />
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Premium Micro-Status Footer Bar */}
      <footer className="h-12 bg-white dark:bg-zinc-950 border-t border-neutral-200 dark:border-zinc-900/60 px-8 flex items-center justify-between text-[9px] text-neutral-500 dark:text-zinc-500 font-bold tracking-widest uppercase mt-auto">
        <div className="flex gap-6">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            Session: Active
          </span>
          <span>Cloud Sync: Optimized</span>
        </div>
        <div>
          Current Time: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </footer>
    </div>
  );
}
