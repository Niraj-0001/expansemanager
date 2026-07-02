import React, { useState, useRef } from "react";
import { Sparkles, Receipt, Loader2, ArrowRight, Check, X, AlertCircle } from "lucide-react";
import { Transaction } from "../types";

interface AiQuickAddProps {
  onAddTransaction: (transaction: Omit<Transaction, "id"> & { isAiGenerated?: boolean }) => void;
}

export default function AiQuickAdd({ onAddTransaction }: AiQuickAddProps) {
  const [inputText, setInputText] = useState("");
  const [isParsingText, setIsParsingText] = useState(false);
  const [isParsingReceipt, setIsParsingReceipt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Suggested preview for parsed item
  const [parsedPreview, setParsedPreview] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setIsParsingText(true);
    setError(null);
    setParsedPreview(null);

    try {
      const response = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText.trim(),
          localTime: new Date().toISOString(),
        }),
      });

      const res = await response.json();
      if (res.success && res.data) {
        setParsedPreview({
          ...res.data,
          sourceText: inputText,
          isReceipt: false,
          offlineFallback: res.offlineFallback
        });
        setError(null);
      } else {
        setError(res.error || "Failed to analyze expense text.");
      }
    } catch (err: any) {
      setError(err.message || "Network error. Please try again.");
    } finally {
      setIsParsingText(false);
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit (keep under 5MB for fast base64 transfer)
    if (file.size > 5 * 1024 * 1024) {
      setError("Receipt image is too large. Please upload an image under 5MB.");
      return;
    }

    setIsParsingReceipt(true);
    setError(null);
    setParsedPreview(null);

    try {
      // Convert to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        
        try {
          const response = await fetch("/api/ai/receipt", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageBase64: base64data,
              mimeType: file.type,
            }),
          });

          const res = await response.json();
          if (res.success && res.data) {
            const data = res.data;
            setParsedPreview({
              amount: data.total || 0,
              description: data.merchant || "Scanned Receipt",
              category: data.category || "Others",
              type: "expense",
              date: data.date || new Date().toISOString().split("T")[0],
              paymentMethod: "Card",
              notes: `Scanned Receipt. ${data.items ? data.items.map((i: any) => `${i.name} (₹${i.amount})`).join(", ") : ""}`,
              isReceipt: true,
              items: data.items || [],
              offlineFallback: res.offlineFallback
            });
            setError(null);
          } else {
            setError(res.error || "Could not parse receipt contents.");
          }
        } catch (err: any) {
          setError("Network error while connecting to scanner.");
        } finally {
          setIsParsingReceipt(false);
        }
      };
    } catch (err) {
      setError("Error reading file.");
      setIsParsingReceipt(false);
    }
  };

  const confirmTransaction = () => {
    if (!parsedPreview) return;
    
    onAddTransaction({
      amount: parsedPreview.amount,
      description: parsedPreview.description,
      category: parsedPreview.category,
      type: parsedPreview.type,
      date: parsedPreview.date,
      paymentMethod: parsedPreview.paymentMethod || "Card",
      notes: parsedPreview.notes,
      isAiGenerated: true
    });

    setParsedPreview(null);
    setInputText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const discardPreview = () => {
    setParsedPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="bg-white dark:bg-zinc-900/60 border border-neutral-200/80 dark:border-zinc-800/80 rounded-2xl p-6 shadow-sm" id="ai-quick-add-container">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-zinc-100">AI Intelligent Log</h3>
            <p className="text-[10px] text-neutral-500 dark:text-zinc-400 font-medium">Type naturally or upload a receipt scan</p>
          </div>
        </div>
        
        {/* Receipt Upload Trigger */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isParsingReceipt || isParsingText}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700/80 disabled:opacity-50 border border-neutral-200 dark:border-zinc-700/50 rounded-xl text-xs font-semibold text-neutral-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm"
          title="Upload receipt image for OCR scan"
          id="receipt-scan-trigger-btn"
        >
          {isParsingReceipt ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
          ) : (
            <Receipt className="w-3.5 h-3.5 text-neutral-500 dark:text-zinc-400" />
          )}
          {isParsingReceipt ? "Scanning..." : "Scan Receipt"}
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleReceiptUpload}
          accept="image/*"
          className="hidden"
          id="receipt-file-input"
        />
      </div>

      {/* Natural Language Input Form */}
      <form onSubmit={handleTextParse} className="relative flex items-center">
        <input
          type="text"
          id="ai-text-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="e.g. Spent ₹2500 on groceries this morning"
          className="w-full bg-neutral-50 dark:bg-zinc-950/80 border border-neutral-200 dark:border-zinc-800/80 rounded-xl pl-4 pr-12 py-3 text-xs text-neutral-900 dark:text-zinc-100 placeholder-neutral-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
          disabled={isParsingText || isParsingReceipt}
        />
        <button
          type="submit"
          id="ai-submit-btn"
          disabled={!inputText.trim() || isParsingText || isParsingReceipt}
          className="absolute right-2 p-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-200 dark:disabled:bg-zinc-800 disabled:text-neutral-400 dark:disabled:text-zinc-500 text-black rounded-lg transition-all"
        >
          {isParsingText ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5" />
          )}
        </button>
      </form>

      {/* Error State */}
      {error && (
        <div className="mt-3 flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* AI Parsed Results Modal / Drawer Preview */}
      {parsedPreview && (
        <div className="mt-4 bg-neutral-50 dark:bg-zinc-950/80 border border-neutral-200 dark:border-zinc-800/80 rounded-xl p-4 animate-fadeIn shadow-inner">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-200 dark:border-zinc-900 pb-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 dark:text-emerald-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              AI Parsed Candidate
            </span>
            <span className="text-[10px] text-neutral-500 dark:text-zinc-500 font-mono">{parsedPreview.date}</span>
          </div>

          {parsedPreview.offlineFallback && (
            <div className="mb-3 px-3 py-2 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] rounded-lg flex items-center gap-1.5 leading-snug">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>
                <strong>Offline Smart Parser:</strong> Gemini is busy, but we've used our high-speed offline parsing rules to correctly parse your transaction!
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold text-neutral-900 dark:text-zinc-100">{parsedPreview.description}</span>
              <span className={`text-base font-extrabold ${parsedPreview.type === "expense" ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                {parsedPreview.type === "expense" ? "-" : "+"}₹{parsedPreview.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 text-[10px]">
              <span className="px-2 py-0.5 bg-neutral-200 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 rounded-md font-medium">
                Category: <strong className="text-neutral-900 dark:text-zinc-100">{parsedPreview.category}</strong>
              </span>
              <span className="px-2 py-0.5 bg-neutral-200 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 rounded-md font-medium">
                Method: <strong className="text-neutral-900 dark:text-zinc-100">{parsedPreview.paymentMethod || "Card"}</strong>
              </span>
              <span className="px-2 py-0.5 bg-neutral-200 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 rounded-md font-medium capitalize">
                Type: <strong className={parsedPreview.type === "expense" ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}>{parsedPreview.type}</strong>
              </span>
            </div>

            {/* If receipt itemized breakdown is available */}
            {parsedPreview.items && parsedPreview.items.length > 0 && (
              <div className="bg-neutral-100/50 dark:bg-zinc-900/50 p-2 rounded-lg text-[10px] border border-neutral-200 dark:border-zinc-800/50">
                <span className="font-bold text-neutral-500 dark:text-zinc-400 block mb-1">Receipt Items:</span>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {parsedPreview.items.map((it: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-neutral-700 dark:text-zinc-300">
                      <span>• {it.name}</span>
                      <span className="font-mono">₹{it.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={confirmTransaction}
              id="confirm-ai-add-btn"
              className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all shadow-sm cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Save Transaction
            </button>
            <button
              onClick={discardPreview}
              id="discard-ai-add-btn"
              className="px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-neutral-700 dark:text-zinc-300 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
