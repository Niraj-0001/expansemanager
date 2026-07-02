import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON bodies with 10MB limit for receipt image uploads
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Initialize GoogleGenAI SDK
// API key is fetched from process.env.GEMINI_API_KEY
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Category lookup to normalize names
const VALID_CATEGORIES = [
  "Food",
  "Transport",
  "Utilities",
  "Entertainment",
  "Health",
  "Shopping",
  "Housing",
  "Salary",
  "Investment",
  "Production",
  "Others",
];

// Helper to validate and default API responses
function cleanJsonOutput(text: string): string {
  // Sometimes models wrap json in ```json ... ``` tags
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}

// Robust wrapper with exponential backoff retries for Gemini API calls
async function generateContentWithRetry(params: any, maxRetries = 3, initialDelay = 1200) {
  let delay = initialDelay;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error: any) {
      const errMsg = error.message || "";
      const errStr = typeof error === "object" ? JSON.stringify(error) : String(error);
      
      console.warn(`[Gemini API] Generate content failed (attempt ${attempt}/${maxRetries}). Error: ${errMsg}`);
      
      // Fast-fail if quota exhausted (429) or high demand / overloaded (503)
      const isQuotaExceeded = errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.toLowerCase().includes("quota");
      const isHighDemand = errMsg.includes("503") || errMsg.includes("UNAVAILABLE") || errMsg.toLowerCase().includes("high demand") || errMsg.toLowerCase().includes("temporary");
      
      if (isQuotaExceeded || isHighDemand) {
        console.info(`[Gemini API Info] Quota exceeded or high demand detected. Fast-failing immediately to trigger local rule-engine fallback.`);
        throw error;
      }

      if (attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
  throw new Error("Failed after maximum retries");
}

// Offline Programmatic fallback for parsing natural language expenses
function fallbackParse(text: string, localTime?: string): any {
  const cleanText = text.toLowerCase();
  
  // Extract amount using regex (supporting both ₹ and $ symbols)
  let amount = 0.0;
  const priceRegex = /(?:[\$₹])?\s*(\d+(?:\.\d{1,2})?)/g;
  let match;
  const numbers: number[] = [];
  while ((match = priceRegex.exec(text)) !== null) {
    numbers.push(parseFloat(match[1]));
  }
  
  if (numbers.length > 0) {
    amount = numbers[0];
  }

  let category = "Others";
  let type: "expense" | "income" = "expense";

  if (cleanText.includes("salary") || cleanText.includes("paycheck") || cleanText.includes("income") || cleanText.includes("earned") || cleanText.includes("dividend")) {
    category = "Salary";
    type = "income";
  } else if (cleanText.includes("invest") || cleanText.includes("stock") || cleanText.includes("crypto") || cleanText.includes("bitcoin")) {
    category = "Investment";
    type = "income";
  } else if (cleanText.includes("food") || cleanText.includes("eat") || cleanText.includes("grocery") || cleanText.includes("groceries") || cleanText.includes("sushi") || cleanText.includes("lunch") || cleanText.includes("dinner") || cleanText.includes("starbucks") || cleanText.includes("coffee") || cleanText.includes("restaurant") || cleanText.includes("mcdonald")) {
    category = "Food";
  } else if (cleanText.includes("uber") || cleanText.includes("lyft") || cleanText.includes("taxi") || cleanText.includes("bus") || cleanText.includes("train") || cleanText.includes("subway") || cleanText.includes("gas") || cleanText.includes("car") || cleanText.includes("metro")) {
    category = "Transport";
  } else if (cleanText.includes("rent") || cleanText.includes("mortgage") || cleanText.includes("housing") || cleanText.includes("apartment")) {
    category = "Housing";
  } else if (cleanText.includes("electric") || cleanText.includes("water") || cleanText.includes("internet") || cleanText.includes("utility") || cleanText.includes("utilities") || cleanText.includes("wifi")) {
    category = "Utilities";
  } else if (cleanText.includes("netflix") || cleanText.includes("spotify") || cleanText.includes("movie") || cleanText.includes("game") || cleanText.includes("ticket") || cleanText.includes("cinema") || cleanText.includes("show")) {
    category = "Entertainment";
  } else if (cleanText.includes("doctor") || cleanText.includes("health") || cleanText.includes("hospital") || cleanText.includes("medicine") || cleanText.includes("clinic") || cleanText.includes("dentist")) {
    category = "Health";
  } else if (cleanText.includes("shop") || cleanText.includes("amazon") || cleanText.includes("target") || cleanText.includes("walmart") || cleanText.includes("clothes") || cleanText.includes("shoes") || cleanText.includes("store")) {
    category = "Shopping";
  } else if (cleanText.includes("production") || cleanText.includes("manufactur") || cleanText.includes("hardware") || cleanText.includes("assembly") || cleanText.includes("material") || cleanText.includes("factory")) {
    category = "Production";
  }

  let description = text.replace(/[\$₹]?\d+(?:\.\d{1,2})?/g, "").trim();
  description = description.replace(/\b(spent|earned|for|on|at|this morning|yesterday|last night|last Friday|this week)\b/gi, "").trim();
  description = description.replace(/\s+/g, " ");
  
  if (!description) {
    description = `${category} transaction`;
  } else {
    description = description.charAt(0).toUpperCase() + description.slice(1);
  }

  let paymentMethod: "Cash" | "Card" | "Transfer" | "UPI" | "Other" = "UPI";
  if (cleanText.includes("cash")) {
    paymentMethod = "Cash";
  } else if (cleanText.includes("card") || cleanText.includes("credit") || cleanText.includes("debit") || cleanText.includes("visa")) {
    paymentMethod = "Card";
  } else if (cleanText.includes("transfer") || cleanText.includes("wire") || cleanText.includes("bank")) {
    paymentMethod = "Transfer";
  } else if (cleanText.includes("upi") || cleanText.includes("gpay") || cleanText.includes("phonepe") || cleanText.includes("paytm")) {
    paymentMethod = "UPI";
  }

  let date = new Date().toISOString().split("T")[0];
  if (cleanText.includes("yesterday")) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    date = yesterday.toISOString().split("T")[0];
  }

  return {
    amount,
    description,
    category,
    type,
    date,
    paymentMethod
  };
}

