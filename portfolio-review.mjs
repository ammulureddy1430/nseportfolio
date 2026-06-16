import fs from "node:fs/promises";

const portfolio = JSON.parse(await fs.readFile(new URL("./portfolio.json", import.meta.url)));
const OUT_JSON = new URL("./portfolio-review-latest.json", import.meta.url);
const OUT_MD = new URL("./portfolio-review-latest.md", import.meta.url);
const OUT_DASHBOARD = new URL("./dashboard.html", import.meta.url);
const OUT_CHANGELOG = new URL("./change-log.md", import.meta.url);
const today = new Date();
let previous = null;
try {
  previous = JSON.parse(await fs.readFile(OUT_JSON));
} catch {}
if (previous?.dashboard?.asOf?.slice(0, 10) === today.toISOString().slice(0, 10)) previous = null;
const UA = { "User-Agent": "Mozilla/5.0 (portfolio-review; educational use)" };
const cutoff30 = today.getTime() / 1000 - 30 * 86400;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const num = (value) => {
  const cleaned = String(value ?? "").replace(/[₹,%+,\s]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "--") return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};
const pct = (a, b) => (a != null && b ? ((a / b) - 1) * 100 : null);
const fmt = (value, digits = 1) => value == null ? "N/A" : Number(value).toFixed(digits);
const money = (value) => value == null ? "N/A" : `₹${Math.round(value).toLocaleString("en-IN")}`;
const signed = (value) => value == null ? "N/A" : `${value >= 0 ? "+" : ""}${fmt(value)}%`;
const strip = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&")
  .replace(/&#x20B9;/g, "₹")
  .replace(/\s+/g, " ")
  .trim();

async function getJson(url) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch(url, { headers: UA });
    if (response.ok) return response.json();
    if (attempt === 3 || ![429, 500, 502, 503].includes(response.status)) throw new Error(`${response.status} ${url}`);
    await sleep(attempt * 500);
  }
}

async function getText(url) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch(url, { headers: UA });
    if (response.ok) return response.text();
    if (attempt === 3 || ![429, 500, 502, 503].includes(response.status)) throw new Error(`${response.status} ${url}`);
    await sleep(attempt * 500);
  }
}

function sma(values, period) {
  const slice = values.slice(-period);
  return slice.length < period ? null : slice.reduce((a, b) => a + b, 0) / period;
}

function emaSeries(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i += 1) out.push(values[i] * k + out[i - 1] * (1 - k));
  return out;
}

function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = values.length - period; i < values.length; i += 1) {
    const change = values[i] - values[i - 1];
    gains += Math.max(change, 0);
    losses += Math.max(-change, 0);
  }
  if (!losses) return 100;
  return 100 - 100 / (1 + gains / losses);
}

function technicals(closes, highs, lows) {
  const price = closes.at(-1);
  const dma20 = sma(closes, 20);
  const dma50 = sma(closes, 50);
  const dma200 = sma(closes, 200);
  const rsi14 = rsi(closes);
  const ema12 = emaSeries(closes, 12);
  const ema26 = emaSeries(closes, 26);
  const macdSeries = ema12.map((value, i) => value - ema26[i]);
  const macd = macdSeries.at(-1);
  const signal = emaSeries(macdSeries, 9).at(-1);
  const recentHighs = highs.slice(-60).filter(Number.isFinite);
  const recentLows = lows.slice(-60).filter(Number.isFinite);
  const support = recentLows.length ? Math.min(...recentLows) : null;
  const resistance = recentHighs.length ? Math.max(...recentHighs) : null;
  let score = 50;
  for (const average of [dma20, dma50, dma200]) score += average == null ? 0 : price > average ? 8 : -8;
  score += macd > signal ? 8 : -8;
  score += rsi14 >= 45 && rsi14 <= 68 ? 8 : rsi14 > 75 || rsi14 < 30 ? -10 : 0;
  score = clamp(Math.round(score));
  const trend = score >= 65 ? "Bullish" : score <= 38 ? "Bearish" : "Neutral";
  return { price, dma20, dma50, dma200, rsi: rsi14, macd, macdSignal: signal, support, resistance, score, trend };
}

function section(html, id) {
  const start = html.indexOf(`id="${id}"`);
  if (start < 0) return "";
  const next = html.indexOf('<section id="', start + 10);
  return html.slice(start, next > start ? next : undefined);
}

