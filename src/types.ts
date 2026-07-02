export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  amount: number;
  category: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  description: string;
  paymentMethod: "Cash" | "Card" | "Transfer" | "UPI" | "Other";
  tags?: string[];
  notes?: string;
  isAiGenerated?: boolean;
}

export interface Budget {
  category: string;
  limit: number;
  spent: number;
  color: string; // Tailwind class color or hex
  icon: string; // Lucide icon name
}

export interface FinancialStats {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRate: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  offlineFallback?: boolean;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  bgColor: string;
}

export interface ParseResult {
  success: boolean;
  amount?: number;
  description?: string;
  category?: string;
  type?: TransactionType;
  date?: string;
  paymentMethod?: "Cash" | "Card" | "Transfer" | "UPI" | "Other";
  error?: string;
}

export interface ReceiptItem {
  name: string;
  amount: number;
}

export interface ReceiptParseResult {
  success: boolean;
  merchant?: string;
  date?: string;
  total?: number;
  tax?: number;
  items?: ReceiptItem[];
  category?: string;
  confidence?: number;
  error?: string;
}

export interface FinancialInsight {
  headline: string;
  budgetHealthScore: number; // 0 - 100
  generalAdvice: string;
  actionableTips: string[];
}
