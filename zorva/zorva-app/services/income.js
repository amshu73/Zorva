import { api } from "./api";

export const fetchIncomeSummary = async () => {
  const response = await api.get("/income/summary");
  return response.data;
};

export const fetchIncomeHistory = async () => {
  const response = await api.get("/income/history?limit=10&page=1");
  return response.data;
};

export const submitManualIncomeEntry = async (platform, amount, date, hoursWorked, notes) => {
  const response = await api.post("/income/manual-entry", {
    platform,
    amount: parseFloat(amount),
    date,
    hours_worked: parseFloat(hoursWorked),
    notes,
  });
  return response.data;
};

export const submitBankStatement = async (transactions) => {
  const response = await api.post("/income/bank-statement", {
    transactions,
  });
  return response.data;
};

export const getSampleBankTransactions = () => {
  return [
    { description: "SWIGGY DELIVERY PARTNER", type: "credit", amount: 245.50, date: "2026-04-09" },
    { description: "OLA DRIVER PARTNER", type: "credit", amount: 320.00, date: "2026-04-08" },
    { description: "ZOMATO MERCHANT PARTNER", type: "credit", amount: 185.75, date: "2026-04-08" },
    { description: "SWIGGY DELIVERY PARTNER", type: "credit", amount: 198.25, date: "2026-04-07" },
    { description: "RAPIDO CAPTAIN", type: "credit", amount: 425.00, date: "2026-04-07" },
    { description: "DUNZO WORKER", type: "credit", amount: 112.50, date: "2026-04-06" },
  ];
};

// ── Scraping ──────────────────────────────────────────────────────────────────

/**
 * Parse a raw HTML string from a gig platform earnings page.
 * @param {string} htmlContent  Raw HTML of the earnings screen
 * @param {string|null} platform  Override platform detection (optional)
 * @param {boolean} save  If true, saves today's daily earnings as an IncomeRecord
 */
export const scrapeIncomeFromHtml = async (htmlContent, platform = null, save = false) => {
  const response = await api.post("/income/scrape", {
    html_content: htmlContent,
    platform,
    save,
  });
  return response.data;
};

/**
 * Scrape one of the built-in mock earnings screens by platform name.
 * @param {string} platform  e.g. "swiggy", "uber", "blinkit"
 * @param {boolean} save  If true, saves today's daily earnings as an IncomeRecord
 */
export const scrapeMockIncome = async (platform, save = false) => {
  const response = await api.post("/income/scrape-mock", { platform, save });
  return response.data;
};

/** Returns the list of platforms that have mock screens on the backend. */
export const fetchScrapablePlatforms = async () => {
  const response = await api.get("/income/scrape/platforms");
  return response.data;
};