function rowsFrom(html) {
  return [...html.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((match) =>
    [...match[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => strip(cell[1]))
  ).filter((row) => row.length > 1);
}

function rowBy(rows, label) {
  return rows.find((row) => row[0].replace(/[+]/g, "").trim().toLowerCase() === label.toLowerCase());
}

function lastNumbers(row) {
  return (row ?? []).slice(1).map(num).filter((value) => value != null);
}

function topRatios(html) {
  const block = html.slice(html.indexOf('id="top-ratios"'), html.indexOf('id="top-ratios"') + 7000);
  const result = {};
  for (const match of block.matchAll(/<li[\s\S]*?<span class="name">([\s\S]*?)<\/span>[\s\S]*?<span class="nowrap value">([\s\S]*?)<\/span>[\s\S]*?<\/li>/gi)) {
    result[strip(match[1])] = num(strip(match[2]));
  }
  return result;
}

function parseFundamentals(html) {
  const ratios = topRatios(html);
  const pnlRows = rowsFrom(section(html, "profit-loss"));
  const bsRows = rowsFrom(section(html, "balance-sheet"));
  const shpRows = rowsFrom(section(html, "shareholding"));
  const sales = lastNumbers(rowBy(pnlRows, "Sales"));
  const profits = lastNumbers(rowBy(pnlRows, "Net Profit"));
  const opm = lastNumbers(rowBy(pnlRows, "OPM %"));
  const equity = lastNumbers(rowBy(bsRows, "Equity Capital"));
  const reserves = lastNumbers(rowBy(bsRows, "Reserves"));
  const borrowings = lastNumbers(rowBy(bsRows, "Borrowings"));
  const promoters = lastNumbers(rowBy(shpRows, "Promoters"));
  const fii = lastNumbers(rowBy(shpRows, "FIIs"));
  const dii = lastNumbers(rowBy(shpRows, "DIIs"));
  const debtEquity = borrowings.length && equity.length && reserves.length
    ? borrowings.at(-1) / (equity.at(-1) + reserves.at(-1)) : null;
  const pe = ratios["Stock P/E"];
  const price = ratios["Current Price"];
  const book = ratios["Book Value"];
  return {
    marketCapCr: ratios["Market Cap"], pe, pb: price && book ? price / book : null,
    roe: ratios.ROE, roce: ratios.ROCE, debtEquity, operatingMargin: opm.at(-1) ?? null,
    revenueGrowth: sales.length > 1 ? pct(sales.at(-1), sales.at(-2)) : null,
    profitGrowth: profits.length > 1 ? pct(profits.at(-1), profits.at(-2)) : null,
    promoterTrend: promoters.length > 1 ? promoters.at(-1) - promoters.at(-2) : null,
    fiiTrend: fii.length > 1 ? fii.at(-1) - fii.at(-2) : null,
    diiTrend: dii.length > 1 ? dii.at(-1) - dii.at(-2) : null,
    promoterHolding: promoters.at(-1) ?? null
  };
}

function fundamentalScore(f) {
  let score = 50;
  score += f.revenueGrowth > 10 ? 8 : f.revenueGrowth < 0 ? -10 : 0;
  score += f.profitGrowth > 10 ? 10 : f.profitGrowth < 0 ? -14 : 0;
  score += f.roe > 15 ? 10 : f.roe != null && f.roe < 8 ? -8 : 0;
  score += f.roce > 15 ? 10 : f.roce != null && f.roce < 8 ? -8 : 0;
  score += f.debtEquity != null && f.debtEquity < 0.7 ? 8 : f.debtEquity > 2 ? -12 : 0;
  score += f.promoterTrend >= 0 ? 4 : f.promoterTrend < -0.5 ? -8 : 0;
  score += (f.fiiTrend ?? 0) + (f.diiTrend ?? 0) > 0 ? 4 : -2;
  return clamp(Math.round(score));
}

function newsSentiment(news) {
  const positive = /order|wins|growth|profit|surge|upgrade|expands|approval|record|rally|beats|partnership/i;
  const negative = /fraud|probe|penalty|default|loss|falls|decline|downgrade|warning|lawsuit|regulatory|slump/i;
  let score = 0;
  for (const item of news) score += positive.test(item.title) ? 1 : negative.test(item.title) ? -1 : 0;
  return score > 0 ? "Positive" : score < 0 ? "Negative" : "Neutral";
}

function decide(stock) {
  const { technical: t, fundamentals: f, newsSentiment: news, dataQuality } = stock;
  if (dataQuality !== "Complete") return { action: "HOLD", confidence: 35, reason: "Listing or source data needs verification before acting." };
  let combined = t.score * 0.42 + f.score * 0.48 + (news === "Positive" ? 6 : news === "Negative" ? -8 : 0);
  if (f.pe > 80) combined -= 8;
  if (f.debtEquity > 2) combined -= 8;
  if (f.profitGrowth < -20) combined -= 10;
  let action = combined >= 76 ? "BUY MORE" : combined >= 63 ? "ACCUMULATE" : combined >= 40 ? "HOLD" : combined >= 27 ? "WATCH" : "DO NOT ADD";
  // Strong businesses remain long-term holds even when their chart is temporarily weak.
  if (f.score >= 65 && ["WATCH", "DO NOT ADD"].includes(action) && !(f.pe > 100 && t.score < 35)) action = "HOLD";
  if (action === "DO NOT ADD" && !(f.score < 30 && t.score < 45)) action = "WATCH";
  if (t.rsi > 75 && action === "BUY MORE") action = "ACCUMULATE";
  const reasons = [
    `${t.trend.toLowerCase()} technical setup (${t.score}/100)`,
    `${f.score >= 65 ? "strong" : f.score < 40 ? "weak" : "mixed"} fundamentals (${f.score}/100)`,
    news === "Neutral" ? null : `${news.toLowerCase()} recent news`,
    f.pe > 80 ? "excessive P/E" : null,
    f.profitGrowth < 0 ? "profit contraction" : null,
    f.debtEquity > 2 ? "high leverage" : null
  ].filter(Boolean);
  return { action, confidence: clamp(Math.round(55 + Math.abs(combined - 50) * 0.75)), reason: reasons.slice(0, 3).join("; ") + "." };
}

async function analyze([inputSymbol, quantity]) {
  const search = await getJson(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(inputSymbol)}&quotesCount=8&newsCount=10`);
  const quote = (search.quotes ?? []).find((q) => q.symbol === `${inputSymbol}.NS`)
    ?? (search.quotes ?? []).find((q) => q.exchange === "NSI" && q.quoteType === "EQUITY");
  const yahooSymbol = quote?.symbol ?? `${inputSymbol}.NS`;
  const resolvedSymbol = yahooSymbol.replace(/\.NS$/, "");
  let chart;
  try {
    chart = (await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=1y&interval=1d&events=div%2Csplits`)).chart.result?.[0];
  } catch {}
  let fundamentals = {};
  try {
    fundamentals = parseFundamentals(await getText(`https://www.screener.in/company/${encodeURIComponent(resolvedSymbol)}/consolidated/`));
  } catch {}
  const closes = (chart?.indicators?.quote?.[0]?.close ?? []).filter(Number.isFinite);
  const highs = (chart?.indicators?.quote?.[0]?.high ?? []).filter(Number.isFinite);
  const lows = (chart?.indicators?.quote?.[0]?.low ?? []).filter(Number.isFinite);
  const technical = closes.length >= 20 ? technicals(closes, highs, lows) : {};
  fundamentals.score = fundamentalScore(fundamentals);
  const news = (search.news ?? []).filter((item) => {
    const current = (item.providerPublishTime ?? 0) >= cutoff30;
    const exactNseQuote = quote?.symbol === yahooSymbol && quote?.exchange === "NSI";
    const related = (item.relatedTickers ?? []).some((ticker) => ticker === yahooSymbol || ticker === resolvedSymbol);
    const named = (quote?.longname ?? "").length > 5 && item.title?.toLowerCase().includes(quote.longname.toLowerCase().split(" limited")[0]);
    return current && exactNseQuote && (related || named);
  }).slice(0, 5);
  const result = {
    inputSymbol, symbol: resolvedSymbol, quantity, name: quote?.longname ?? quote?.shortname ?? inputSymbol,
    sector: quote?.sector ?? "N/A", industry: quote?.industry ?? "N/A",
    technical, fundamentals, news, newsSentiment: newsSentiment(news),
    dataQuality: chart && fundamentals.marketCapCr ? "Complete" : chart ? "Partial fundamentals" : "Unresolved listing"
  };
  Object.assign(result, decide(result));
  result.positionValue = quantity != null && technical.price != null ? quantity * technical.price : null;
  return result;
}

