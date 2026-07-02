import React, { useState } from "react";
import { Transaction } from "../types";
import { CATEGORIES, getCategoryIcon } from "./TransactionForm";
import { 
  Search, Trash2, Calendar, CreditCard, Sparkles, 
  Receipt, FileText, ArrowUpDown, Smartphone, Coins, Wallet, Download 
} from "lucide-react";
import { jsPDF } from "jspdf";

interface TransactionListProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
}

type SortField = "date" | "amount";
type SortOrder = "asc" | "desc";

export default function TransactionList({ transactions, onDeleteTransaction }: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "expense" | "income">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Format currency in INR
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  // Format date nicely
  const formatDate = (dateStr: string) => {
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return d.toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // Process and filter transactions
  const filteredTransactions = transactions
    .filter((tx) => {
      const matchesSearch =
        tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (tx.notes && tx.notes.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesType = typeFilter === "all" || tx.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || tx.category === categoryFilter;

      return matchesSearch && matchesType && matchesCategory;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === "date") {
        comparison = a.date.localeCompare(b.date);
      } else {
        comparison = a.amount - b.amount;
      }
      return sortOrder === "desc" ? -comparison : comparison;
    });

  // Unique categories actually present in current transaction types
  const availableCategoriesForFilter = CATEGORIES.map((c) => c.name);

  // Dynamic payment icon helper
  const getPaymentIcon = (method: string) => {
    switch (method) {
      case "UPI":
        return <Smartphone className="w-3.5 h-3.5 text-sky-500" />;
      case "Card":
        return <CreditCard className="w-3.5 h-3.5 text-emerald-500" />;
      case "Cash":
        return <Coins className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <Wallet className="w-3.5 h-3.5 text-neutral-400" />;
    }
  };

  // Export transaction list to PDF beautifully
  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Summary calculations of current visible list
    const totals = filteredTransactions.reduce((acc, curr) => {
      if (curr.type === "expense") acc.expenses += curr.amount;
      else acc.income += curr.amount;
      return acc;
    }, { income: 0, expenses: 0 });

    const netBal = totals.income - totals.expenses;
    const statementRef = `ST-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Draw Rows Phase (We start drawing rows and record the pagination)
    let y = 82;
    filteredTransactions.forEach((tx, idx) => {
      // Add a new page if list exceeds page dimensions
      if (y > 268) {
        doc.addPage();
        y = 34;
      }
      
      // Zebra striping for odd rows
      if (idx % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(15, y - 5.5, 180, 8, "F");
      }
      
      const formattedDate = new Date(tx.date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(39, 39, 42); // zinc-800
      doc.text(formattedDate, 15, y);
      
      // Responsive description text: limit to 35 chars to avoid overlapping column
      const desc = tx.description.length > 38 ? tx.description.substring(0, 35) + "..." : tx.description;
      doc.text(desc, 42, y);
      
      doc.setTextColor(82, 82, 91); // zinc-600
      doc.text(tx.category, 110, y);
      doc.text(tx.paymentMethod, 145, y);
      
      const amountStr = `${tx.type === "expense" ? "-" : "+"} Rs. ${tx.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
      if (tx.type === "expense") {
        doc.setTextColor(225, 29, 72); // rose-600
        doc.setFont("helvetica", "bold");
      } else {
        doc.setTextColor(16, 185, 129); // emerald-500
        doc.setFont("helvetica", "bold");
      }
      // Right-aligned amount for neat grid formatting
      doc.text(amountStr, 195, y, { align: "right" });
      
      // Reset text style to normal
      doc.setFont("helvetica", "normal");
      doc.setTextColor(39, 39, 42);
      
      // Bottom divider line for row
      doc.setDrawColor(244, 244, 245); // zinc-100
      doc.setLineWidth(0.2);
      doc.line(15, y + 2.5, 195, y + 2.5);
      
      y += 8;
    });

    // 2. Layout Decorator Phase (Draw headers, footers, card elements on each generated page)
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      
      // ---- FOOTER ----
      doc.setDrawColor(228, 228, 231); // zinc-200
      doc.setLineWidth(0.3);
      doc.line(15, 280, 195, 280);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(161, 161, 170); // zinc-400
      doc.text("WealthWiser Financial Statement  |  Confidential  |  Auto-Generated", 15, 287);
      doc.text(`Page ${i} of ${totalPages}`, 195, 287, { align: "right" });
      
      // ---- HEADER ----
      if (i === 1) {
        // Dark primary header banner (Zinc-900 look)
        doc.setFillColor(24, 24, 27); 
        doc.rect(0, 0, 210, 38, "F");
        
        // Brand logo
        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);
        doc.setTextColor(255, 255, 255);
        doc.text("EXPANSE", 15, 22);
        
        // Highlight dot in emerald green
        doc.setFillColor(16, 185, 129);
        doc.circle(53, 16.5, 1.2, "F");
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(161, 161, 170); // zinc-400
        doc.text("PREMIUM LEDGER ACCOUNT STATEMENT", 15, 30);
        
        // User Metadata block (Right side)
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.text("HOLDER: NIRAJ SAHANI", 195, 18, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(212, 212, 216); // zinc-300
        doc.text(`DATE: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}`, 195, 24, { align: "right" });
        doc.text(`REF: ${statementRef}`, 195, 30, { align: "right" });
        
        // Premium Summary Card (y = 44 to 64)
        doc.setFillColor(252, 252, 253); // zinc-50
        doc.setDrawColor(228, 228, 231); // zinc-200
        doc.setLineWidth(0.4);
        doc.roundedRect(15, 44, 180, 20, 2, 2, "FD");
        
        // Summary Card Column 1: Total Income
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(113, 113, 122); // zinc-500
        doc.text("TOTAL INCOME", 22, 51);
        doc.setFontSize(10.5);
        doc.setTextColor(16, 185, 129); // emerald-500
        doc.text(`+ Rs. ${totals.income.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, 22, 59);
        
        // Summary Card Column 2: Total Spent
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(113, 113, 122); // zinc-500
        doc.text("TOTAL SPENDING", 85, 51);
        doc.setFontSize(10.5);
        doc.setTextColor(225, 29, 72); // rose-600
        doc.text(`- Rs. ${totals.expenses.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, 85, 59);
        
        // Summary Card Column 3: Net Balance
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(113, 113, 122); // zinc-500
        doc.text("NET WORKSPACE VALUE", 145, 51);
        doc.setFontSize(10.5);
        if (netBal >= 0) {
          doc.setTextColor(16, 185, 129); // emerald-500
          doc.text(`+ Rs. ${netBal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, 145, 59);
        } else {
          doc.setTextColor(225, 29, 72); // rose-600
          doc.text(`- Rs. ${Math.abs(netBal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, 145, 59);
        }
        
        // Table Column Headers (y = 74)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(113, 113, 122); // zinc-500
        doc.text("DATE", 15, 75);
        doc.text("DESCRIPTION", 42, 75);
        doc.text("CATEGORY", 110, 75);
        doc.text("METHOD", 145, 75);
        doc.text("AMOUNT", 195, 75, { align: "right" });
        
        doc.setDrawColor(161, 161, 170); // zinc-400
        doc.setLineWidth(0.4);
        doc.line(15, 78, 195, 78);
      } else {
        // Page > 1 Header (Compact)
        doc.setFillColor(24, 24, 27); // zinc-900
        doc.rect(0, 0, 210, 15, "F");
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text("EXPANSE", 15, 10);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(212, 212, 216); // zinc-300
        doc.text(`STATEMENT REF: ${statementRef}`, 195, 10, { align: "right" });
        
        // Table Column Headers on subsequent pages (y = 24)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(113, 113, 122); // zinc-500
        doc.text("DATE", 15, 25);
        doc.text("DESCRIPTION", 42, 25);
        doc.text("CATEGORY", 110, 25);
        doc.text("METHOD", 145, 25);
        doc.text("AMOUNT", 195, 25, { align: "right" });
        
        doc.setDrawColor(161, 161, 170); // zinc-400
        doc.setLineWidth(0.4);
        doc.line(15, 28, 195, 28);
      }
    }
    
    // Save generated file
    doc.save(`WealthWiser_Ledger_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  return (
    <div className="expanse-card" id="transaction-list-container">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
            Transactions Ledger
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Browse, search, and manage payments for <strong className="text-emerald-600 dark:text-emerald-400">Niraj Sahani</strong>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          {/* PDF Export Button */}
          <button
            onClick={exportToPDF}
            id="export-pdf-btn"
            className="flex items-center justify-center gap-2 px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all w-full sm:w-auto"
            title="Export to PDF"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Statement</span>
          </button>

          {/* Quick Type Filter Pill Buttons */}
          <div className="flex bg-neutral-100 dark:bg-neutral-800/60 p-1 rounded-xl w-full sm:w-auto justify-between">
            <button
              id="filter-type-all"
              onClick={() => setTypeFilter("all")}
              className={`flex-1 sm:flex-none px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                typeFilter === "all"
                  ? "bg-white dark:bg-zinc-700 text-neutral-950 dark:text-white shadow-sm"
                  : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              }`}
            >
              All
            </button>
            <button
              id="filter-type-expense"
              onClick={() => setTypeFilter("expense")}
              className={`flex-1 sm:flex-none px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                typeFilter === "expense"
                  ? "bg-white dark:bg-zinc-700 text-rose-600 dark:text-rose-400 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              }`}
            >
              Expenses
            </button>
            <button
              id="filter-type-income"
              onClick={() => setTypeFilter("income")}
              className={`flex-1 sm:flex-none px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                typeFilter === "income"
                  ? "bg-white dark:bg-zinc-700 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
              }`}
            >
              Income
            </button>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            id="tx-search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search transactions..."
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-zinc-900/40 text-neutral-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium placeholder-neutral-400 dark:placeholder-neutral-500"
          />
        </div>

        {/* Category Filter */}
        <div>
          <select
            id="tx-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-zinc-900/40 text-neutral-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all font-semibold cursor-pointer"
          >
            <option value="all">All Categories</option>
            {availableCategoriesForFilter.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Controls */}
        <div className="flex gap-2">
          <button
            id="sort-date-btn"
            onClick={() => handleSort("date")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs rounded-xl border transition-all cursor-pointer ${
              sortField === "date"
                ? "border-neutral-900 dark:border-emerald-500/30 bg-neutral-100 dark:bg-zinc-800/80 text-neutral-950 dark:text-white font-semibold shadow-sm"
                : "border-neutral-200 dark:border-zinc-800/60 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-zinc-850/40"
            }`}
          >
            Date
            <ArrowUpDown className="w-3 h-3 text-neutral-400" />
            {sortField === "date" && (
              <span className="text-[9px] text-neutral-400 font-mono">
                ({sortOrder === "desc" ? "New" : "Old"})
              </span>
            )}
          </button>

          <button
            id="sort-amount-btn"
            onClick={() => handleSort("amount")}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs rounded-xl border transition-all cursor-pointer ${
              sortField === "amount"
                ? "border-neutral-900 dark:border-emerald-500/30 bg-neutral-100 dark:bg-zinc-800/80 text-neutral-950 dark:text-white font-semibold shadow-sm"
                : "border-neutral-200 dark:border-zinc-800/60 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-zinc-850/40"
            }`}
          >
            Amount
            <ArrowUpDown className="w-3 h-3 text-neutral-400" />
            {sortField === "amount" && (
              <span className="text-[9px] text-neutral-400 font-mono">
                ({sortOrder === "desc" ? "High" : "Low"})
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      {filteredTransactions.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-neutral-100 dark:border-neutral-800/60 rounded-2xl" id="empty-ledger-view">
          <FileText className="w-8 h-8 text-neutral-300 dark:text-neutral-700 mx-auto mb-3" />
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">No transactions found matching your criteria</p>
          <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1">Try resetting filters or typing a different search query</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 text-xs font-semibold text-neutral-400 dark:text-neutral-500 pb-3">
                <th className="py-3 pr-4">Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 pl-4 text-right w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((tx) => {
                const categoryObj = CATEGORIES.find((c) => c.name === tx.category) || CATEGORIES[CATEGORIES.length - 1];

                return (
                  <tr
                    key={tx.id}
                    id={`tx-row-${tx.id}`}
                    className="border-b border-neutral-100 dark:border-neutral-800/40 hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition-all text-xs text-neutral-800 dark:text-neutral-200 group"
                  >
                    {/* Description */}
                    <td className="py-3.5 pr-4 max-w-[200px] md:max-w-[280px]">
                      <div className="flex flex-col">
                        <span className="font-semibold text-neutral-900 dark:text-white truncate">
                          {tx.description}
                        </span>
                        {tx.notes && (
                          <span className="text-[10px] text-neutral-400 dark:text-neutral-500 truncate mt-0.5">
                            {tx.notes}
                          </span>
                        )}
                        <div className="flex gap-1.5 mt-1">
                          {tx.isAiGenerated && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-medium bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-full ring-1 ring-indigo-500/10">
                              <Sparkles className="w-2.5 h-2.5" />
                              AI Add
                            </span>
                          )}
                          {tx.notes?.includes("Scanned Receipt") && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-medium bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 px-1.5 py-0.5 rounded-full ring-1 ring-violet-500/10">
                              <Receipt className="w-2.5 h-2.5" />
                              OCR Scan
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium ${categoryObj.bg} ${categoryObj.text}`}>
                        {getCategoryIcon(categoryObj.icon, "w-3 h-3")}
                        {tx.category}
                      </span>
                    </td>

                    {/* Details (Date & Payment) */}
                    <td className="py-3.5 px-4 text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                      <div className="flex flex-col gap-1 text-[10px]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                          {formatDate(tx.date)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {getPaymentIcon(tx.paymentMethod)}
                          <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                            {tx.paymentMethod}
                          </span>
                        </span>
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 text-right">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === "expense"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {tx.type === "expense" ? "-" : "+"}
                        {formatCurrency(tx.amount)}
                      </span>
                    </td>

                    {/* Delete */}
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="p-1.5 text-neutral-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                        title="Delete transaction"
                        id={`delete-btn-${tx.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