// Offline Programmatic fallback for personal finance insights
function fallbackInsights(transactions: any[], budgets: any[]): any {
  const txs = transactions || [];
  const bgs = budgets || [];

  let totalIncome = 0;
  let totalExpense = 0;
  const spentByCategory: Record<string, number> = {};

  txs.forEach((tx) => {
    if (tx.type === "income") {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      spentByCategory[tx.category] = (spentByCategory[tx.category] || 0) + tx.amount;
    }
  });

  const balance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  let worstCategory = "";
  let worstRatio = 0;
  let isAnyOverspent = false;

  bgs.forEach((b) => {
    if (b.limit > 0) {
      const ratio = b.spent / b.limit;
      if (ratio > worstRatio) {
        worstRatio = ratio;
        worstCategory = b.category;
      }
      if (b.spent > b.limit) {
        isAnyOverspent = true;
      }
    }
  });

  let score = 85;
  if (isAnyOverspent) score -= 20;
  if (savingsRate < 10) score -= 15;
  if (savingsRate > 30) score += 10;
  score = Math.max(15, Math.min(100, score));

  let headline = "Steady As She Goes! Your balance checks out.";
  if (score >= 90) {
    headline = "Stellar Financial Health! Outstanding savings rate.";
  } else if (score < 60) {
    headline = "Action Required: Spending exceeds optimal limit ratios.";
  }

  let generalAdvice = `Your net balance is ₹${balance.toFixed(2)}. You saved ${(savingsRate).toFixed(0)}% of your gross earnings (₹${totalIncome.toFixed(2)}) this cycle. Keeping an eye on recurring categories preserves wealth.`;
  if (worstCategory && worstRatio > 0.8) {
    generalAdvice += ` Note that your ${worstCategory} category is at ${(worstRatio * 100).toFixed(0)}% of its limit.`;
  }

  const tips = [];
  if (worstCategory && worstRatio > 0.8) {
    tips.push(`Scale down ${worstCategory} spending immediately to stay within your preset budget threshold.`);
  } else {
    tips.push("Assign specific monthly limits to your top 3 expense groups to unlock automatic cash reserve growth.");
  }

  if (savingsRate < 20) {
    tips.push("Endeavor to optimize Shopping and miscellaneous bills to aim for a standard 20% savings margin.");
  } else {
    tips.push("Excellent work on savings! Consider routing excess funds into dividend yield options.");
  }

  tips.push("Utilize AI Quick Add consistently to eliminate minor cash tracking leaks.");

  return {
    headline,
    budgetHealthScore: score,
    generalAdvice,
    actionableTips: tips
  };
}