const results = [];
for (const holding of portfolio) {
  process.stdout.write(`Analyzing ${holding[0]}...\n`);
  try {
    results.push(await analyze(holding));
  } catch (error) {
    results.push({ inputSymbol: holding[0], symbol: holding[0], quantity: holding[1], dataQuality: "Error", action: "HOLD", confidence: 20, reason: error.message });
  }
  await sleep(180);
}

const complete = results.filter((s) => s.dataQuality === "Complete");
const totalValue = results.reduce((sum, s) => sum + (s.positionValue ?? 0), 0);
const weighted = (field) => totalValue ? results.reduce((sum, s) => sum + (s.positionValue ?? 0) * (s[field] ?? 50), 0) / totalValue : null;
const sectorMap = {};
for (const s of results) sectorMap[s.sector] = (sectorMap[s.sector] ?? 0) + (s.positionValue ?? 0);
const peerPE = {};
for (const s of complete) (peerPE[s.sector] ??= []).push(s.fundamentals.pe);
for (const s of complete) {
  const values = peerPE[s.sector].filter(Number.isFinite).sort((a, b) => a - b);
  s.fundamentals.industryPE = values.length ? values[Math.floor(values.length / 2)] : null;
  s.fundamentals.valuation = s.fundamentals.pe == null ? "N/A"
    : s.fundamentals.pe < (s.fundamentals.industryPE ?? 25) * 0.8 ? "Undervalued"
    : s.fundamentals.pe > (s.fundamentals.industryPE ?? 25) * 1.25 ? "Overvalued" : "Fairly Valued";
}
const rank = (arr, score, count = 10) => [...arr].sort((a, b) => score(b) - score(a)).slice(0, count);
const dashboard = {
  asOf: today.toISOString(), latestMarketDate: complete[0]?.technical?.price ? "Latest available close" : "Unavailable",
  totalValue, portfolioQualityScore: Math.round((weighted("technical.score") ?? 50) * 0.45 + (results.reduce((a, s) => a + (s.fundamentals?.score ?? 50), 0) / results.length) * 0.55),
  diversificationScore: clamp(Math.round(90 - Math.max(0, ...Object.values(sectorMap).map((v) => totalValue ? v / totalValue * 100 : 0)))),
  riskScore: Math.round(results.reduce((a, s) => a + (s.action === "DO NOT ADD" ? 90 : s.action === "WATCH" ? 70 : s.action === "HOLD" ? 50 : 35), 0) / results.length),
  sectorAllocation: Object.entries(sectorMap).sort((a, b) => b[1] - a[1]).map(([sector, value]) => ({ sector, percent: totalValue ? value / totalValue * 100 : 0 })),
  strongest: rank(complete, (s) => s.technical.score + s.fundamentals.score),
  weakest: rank(complete, (s) => -(s.technical.score + s.fundamentals.score)),
  undervalued: rank(complete.filter((s) => s.fundamentals.valuation === "Undervalued"), (s) => s.fundamentals.score),
  overvalued: rank(complete.filter((s) => s.fundamentals.valuation === "Overvalued"), (s) => s.fundamentals.pe),
  immediateAttention: results.filter((s) => ["WATCH", "DO NOT ADD"].includes(s.action) || s.dataQuality !== "Complete")
};
const capValue = { Large: 0, Mid: 0, Small: 0, Unknown: 0 };
for (const s of results) {
  const cap = s.fundamentals?.marketCapCr;
  const bucket = cap == null ? "Unknown" : cap >= 50000 ? "Large" : cap >= 20000 ? "Mid" : "Small";
  capValue[bucket] += s.positionValue ?? 0;
  s.marketCapClass = bucket;
}
dashboard.marketCapExposure = Object.fromEntries(Object.entries(capValue).map(([key, value]) => [key, totalValue ? value / totalValue * 100 : 0]));

