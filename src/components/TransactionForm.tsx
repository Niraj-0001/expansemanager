import React, { useState } from "react";
import { Transaction, TransactionType } from "../types";
import { 
  Utensils, Car, Zap, Film, HeartPulse, ShoppingBag, 
  Home, HelpCircle, Banknote, TrendingUp, Plus, Calendar, CreditCard, Tag, X, Cpu 
} from "lucide-react";

interface TransactionFormProps {
  onAddTransaction: (transaction: Omit<Transaction, "id">) => void;
  onCancel?: () => void;
}

export const CATEGORIES = [
  { id: "Food", name: "Food", type: "expense", icon: "Utensils", color: "orange", bg: "bg-orange-50 dark:bg-orange-950/20", border: "border-orange-200 dark:border-orange-800/40", text: "text-orange-600 dark:text-orange-400" },
  { id: "Transport", name: "Transport", type: "expense", icon: "Car", color: "blue", bg: "bg-blue-50 dark:bg-blue-950/20", border: "border-blue-200 dark:border-blue-800/40", text: "text-blue-600 dark:text-blue-400" },
  { id: "Utilities", name: "Utilities", type: "expense", icon: "Zap", color: "yellow", bg: "bg-yellow-50 dark:bg-yellow-950/20", border: "border-yellow-200 dark:border-yellow-800/40", text: "text-yellow-600 dark:text-yellow-400" },
  { id: "Entertainment", name: "Entertainment", type: "expense", icon: "Film", color: "purple", bg: "bg-purple-50 dark:bg-purple-950/20", border: "border-purple-200 dark:border-purple-800/40", text: "text-purple-600 dark:text-purple-400" },
  { id: "Health", name: "Health", type: "expense", icon: "HeartPulse", color: "red", bg: "bg-red-50 dark:bg-red-950/20", border: "border-red-200 dark:border-red-800/40", text: "text-red-600 dark:text-red-400" },
  { id: "Shopping", name: "Shopping", type: "expense", icon: "ShoppingBag", color: "pink", bg: "bg-pink-50 dark:bg-pink-950/20", border: "border-pink-200 dark:border-pink-800/40", text: "text-pink-600 dark:text-pink-400" },
  { id: "Housing", name: "Housing", type: "expense", icon: "Home", color: "indigo", bg: "bg-indigo-50 dark:bg-indigo-950/20", border: "border-indigo-200 dark:border-indigo-800/40", text: "text-indigo-600 dark:text-indigo-400" },
  { id: "Salary", name: "Salary", type: "income", icon: "Banknote", color: "emerald", bg: "bg-emerald-50 dark:bg-emerald-950/20", border: "border-emerald-200 dark:border-emerald-800/40", text: "text-emerald-600 dark:text-emerald-400" },
  { id: "Investment", name: "Investment", type: "income", icon: "TrendingUp", color: "teal", bg: "bg-teal-50 dark:bg-teal-950/20", border: "border-teal-200 dark:border-teal-800/40", text: "text-teal-600 dark:text-teal-400" },
  { id: "Production", name: "Production", type: "expense", icon: "Cpu", color: "cyan", bg: "bg-cyan-50 dark:bg-cyan-950/20", border: "border-cyan-200 dark:border-cyan-800/40", text: "text-cyan-600 dark:text-cyan-400" },
  { id: "Others", name: "Others", type: "expense", icon: "HelpCircle", color: "gray", bg: "bg-gray-50 dark:bg-gray-950/20", border: "border-gray-200 dark:border-gray-800/40", text: "text-gray-600 dark:text-gray-400" },
];