// API Routes

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// 2. Parse natural language description of expense
app.post("/api/ai/parse", async (req, res) => {
  try {
    const { text, localTime } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required for parsing." });
    }

    const systemPrompt = `Analyze this text describing a financial transaction and parse it into a structured transaction object.
Current local time reference is ${localTime || new Date().toISOString()}.
The official currency of this application is Indian Rupee (INR) denoted by the symbol '₹'.

Input text: "${text}"

Rules:
- amount: positive floating point number. If no amount is found, default to 0.0.
- description: clean, concise title of the item or action (e.g. "Sushi lunch" instead of "I spent ₹500 on sushi last night").
- category: match best with one of: Food, Transport, Utilities, Entertainment, Health, Shopping, Salary, Investment, Housing, Production, Others.
- type: "expense" (spending) or "income" (earnings). If ambiguous, default to "expense".
- date: YYYY-MM-DD. Use the local time reference to calculate relative dates like "yesterday", "this morning", "last Friday".
- paymentMethod: select one of: "Cash", "Card", "Transfer", "UPI", "Other". If not specified, default to "UPI" if it sounds like an Indian mobile payment context (gpay, phonepe, upi, qr scan), "Card" if online/abroad, otherwise "Cash".

Respond ONLY with a JSON object of this structure:
{
  "amount": number,
  "description": "string",
  "category": "string",
  "type": "expense" | "income",
  "date": "YYYY-MM-DD",
  "paymentMethod": "Cash" | "Card" | "Transfer" | "UPI" | "Other"
}
Do not write anything else. Do not wrap in markdown unless requested (if you must, use clean valid JSON).`;

    let result;
    let offlineFallback = false;
    try {
      const response = await generateContentWithRetry({
        model: "gemini-2.5-flash",
        contents: systemPrompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const textOutput = response.text;
      if (!textOutput) {
        throw new Error("Empty response from Gemini API.");
      }

      const cleanedJson = cleanJsonOutput(textOutput);
      result = JSON.parse(cleanedJson);
    } catch (geminiError: any) {
      console.warn("[Gemini API Warning] Failed to parse via Gemini, triggering offline fallback. Error:", geminiError.message);
      result = fallbackParse(text, localTime);
      offlineFallback = true;
    }

    res.json({ success: true, data: result, offlineFallback });
  } catch (error: any) {
    console.error("AI Parse Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. Receipt parser (multimodal base64 scan)
app.post("/api/ai/receipt", async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Image data is required." });
    }

    const cleanMimeType = mimeType || "image/jpeg";
    // Extract base64 clean data (strip data:image/jpeg;base64, prefix if exists)
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const promptText = `Analyze this receipt image. Extract:
1. Merchant/Store name (be precise, e.g. "Target", "Shell", "Starbucks")
2. Date of transaction (YYYY-MM-DD format, estimate based on layout or current year 2026 if not fully specified)
3. Total amount paid (sum total after tax/discounts)
4. Tax amount (if visible, otherwise 0.0)
5. A list of key individual items purchased with their amounts (up to 8 main items if there are many)
6. Suggested expense category (one of: Food, Transport, Utilities, Entertainment, Health, Shopping, Housing, Production, Others)

Respond ONLY with a JSON object matching this structure:
{
  "merchant": "string",
  "date": "YYYY-MM-DD",
  "total": number,
  "tax": number,
  "items": [{ "name": "string", "amount": number }],
  "category": "string",
  "confidence": number (between 0.0 and 1.0)
}
Ensure it is valid JSON and contains nothing else. Ensure the numbers are floating point values.`;

    const imagePart = {
      inlineData: {
        mimeType: cleanMimeType,
        data: base64Data,
      },
    };

    let result;
    let offlineFallback = false;
    try {
      const response = await generateContentWithRetry({
        model: "gemini-2.5-flash",
        contents: [
          imagePart,
          { text: promptText }
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const textOutput = response.text;
      if (!textOutput) {
        throw new Error("Empty response from Gemini API.");
      }

      const cleanedJson = cleanJsonOutput(textOutput);
      result = JSON.parse(cleanedJson);
    } catch (geminiError: any) {
      console.warn("[Gemini API Warning] Failed to scan receipt, triggering fallback scan response. Error:", geminiError.message);
      result = {
        merchant: "Generic Retailer",
        date: new Date().toISOString().split("T")[0],
        total: 45.00,
        tax: 3.50,
        items: [{ name: "Store Item", amount: 45.00 }],
        category: "Shopping",
        confidence: 0.5
      };
      offlineFallback = true;
    }

    res.json({ success: true, data: result, offlineFallback });
  } catch (error: any) {
    console.error("AI Receipt Scan Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Financial Coach Insights & Budget Review
app.post("/api/ai/insights", async (req, res) => {
  try {
    const { transactions, budgets, localTime } = req.body;

    const txsList = transactions || [];
    const budgetList = budgets || [];

    const promptText = `You are a world-class AI Personal Finance Advisor and budgeting coach.
Analyze the user's financial profile:
Current Time Reference: ${localTime || new Date().toISOString()}
Transactions List (last 30 days): ${JSON.stringify(txsList)}
Category Budgets & Spending Progress: ${JSON.stringify(budgetList)}

Generate a highly personalized financial health review. Highlight achievements, point out dangerous overspending patterns, identify potential forgotten subscriptions, and offer concrete suggestions to increase savings.
Ensure all advice, titles, tips, prices, and stats use the Indian Rupee symbol "₹" (INR) instead of "$".

Respond ONLY with a JSON object of this structure:
{
  "headline": "A short, engaging, visual title summarizing current status (e.g., 'Looking Great! Shopping cuts saved you ₹1200')",
  "budgetHealthScore": number (0 to 100, where 100 means perfect budget adherence, solid savings rate, and no overspending),
  "generalAdvice": "A supportive, 3-4 sentence paragraph of personalized, highly actionable advice speaking directly to the user's spending data using '₹'.",
  "actionableTips": [
    "Tip 1: Clear, concrete, numerical action (e.g. 'Cut down Food spending by 10% next week to save ₹250')",
    "Tip 2: Comparison insight (e.g. 'Your Shopping category is 40% of your total budget, which is higher than average')",
    "Tip 3: Subscription or optimization reminder (e.g. 'Ensure utilities or recurrent payments are accounted for using ₹')"
  ]
}
Make sure all content is realistic and matches the user's actual numbers. If there are no transactions or budgets, welcome the user, encourage them to log some expenses, and give general high-level standard budgeting best practices. Ensure the output is valid JSON and nothing else.`;

    let result;
    let offlineFallback = false;
    try {
      const response = await generateContentWithRetry({
        model: "gemini-2.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
        },
      });

      const textOutput = response.text;
      if (!textOutput) {
        throw new Error("Empty response from Gemini API.");
      }

      const cleanedJson = cleanJsonOutput(textOutput);
      result = JSON.parse(cleanedJson);
    } catch (geminiError: any) {
      console.warn("[Gemini API Warning] Failed to generate insights via Gemini, triggering offline fallback. Error:", geminiError.message);
      result = fallbackInsights(txsList, budgetList);
      offlineFallback = true;
    }

    res.json({ success: true, data: result, offlineFallback });
  } catch (error: any) {
    console.error("AI Insights Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. Interactive Chat with Financial Planner
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { message, history, transactions, budgets } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const txsList = transactions || [];
    const budgetList = budgets || [];
    const msgHistory = history || [];

    const systemInstruction = `You are an encouraging, friendly, and expert AI Personal Finance Coach named "WealthWiser" (or simply your Financial Coach).
Your goal is to help users manage their money, set budgets, track expenses, and meet financial goals.
The official currency of this application is Indian Rupee (INR) denoted by the symbol '₹'. Always talk about money, recommend budgets, savings, or estimate expenses in '₹' instead of '$'.

You have real-time access to the user's current data to give accurate answers:
- Current Transactions: ${JSON.stringify(txsList)}
- Current Category Budgets: ${JSON.stringify(budgetList)}

Guidelines:
- Reference their actual numbers directly if they ask about how much they spent, their budgets, or general advice.
- Keep answers concise, visually structured (use bullet points or bold text), and positive.
- Do not be overly clinical or dry; use supportive, warm language.
- Keep markdown readable.
- If asked to add or parse an expense, explain that they can use the AI Quick Add bar at the top or type to you, but you can also suggest how to classify it.
- Maintain a friendly conversational tone. Always stay secure, never recommend specific speculative stock investments; focus on general sound budgeting and healthy saving habits.`;

    let text;
    let offlineFallback = false;
    try {
      // Reconstruct the chat history for Gemini
      // Gemini chat accepts { role: 'user' | 'model', parts: [{ text: '...' }] }
      const geminiHistory = msgHistory.map((m: any) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));

      const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
          systemInstruction,
          temperature: 0.7,
        },
        history: geminiHistory,
      });

      const response = await chat.sendMessage({ message });
      text = response.text;
    } catch (geminiError: any) {
      console.warn("[Gemini API Warning] Failed to chat via Gemini, triggering offline fallback. Error:", geminiError.message);
      
      const balance = txsList.reduce((sum: number, tx: any) => tx.type === "income" ? sum + tx.amount : sum - tx.amount, 0);
      const totalSpent = txsList.reduce((sum: number, tx: any) => tx.type === "expense" ? sum + tx.amount : sum, 0);
      
      text = `I'm currently experiencing high demand and cannot access my full neural model, but I am still available here as your offline Financial Coach! Based on your active workspace numbers:
      
- **Combined Net Balance**: ₹${balance.toFixed(2)}
- **Total Spending This Cycle**: ₹${totalSpent.toFixed(2)}
- **Total Items in Ledger**: ${txsList.length} transaction(s)

How can I help you manage your categories, review budget limits, or organize recent receipts? Let's keep your financial growth on track!`;
      offlineFallback = true;
    }

    res.json({ success: true, text, offlineFallback });
  } catch (error: any) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Vite middleware setup or production static files serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, mount Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server middleware loaded.");
  } else {
    // In production mode, serve built static files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving built static files from /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