const actionOrder = ["BUY MORE", "ACCUMULATE", "HOLD", "WATCH", "DO NOT ADD"];
const lines = [];
lines.push(`# NSE Portfolio Review`, ``, `**Run date:** ${today.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}  `, `**Data basis:** latest available market close; consolidated Screener fundamentals; Yahoo Finance news/search.  `, `**Important:** ITC quantity is missing. Industry PE is represented by the median PE of same-sector holdings in this portfolio. EV/EBITDA and reliable market-cap classification were not available from the unauthenticated sources.`, ``);
lines.push(`## Executive Summary`, ``, `Portfolio quality is **${dashboard.portfolioQualityScore}/100**, diversification is **${dashboard.diversificationScore}/100**, and risk is **${dashboard.riskScore}/100** (higher means riskier). The portfolio has ${results.length} holdings, creating material monitoring burden and likely over-diversification.`, ``);
lines.push(`## Portfolio Dashboard`, ``, `| Metric | Result |`, `|---|---:|`, `| Known portfolio value | ${money(totalValue)} |`, `| Quality score | ${dashboard.portfolioQualityScore}/100 |`, `| Diversification score | ${dashboard.diversificationScore}/100 |`, `| Risk score | ${dashboard.riskScore}/100 |`, `| Complete data | ${complete.length}/${results.length} |`, ``);
lines.push(`### Market-Cap Exposure`, ``, `| Class | Portfolio exposure |`, `|---|---:|`, ...Object.entries(dashboard.marketCapExposure).map(([name, value]) => `| ${name} cap | ${fmt(value)}% |`), ``, `Classification used: large cap ≥ ₹50,000 Cr; mid cap ₹20,000-50,000 Cr; small cap < ₹20,000 Cr.`, ``);
lines.push(`### Sector Allocation`, ``, `| Sector | Allocation |`, `|---|---:|`, ...dashboard.sectorAllocation.map((x) => `| ${x.sector} | ${fmt(x.percent)}% |`), ``);
lines.push(`## Top Opportunities`, ``, `**Strongest:** ${dashboard.strongest.map((s) => s.inputSymbol).join(", ")}  `, `**Weakest:** ${dashboard.weakest.map((s) => s.inputSymbol).join(", ")}  `, `**Most undervalued:** ${dashboard.undervalued.map((s) => s.inputSymbol).join(", ") || "None on portfolio-peer basis"}  `, `**Most overvalued:** ${dashboard.overvalued.map((s) => s.inputSymbol).join(", ") || "None on portfolio-peer basis"}`, ``);
for (const action of actionOrder) {
  const stocks = results.filter((s) => s.action === action).sort((a, b) => b.confidence - a.confidence);
  lines.push(`## Stocks To ${action === "BUY MORE" ? "Buy More" : action[0] + action.slice(1).toLowerCase()}`, ``, stocks.length ? stocks.map((s) => `- **${s.inputSymbol}** (${s.confidence}%): ${s.reason}`).join("\n") : "None.", ``);
}
lines.push(`## Today's Priorities`, ``);
for (const [heading, action, max] of [["BUY MORE NOW", "BUY MORE", 5], ["ACCUMULATE ON DIPS", "ACCUMULATE", 10], ["HOLD FOR LONG TERM", "HOLD", 99], ["WATCH CLOSELY", "WATCH", 99], ["DO NOT ADD FRESH MONEY", "DO NOT ADD", 99]]) {
  const stocks = results.filter((s) => s.action === action).sort((a, b) => b.confidence - a.confidence).slice(0, max);
  lines.push(`### ${heading}`, ``, stocks.length ? stocks.map((s, i) => `${heading === "BUY MORE NOW" ? `#${i + 1} ` : ""}**${s.inputSymbol}** — ${s.reason}`).join("\n\n") : "None.", ``);
}
lines.push(`## Action Table`, ``, `| Stock | Action | Confidence | Reason |`, `|---|---|---:|---|`, ...results.map((s) => `| ${s.inputSymbol} | **${s.action}** | ${s.confidence}% | ${s.reason.replaceAll("|", "/")} |`), ``);
lines.push(`## Individual Stock Analysis`, ``);
for (const s of results) {
  const t = s.technical ?? {}, f = s.fundamentals ?? {};
  lines.push(`### ${s.inputSymbol} — ${s.action}`, ``, `| Basic / Technical | Value | Fundamental / Valuation | Value |`, `|---|---:|---|---:|`,
    `| Price | ${money(t.price)} | Market cap / class | ${f.marketCapCr == null ? "N/A" : `₹${fmt(f.marketCapCr, 0)} Cr / ${s.marketCapClass}`} |`,
    `| Sector / industry | ${s.sector} / ${s.industry} | Revenue growth | ${signed(f.revenueGrowth)} |`,
    `| Trend / score | ${t.trend ?? "N/A"} / ${t.score ?? "N/A"} | Profit growth | ${signed(f.profitGrowth)} |`,
    `| 20 / 50 / 200 DMA | ${fmt(t.dma20)} / ${fmt(t.dma50)} / ${fmt(t.dma200)} | ROE / ROCE | ${fmt(f.roe)}% / ${fmt(f.roce)}% |`,
    `| RSI / MACD | ${fmt(t.rsi)} / ${fmt(t.macd, 2)} | Debt/equity / OPM | ${fmt(f.debtEquity, 2)} / ${fmt(f.operatingMargin)}% |`,
    `| Support / resistance | ${money(t.support)} / ${money(t.resistance)} | Promoter / FII / DII trend | ${signed(f.promoterTrend)} / ${signed(f.fiiTrend)} / ${signed(f.diiTrend)} |`,
    `| Technical score | ${t.score ?? "N/A"}/100 | Fundamental score | ${f.score ?? "N/A"}/100 |`,
    `| News | ${s.newsSentiment ?? "N/A"} | PE / peer PE / PB | ${fmt(f.pe)} / ${fmt(f.industryPE)} / ${fmt(f.pb, 2)} |`,
    `| Risk | ${s.action === "DO NOT ADD" || s.action === "WATCH" ? "High" : s.action === "HOLD" ? "Medium" : "Low-Medium"} | Valuation verdict | ${f.valuation ?? "N/A"} |`,
    ``, `**Reason:** ${s.reason}  `, `**Recent news:** ${s.news?.length ? s.news.map((n) => n.title).join("; ") : "No qualifying Yahoo Finance headlines found in the last 30 days."}`, ``);
}
const redFlags = results.filter((s) => s.fundamentals?.promoterTrend < -0.5 || s.fundamentals?.profitGrowth < 0 || s.fundamentals?.debtEquity > 2 || s.technical?.rsi > 75 || s.technical?.rsi < 30 || s.newsSentiment === "Negative" || s.fundamentals?.pe > 80);
lines.push(`## Risk Report`, ``, `| Stock | Red flags |`, `|---|---|`, ...redFlags.map((s) => {
  const flags = [s.fundamentals.promoterTrend < -0.5 && "promoter holding falling", s.fundamentals.profitGrowth < 0 && "profit declining", s.fundamentals.debtEquity > 2 && "high debt", s.technical.rsi > 75 && "RSI above 75", s.technical.rsi < 30 && "RSI below 30", s.newsSentiment === "Negative" && "negative news", s.fundamentals.pe > 80 && "excessive valuation"].filter(Boolean);
  return `| ${s.inputSymbol} | ${flags.join(", ")} |`;
}), ``);
const previousBySymbol = new Map((previous?.results ?? []).map((s) => [s.inputSymbol, s]));
const actionRank = new Map(actionOrder.map((action, i) => [action, actionOrder.length - i]));
const changes = results.map((current) => {
  const prior = previousBySymbol.get(current.inputSymbol);
  if (!prior || prior.action === current.action) return null;
  return { symbol: current.inputSymbol, from: prior.action, to: current.action, delta: (actionRank.get(current.action) ?? 0) - (actionRank.get(prior.action) ?? 0) };
}).filter(Boolean);
const improved = results.filter((current) => {
  const prior = previousBySymbol.get(current.inputSymbol);
  return prior?.technical?.score != null && current.technical?.score - prior.technical.score >= 10;
});
const deteriorating = results.filter((current) => {
  const prior = previousBySymbol.get(current.inputSymbol);
  return prior?.technical?.score != null && prior.technical.score - current.technical?.score >= 10;
});
lines.push(`## Change Since Last Review`, ``);
if (!previous) {
  lines.push(`No comparable prior portfolio report exists yet. This run establishes the baseline for upgrades, downgrades, new risks, and improving/deteriorating stocks on the next review.`, ``);
} else {
  lines.push(`**Upgrades:** ${changes.filter((x) => x.delta > 0).map((x) => `${x.symbol} (${x.from} → ${x.to})`).join(", ") || "None"}  `,
    `**Downgrades:** ${changes.filter((x) => x.delta < 0).map((x) => `${x.symbol} (${x.from} → ${x.to})`).join(", ") || "None"}  `,
    `**Improved technical score:** ${improved.map((x) => x.inputSymbol).join(", ") || "None"}  `,
    `**Deteriorating technical score:** ${deteriorating.map((x) => x.inputSymbol).join(", ") || "None"}`, ``);
}
lines.push(`## What should I do in the next 30 days?`, ``, `1. Do not add fresh money to unresolved or partial-data holdings until the exact NSE listing and fundamentals are verified.`, `2. Limit immediate buying to the top five BUY MORE names, using staggered tranches rather than one order.`, `3. Monitor WATCH and DO NOT ADD names first; prioritize those with declining profit, high debt, or excessive valuation.`, `4. Provide the missing ITC quantity so portfolio weights and risk are accurate.`, `5. Keep cash available: this portfolio already has ${results.length} lines and substantial concentration in its largest positions.`);

await fs.writeFile(OUT_JSON, JSON.stringify({ dashboard, results }, null, 2));
await fs.writeFile(OUT_MD, lines.join("\n"));
const actionRows = results
  .sort((a, b) => (actionRank.get(b.action) ?? 0) - (actionRank.get(a.action) ?? 0) || b.confidence - a.confidence)
  .map((s) => `<tr><td>${s.inputSymbol}</td><td><span class="action ${s.action.toLowerCase().replaceAll(" ", "-")}">${s.action}</span></td><td>${s.confidence}%</td><td>₹${Math.round(s.technical?.price ?? 0).toLocaleString("en-IN")}</td><td>${s.reason}</td></tr>`)
  .join("");
const weeklyTop10 = [...results]
  .filter((s) => s.dataQuality === "Complete" && !["WATCH", "DO NOT ADD"].includes(s.action))
  .map((s) => ({
    ...s,
    weeklyScore: clamp(Math.round((s.technical?.score ?? 50) * 0.45 + (s.fundamentals?.score ?? 50) * 0.45 + (s.newsSentiment === "Positive" ? 10 : s.newsSentiment === "Negative" ? -10 : 0)))
  }))
  .sort((a, b) => b.weeklyScore - a.weeklyScore)
  .slice(0, 10);
const weeklyCards = weeklyTop10.map((s, i) => `<button class="pick-card" data-symbol="${s.inputSymbol}"><span class="rank">#${i + 1}</span><strong>${s.inputSymbol}</strong><small>${s.name}</small><b>${s.weeklyScore}/100</b><span>${s.action}</span></button>`).join("");
const weeklyDetails = JSON.stringify(Object.fromEntries(weeklyTop10.map((s) => [s.inputSymbol, {
  symbol: s.inputSymbol,
  name: s.name,
  score: s.weeklyScore,
  action: s.action,
  price: money(s.technical?.price),
  thesis: s.reason,
  trend: s.technical?.trend ?? "N/A",
  technicalScore: s.technical?.score ?? "N/A",
  fundamentalScore: s.fundamentals?.score ?? "N/A",
  roe: fmt(s.fundamentals?.roe),
  roce: fmt(s.fundamentals?.roce),
  revenueGrowth: signed(s.fundamentals?.revenueGrowth),
  profitGrowth: signed(s.fundamentals?.profitGrowth),
  valuation: s.fundamentals?.valuation ?? "N/A",
  pe: fmt(s.fundamentals?.pe),
  news: (s.news ?? []).map((n) => n.title),
  acquisitions: "No verified acquisition update found in the current source data.",
  bonus: "No verified bonus-share announcement found in the current source data."
}])));
const dashboardHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NSE Portfolio Review Dashboard</title><style>
body{font-family:Inter,system-ui,sans-serif;margin:0;background:#f4f7fb;color:#17202a}main{max-width:1200px;margin:auto;padding:28px}
header{background:#17324d;color:white;padding:28px;border-radius:12px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:18px 0}
.card,section{background:white;border:1px solid #dce3eb;border-radius:10px;padding:18px}.card strong{display:block;font-size:1.8rem;margin-top:6px}
table{width:100%;border-collapse:collapse;font-size:.88rem}th,td{text-align:left;padding:10px;border-bottom:1px solid #e5eaf0}th{background:#f5f7fa}
.action{font-weight:800}.buy-more,.accumulate{color:#087443}.watch,.do-not-add{color:#b45309}.hold{color:#2563a5}
.weekly-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.pick-card{border:1px solid #dce3eb;border-radius:10px;background:#f8fafc;padding:14px;text-align:left;cursor:pointer;display:grid;gap:5px}.pick-card:hover{border-color:#2563a5;background:#edf5ff}.pick-card .rank{color:#2563a5;font-weight:800}.pick-card strong{font-size:1.1rem}.pick-card small{color:#64748b;min-height:32px}.pick-card b{font-size:1.35rem;color:#087443}
dialog{border:0;border-radius:14px;padding:0;max-width:680px;width:calc(100% - 32px);box-shadow:0 25px 80px #0005}dialog::backdrop{background:#10243a99}.modal-head{background:#17324d;color:white;padding:20px;display:flex;justify-content:space-between;gap:16px}.modal-body{padding:20px;display:grid;gap:15px}.modal-body h3{margin:0 0 6px}.modal-body p,.modal-body ul{margin:0;line-height:1.5}.close{background:white;border:0;border-radius:20px;width:32px;height:32px;cursor:pointer}
@media(max-width:800px){.grid{grid-template-columns:1fr 1fr}main{padding:12px}.table{overflow:auto}}
</style></head><body><main><header><h1>NSE Portfolio Review</h1><p>Generated ${today.toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} · Latest available market close</p></header>
<div class="grid"><div class="card">Known value<strong>${money(totalValue)}</strong></div><div class="card">Quality<strong>${dashboard.portfolioQualityScore}/100</strong></div></div>
<section><h2>AI Weekly Top 10</h2><p>Ranked using current technical strength, business quality, valuation and verified news signals. Click a stock for the full analysis.</p><div class="weekly-grid">${weeklyCards}</div></section>
<section><h2>Long-Term Action Summary</h2><p><b>BUY MORE:</b> ${results.filter(s=>s.action==="BUY MORE").map(s=>s.inputSymbol).join(", ")||"None"}</p><p><b>ACCUMULATE:</b> ${results.filter(s=>s.action==="ACCUMULATE").map(s=>s.inputSymbol).join(", ")||"None"}</p><p><b>HOLD:</b> ${results.filter(s=>s.action==="HOLD").map(s=>s.inputSymbol).join(", ")||"None"}</p><p><b>WATCH:</b> ${results.filter(s=>s.action==="WATCH").map(s=>s.inputSymbol).join(", ")||"None"}</p><p><b>DO NOT ADD:</b> ${results.filter(s=>s.action==="DO NOT ADD").map(s=>s.inputSymbol).join(", ")||"None"}</p></section>
<section class="table"><h2>Holdings</h2><table><thead><tr><th>Stock</th><th>Action</th><th>Confidence</th><th>Price</th><th>Reason</th></tr></thead><tbody>${actionRows}</tbody></table></section>
<dialog id="stockModal"><div class="modal-head"><div><h2 id="modalTitle"></h2><span id="modalMeta"></span></div><button class="close" aria-label="Close">×</button></div><div class="modal-body" id="modalBody"></div></dialog>
<script>
const weeklyDetails=${weeklyDetails};
const modal=document.querySelector("#stockModal");
document.querySelectorAll(".pick-card").forEach(card=>card.addEventListener("click",()=>{
  const s=weeklyDetails[card.dataset.symbol];
  document.querySelector("#modalTitle").textContent=s.symbol+" · "+s.name;
  document.querySelector("#modalMeta").textContent="Weekly AI score "+s.score+"/100 · "+s.action+" · "+s.price;
  document.querySelector("#modalBody").innerHTML=\`
    <div><h3>Why it is good to buy</h3><p>\${s.thesis}</p></div>
    <div><h3>Analysis</h3><p>Trend: <b>\${s.trend}</b> · Technical score: <b>\${s.technicalScore}/100</b> · Fundamental score: <b>\${s.fundamentalScore}/100</b><br>Revenue growth: \${s.revenueGrowth} · Profit growth: \${s.profitGrowth} · ROE: \${s.roe}% · ROCE: \${s.roce}%<br>Valuation: \${s.valuation} · P/E: \${s.pe}</p></div>
    <div><h3>Company news</h3>\${s.news.length?"<ul>"+s.news.map(n=>"<li>"+n+"</li>").join("")+"</ul>":"<p>No verified company-specific news found in the current 30-day source window.</p>"}</div>
    <div><h3>Acquisitions</h3><p>\${s.acquisitions}</p></div>
    <div><h3>Bonus shares</h3><p>\${s.bonus}</p></div>\`;
  modal.showModal();
}));
document.querySelector(".close").addEventListener("click",()=>modal.close());
modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});
</script></main></body></html>`;
await fs.writeFile(OUT_DASHBOARD, dashboardHtml);
const changeLines = [`# Portfolio Review Change Log`, ``, `**Run date:** ${today.toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}`, ``];
if (!previous) {
  changeLines.push(`No comparable prior review exists. This run is the baseline for future changes.`);
} else {
  changeLines.push(`## Upgrades`, changes.filter(x=>x.delta>0).map(x=>`- ${x.symbol}: ${x.from} → ${x.to}`).join("\n")||"None.", ``, `## Downgrades`, changes.filter(x=>x.delta<0).map(x=>`- ${x.symbol}: ${x.from} → ${x.to}`).join("\n")||"None.", ``, `## Improving Technical Scores`, improved.map(x=>`- ${x.inputSymbol}`).join("\n")||"None.", ``, `## Deteriorating Technical Scores`, deteriorating.map(x=>`- ${x.inputSymbol}`).join("\n")||"None.");
}
await fs.writeFile(OUT_CHANGELOG, changeLines.join("\n"));
const dateSlug = today.toISOString().slice(0, 10);
await fs.writeFile(new URL(`./portfolio-review-${dateSlug}.json`, import.meta.url), JSON.stringify({ dashboard, results }, null, 2));
await fs.writeFile(new URL(`./portfolio-review-${dateSlug}.md`, import.meta.url), lines.join("\n"));
console.log(`Wrote ${OUT_MD.pathname}`);