export const getCategoryIcon = (iconOrCategoryName: string, className = "w-4 h-4") => {
  switch (iconOrCategoryName) {
    case "Utensils":
    case "Food":
      return <Utensils className={className} />;
    case "Car":
    case "Transport":
      return <Car className={className} />;
    case "Zap":
    case "Utilities":
      return <Zap className={className} />;
    case "Film":
    case "Entertainment":
      return <Film className={className} />;
    case "HeartPulse":
    case "Health":
      return <HeartPulse className={className} />;
    case "ShoppingBag":
    case "Shopping":
      return <ShoppingBag className={className} />;
    case "Home":
    case "Housing":
      return <Home className={className} />;
    case "Banknote":
    case "Salary":
      return <Banknote className={className} />;
    case "TrendingUp":
    case "Investment":
      return <TrendingUp className={className} />;
    case "Cpu":
    case "Production":
      return <Cpu className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
};

export default function TransactionForm({ onAddTransaction, onCancel }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<Transaction["paymentMethod"]>("UPI");
  const [notes, setNotes] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0 || !description.trim()) {
      return;
    }

    onAddTransaction({
      amount: parseFloat(amount),
      category,
      type,
      date,
      description: description.trim(),
      paymentMethod,
      notes: notes.trim() || undefined,
    });

    // Reset fields
    setAmount("");
    setDescription("");
    setNotes("");
  };

  const filteredCategories = CATEGORIES.filter((c) => {
    if (type === "expense") {
      return c.type === "expense";
    } else {
      return c.type === "income";
    }
  });

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === "expense") {
      setCategory("Food");
    } else {
      setCategory("Salary");
    }
  };

  return (
    <div className="expanse-card relative" id="transaction-form-container">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          id="close-transaction-form-btn"
          className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer"
          title="Close Form"
        >
          <X className="w-4.5 h-4.5" />
        </button>
      )}
      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4 flex items-center gap-2 pr-10">
        <Plus className="w-5 h-5 text-neutral-500" />
        Log Transaction
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type Selector (Expense vs Income) */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 dark:bg-neutral-800/60 rounded-xl">
          <button
            type="button"
            id="type-expense-btn"
            onClick={() => handleTypeChange("expense")}
            className={`py-2 text-sm font-medium rounded-lg transition-all ${
              type === "expense"
                ? "bg-white dark:bg-neutral-700 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            id="type-income-btn"
            onClick={() => handleTypeChange("income")}
            className={`py-2 text-sm font-medium rounded-lg transition-all ${
              type === "income"
                ? "bg-white dark:bg-neutral-700 text-emerald-600 dark:text-emerald-400 shadow-sm"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
            }`}
          >
            Income
          </button>
        </div>

        {/* Amount Input */}
        <div>
          <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
            Amount (INR)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 text-lg font-medium">
              ₹
            </span>
            <input
              type="number"
              step="0.01"
              id="tx-amount-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:border-transparent transition-all"
              required
            />
          </div>
        </div>

        {/* Description Input */}
        <div>
          <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
            Description
          </label>
          <input
            type="text"
            id="tx-desc-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Grocery shopping, Uber ride, Coffee"
            className="w-full px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:border-transparent transition-all"
            required
          />
        </div>

        {/* Category Selector Grid */}
        <div>
          <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
            Category
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {filteredCategories.map((c) => {
              const isSelected = category === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  id={`category-btn-${c.id}`}
                  onClick={() => setCategory(c.id)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all ${
                    isSelected
                      ? `${c.bg} ${c.border} ${c.text} ring-2 ring-neutral-900/10 dark:ring-white/10 font-medium scale-[1.03]`
                      : "border-neutral-100 dark:border-neutral-800/40 bg-transparent text-neutral-400 dark:text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                  }`}
                >
                  <div className="mb-1">{getCategoryIcon(c.icon, "w-5 h-5")}</div>
                  <span className="text-[10px] tracking-tight truncate w-full text-center">
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Payment Method Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-neutral-400" />
              Date
            </label>
            <input
              type="date"
              id="tx-date-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:border-transparent text-xs transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1 flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-neutral-400" />
              Payment
            </label>
            <select
              id="tx-payment-input"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:border-transparent text-xs transition-all"
            >
              <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
              <option value="Transfer">Transfer</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-neutral-400" />
            Notes (Optional)
          </label>
          <input
            type="text"
            id="tx-notes-input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add memo or tag..."
            className="w-full px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-200 focus:border-transparent text-xs transition-all"
          />
        </div>

        <button
          type="submit"
          id="tx-submit-btn"
          className="w-full mt-2 py-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 font-medium transition-all shadow-sm flex items-center justify-center gap-2"
        >
          Add {type === "expense" ? "Expense" : "Income"}
        </button>
      </form>
    </div>
  );
}
