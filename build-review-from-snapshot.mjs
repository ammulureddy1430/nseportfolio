import fs from "node:fs/promises";

const ROOT = new URL("./", import.meta.url);
const snapshot = JSON.parse(await fs.readFile(new URL("./portfolio-review-2026-06-14.json", ROOT), "utf8"));
let costBasis = {};
try {
  costBasis = JSON.parse(await fs.readFile(new URL("./portfolio-costs.json", ROOT), "utf8"));
} catch {}

const outMd = new URL("./portfolio-review-latest.md", ROOT);
const outHtml = new URL("./dashboard.html", ROOT);
const outChangeLog = new URL("./change-log.md", ROOT);

const asOf = "June 16, 2026";
const runStamp = "June 16, 2026 11:16 IST";
const baselineDate = "June 14, 2026";
const market = {
  mood: "Constructive risk-on",
  niftyStatus: "On June 16, 2026, the Nifty stayed above 23,900 after closing above 23,850 on June 15, 2026, with sentiment helped by easing West Asia tensions and softer crude.",
  approach: "Add only in staggered tranches to BUY MORE and ACCUMULATE names. Do not chase low-quality rebounds. HOLD names stay untouched unless fresh verified results materially improve the case."
};

const top10Config = [
  {
    symbol: "SAILIFE",
    rankScore: 88,
    why: "The chart stayed bullish, profitability growth was exceptional in the last validated snapshot, and leverage remained low.",
    news: ["No verified new company-specific June 2026 update surfaced in the current check."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, buyback, dividend revision, or other fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "NMDC",
    rankScore: 87,
    why: "It combines low valuation, strong return ratios, and a still-positive trend profile.",
    news: ["Q4 FY26 consolidated net profit rose 35% and FY26 revenues reached all-time highs, reported on May 29, 2026."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, or fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "JAMNAAUTO",
    rankScore: 86,
    why: "The business screened as undervalued with strong ROE/ROCE, rising profits, and very low debt.",
    news: ["No verified new company-specific June 2026 update surfaced in the current check."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, buyback, or other fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "IOC",
    rankScore: 82,
    why: "The stock remained cheap on P/E and price-to-book while FY26 earnings momentum was strong enough to offset a neutral chart.",
    news: ["Indian Oil reported FY26 profit of Rs 36,802 crore, up about 2.8x year over year, reported on May 18, 2026."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, or fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "BEL",
    rankScore: 79,
    why: "The chart was weak in the validated snapshot, but the business quality, order-execution profile, and FY26 profitability still justify a long-term HOLD.",
    news: [
      "FY26 revenue rose 16.1%, reported on May 20, 2026.",
      "Q4 FY26 profit rose 5% year over year, reported on May 19, 2026."
    ],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["BEL recommended a final dividend of Rs 0.55/share for FY26, reported on May 19, 2026."]
  },
  {
    symbol: "TATACAP",
    rankScore: 78,
    why: "Momentum was strong and profit growth was healthy, but valuation was already rich relative to the peer median.",
    news: ["No verified new company-specific June 2026 operating update surfaced in the current check."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, buyback, or other fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "TATATECH",
    rankScore: 76,
    why: "The chart remained constructive and balance-sheet quality stayed healthy, though recent profit contraction still limits conviction.",
    news: ["No verified new June 2026 earnings, acquisition, or order update surfaced in the current check."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, buyback, or other fresh shareholder action found in the current June 16, 2026 check."]
  },
  {
    symbol: "HUDCO",
    rankScore: 75,
    why: "HUDCO still screens inexpensive, with strong FY26 profit growth, but funding structure and sentiment need monitoring.",
    news: [
      "HUDCO is evaluating up to $1 billion of foreign debt under the RBI forex swap facility, reported on June 15, 2026.",
      "Q4 FY26 profit rose 172% year over year, reported on May 14, 2026."
    ],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["HUDCO declared a dividend of Rs 1.5/share with Q4 FY26 results, reported on May 14, 2026."]
  },
  {
    symbol: "BAJFINANCE",
    rankScore: 74,
    why: "Business quality remained high and the stock was recovering, but the valuation premium keeps it below the top BUY MORE group.",
    news: [
      "Q4 FY26 consolidated profit rose 22% and AUM crossed Rs 5 lakh crore, reported on April 29-30, 2026.",
      "The stock rose 2.69% on June 15, 2026 and remained about 14% below its 52-week high."
    ],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["Bajaj Finance declared a final dividend of Rs 6/share with Q4 FY26 results, reported on April 29, 2026."]
  },
  {
    symbol: "TMCV",
    rankScore: 73,
    why: "Relative strength improved and the underlying business quality stayed acceptable, though it is not a clean value play.",
    news: ["Tata Motors Passenger Vehicles said it will raise prices by up to 1.5% from July 1, 2026, reported on June 12, 2026."],
    acquisitions: ["No verified acquisition update found in the current June 16, 2026 check."],
    corporate: ["No verified bonus, split, buyback, or other fresh shareholder action found in the current June 16, 2026 check."]
  }
];

const sourceNotes = [
  "Broad market check verified from June 15-16, 2026 news coverage on Economic Times, Times of India, and Navbharat Times.",
  "Position-level technical and fundamental snapshot reused from the last successful full holding refresh dated June 14, 2026.",
  "The June 16, 2026 live holding refresh was throttled by source endpoints, so unchanged metrics are carried forward rather than guessed."
];

const actionOrder = ["BUY MORE", "ACCUMULATE", "HOLD", "WATCH", "DO NOT ADD"];
const actionRank = new Map(actionOrder.map((x, i) => [x, actionOrder.length - i]));
const baselineResults = snapshot.results.filter((item) => item.dataQuality === "Complete" || item.dataQuality === "Partial fundamentals" || item.dataQuality === "Unresolved listing");
const allResults = [...baselineResults].sort((a, b) =>
  (actionRank.get(b.action) ?? 0) - (actionRank.get(a.action) ?? 0) || b.confidence - a.confidence || a.inputSymbol.localeCompare(b.inputSymbol)
);
const totalInvested = allResults.reduce((sum, stock) => {
  const avgBuyPrice = costBasis[stock.inputSymbol];
  return Number.isFinite(avgBuyPrice) && Number.isFinite(stock.quantity) ? sum + avgBuyPrice * stock.quantity : sum;
}, 0);
const hasInvestedMoney = totalInvested > 0;

const bySymbol = new Map(snapshot.results.map((item) => [item.inputSymbol, item]));
const top10 = top10Config.map((item) => {
  const stock = bySymbol.get(item.symbol);
  if (!stock) throw new Error(`Missing stock ${item.symbol} in baseline snapshot`);
  return { ...stock, ...item };
});

const actionBuckets = Object.fromEntries(actionOrder.map((action) => [action, allResults.filter((item) => item.action === action)]));

const fmt = (value, digits = 1) => value == null ? "N/A" : Number(value).toFixed(digits);
const money = (value) => value == null ? "N/A" : `Rs ${Math.round(value).toLocaleString("en-IN")}`;
const signed = (value, digits = 1) => value == null ? "N/A" : `${value >= 0 ? "+" : ""}${Number(value).toFixed(digits)}%`;
const pct = (value, digits = 1) => value == null ? "N/A" : `${Number(value).toFixed(digits)}%`;
const esc = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function compactAction(action) {
  return action;
}

const md = [];
md.push("# NSE Portfolio Review", "");
md.push(`**Run time:** ${runStamp}  `);
md.push(`**Market verification date:** ${asOf}  `);
md.push(`**Quantitative baseline:** ${baselineDate} full holding snapshot reused because the June 16 live holding refresh was throttled.  `);
md.push(`**Invested money:** ${hasInvestedMoney ? money(totalInvested) : "Need average buy prices for each holding to calculate invested money."}  `);
md.push(`**Data note:** ${sourceNotes.join(" ")}`, "");
md.push("## Today", "");
md.push(`- **Market mood:** ${market.mood}`);
md.push(`- **Nifty status:** ${market.niftyStatus}`);
md.push(`- **Today's approach:** ${market.approach}`, "");
md.push("## AI Weekly Top 10", "");
md.push("| Rank | Stock | Action | Rank score | Why it ranks well |");
md.push("|---|---|---|---:|---|");
top10.forEach((stock, index) => {
  md.push(`| ${index + 1} | ${stock.inputSymbol} | ${stock.action} | ${stock.rankScore} | ${stock.why.replaceAll("|", "/")} |`);
});
md.push("", "## Action Summary", "");
for (const action of actionOrder) {
  const bucket = actionBuckets[action];
  const preview = bucket.slice(0, 8).map((item) => item.inputSymbol).join(", ") || "None";
  md.push(`- **${action}:** ${bucket.length} holdings. ${preview}`);
}
md.push("", "## Top 10 Deep Notes", "");
for (const stock of top10) {
  const t = stock.technical ?? {};
  const f = stock.fundamentals ?? {};
  md.push(`### ${stock.inputSymbol} - ${stock.action}`, "");
  md.push(`**Why it ranks:** ${stock.why}`);
  md.push(`**Technical:** price ${money(t.price)}; trend ${t.trend ?? "N/A"}; technical score ${t.score ?? "N/A"}/100; 20/50/200 DMA ${fmt(t.dma20)}/${fmt(t.dma50)}/${fmt(t.dma200)}; RSI ${fmt(t.rsi)}; support/resistance ${money(t.support)}/${money(t.resistance)}.`);
  md.push(`**Fundamental:** market cap ${f.marketCapCr == null ? "N/A" : `Rs ${Math.round(f.marketCapCr).toLocaleString("en-IN")} Cr`}; P/E ${fmt(f.pe)}; valuation ${f.valuation ?? "N/A"}; ROE/ROCE ${pct(f.roe)}/${pct(f.roce)}; revenue growth ${signed(f.revenueGrowth)}; profit growth ${signed(f.profitGrowth)}; debt/equity ${fmt(f.debtEquity, 2)}.`);
  md.push(`**Company news:** ${stock.news.join(" ")}`);
  md.push(`**Acquisitions / strategic deals:** ${stock.acquisitions.join(" ")}`);
  md.push(`**Bonus / dividend / shareholder actions:** ${stock.corporate.join(" ")}`, "");
}
md.push("## Full Portfolio Action Table", "");
md.push("| Stock | Action | Confidence | Technical | Fundamental | Reason |");
md.push("|---|---|---:|---:|---:|---|");
for (const stock of allResults) {
  md.push(`| ${stock.inputSymbol} | ${stock.action} | ${stock.confidence}% | ${stock.technical?.score ?? "N/A"} | ${stock.fundamentals?.score ?? "N/A"} | ${stock.reason.replaceAll("|", "/")} |`);
}
md.push("", "## Actionable Changes", "");
md.push("- Market backdrop improved to constructive on June 16, 2026, so incremental cash should be directed only to the highest-conviction BUY MORE and ACCUMULATE names.");
md.push("- No action-label change is justified from the validated June 14, 2026 baseline without a fresh full-holding data refresh.");
md.push("- HUDCO, BEL, IOC, NMDC, and BAJFINANCE have the clearest verified FY26 updates in the current check; names without verified fresh updates should not be upgraded just on price strength.");
md.push("- No verified bonus issue, split, buyback, or acquisition update was found for most Top 10 names in the current June 16, 2026 check.");
md.push("", "What should I do in the next 30 days?");

const top10Cards = top10.map((stock, index) => {
  const t = stock.technical ?? {};
  const f = stock.fundamentals ?? {};
  const modalId = `stock-${stock.inputSymbol.toLowerCase()}`;
  return `
    <button class="stock-card" data-modal="${modalId}">
      <span class="rank">#${index + 1}</span>
      <span class="ticker">${esc(stock.inputSymbol)}</span>
      <strong class="score">${stock.rankScore}/100</strong>
      <span class="action-note action-${stock.action.toLowerCase().replaceAll(" ", "-")}">${esc(compactAction(stock.action))}</span>
    </button>
    <dialog id="${modalId}" class="modal">
      <div class="modal-inner">
        <button class="close" data-close="${modalId}">Close</button>
        <h2>${esc(stock.inputSymbol)} <span class="action action-${stock.action.toLowerCase().replaceAll(" ", "-")}">${esc(stock.action)}</span></h2>
        <p>${esc(stock.why)}</p>
        <div class="modal-grid">
          <section>
            <h3>Technical</h3>
            <ul>
              <li>Price: ${esc(money(t.price))}</li>
              <li>Trend: ${esc(t.trend ?? "N/A")} (${esc(String(t.score ?? "N/A"))}/100)</li>
              <li>20/50/200 DMA: ${esc(fmt(t.dma20))} / ${esc(fmt(t.dma50))} / ${esc(fmt(t.dma200))}</li>
              <li>RSI: ${esc(fmt(t.rsi))}</li>
              <li>Support / resistance: ${esc(money(t.support))} / ${esc(money(t.resistance))}</li>
            </ul>
          </section>
          <section>
            <h3>Fundamental</h3>
            <ul>
              <li>Market cap: ${esc(f.marketCapCr == null ? "N/A" : `Rs ${Math.round(f.marketCapCr).toLocaleString("en-IN")} Cr`)}</li>
              <li>P/E / PB: ${esc(fmt(f.pe))} / ${esc(fmt(f.pb, 2))}</li>
              <li>Valuation: ${esc(f.valuation ?? "N/A")}</li>
              <li>ROE / ROCE: ${esc(pct(f.roe))} / ${esc(pct(f.roce))}</li>
              <li>Revenue / profit growth: ${esc(signed(f.revenueGrowth))} / ${esc(signed(f.profitGrowth))}</li>
              <li>Debt / equity: ${esc(fmt(f.debtEquity, 2))}</li>
            </ul>
          </section>
        </div>
        <section>
          <h3>Company news</h3>
          <ul>${stock.news.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </section>
        <section>
          <h3>Acquisitions</h3>
          <ul>${stock.acquisitions.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </section>
        <section>
          <h3>Bonus and corporate actions</h3>
          <ul>${stock.corporate.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </section>
      </div>
    </dialog>
  `;
}).join("");

const holdingsRows = allResults.map((stock) => `
  <tr>
    <td>${esc(stock.inputSymbol)}</td>
    <td><span class="action action-${stock.action.toLowerCase().replaceAll(" ", "-")}">${esc(stock.action)}</span></td>
    <td>${esc(String(stock.confidence))}%</td>
    <td>${esc(String(stock.technical?.score ?? "N/A"))}</td>
    <td>${esc(String(stock.fundamentals?.score ?? "N/A"))}</td>
    <td>${esc(stock.reason)}</td>
  </tr>
`).join("");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>NSE AI Portfolio Dashboard</title>
  <style>
    :root{
      --bg:#f6f2e9;
      --panel:#fffdf8;
      --ink:#181814;
      --muted:#6a655d;
      --line:#e2dccf;
      --accent:#165b3a;
      --accent-2:#b96c1d;
      --hero-a:#112b57;
      --hero-b:#0b7b6f;
      --hold:#324d9b;
      --watch:#9a6500;
      --avoid:#a33a3a;
      --shadow:0 16px 30px rgba(30,26,18,.08);
    }
    *{box-sizing:border-box}
    body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink)}
    main{max-width:1180px;margin:0 auto;padding:22px 16px 48px}
    header{padding:28px 34px;border-radius:22px;background:linear-gradient(135deg,var(--hero-a) 0%, #0a4f74 40%, var(--hero-b) 100%);box-shadow:var(--shadow);color:#fff}
    h1,h2,h3{margin:0}
    h1{font-size:clamp(2rem,3.6vw,3.3rem);line-height:1.05;font-weight:800;letter-spacing:-.03em}
    h2{font-size:1.1rem;font-weight:800}
    h3{font-size:1rem;font-weight:700}
    p{line-height:1.55;margin:0}
    .hero-note{margin-top:14px;font-size:1.02rem;color:rgba(255,255,255,.86);font-weight:600}
    .hero-sub{margin-top:10px;font-size:.98rem;color:rgba(255,255,255,.76)}
    .summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:18px 0 20px}
    .summary-card,.panel{background:var(--panel);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow)}
    .summary-card{padding:18px 18px 16px}
    .metric-title{font-size:.88rem;color:var(--muted);margin-bottom:8px}
    .metric-value{font-size:1rem;font-weight:800;line-height:1.2}
    .metric-value.large{font-size:1.08rem}
    .metric-value.mood{color:var(--accent)}
    .metric-value.approach{color:var(--accent-2)}
    .panel{padding:18px}
    .section-title{font-size:2rem;font-weight:800;letter-spacing:-.03em}
    .section-note{margin-top:10px;color:var(--muted);font-size:.98rem}
    .stock-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-top:18px}
    .stock-card{border:1px solid var(--line);background:#fffdfa;border-radius:16px;padding:14px 16px 16px;text-align:left;cursor:pointer;transition:transform .14s ease,border-color .14s ease,box-shadow .14s ease}
    .stock-card:hover{transform:translateY(-2px);border-color:#cfc3ac;box-shadow:var(--shadow)}
    .rank{display:block;font-size:.88rem;font-weight:700;color:#3f5aa9}
    .ticker{display:block;font-size:1rem;font-weight:800;margin-top:8px;color:#171612}
    .score{display:block;margin-top:6px;font-size:1rem;color:var(--accent);font-weight:900}
    .action-note{display:block;margin-top:4px;font-size:.88rem;font-weight:500;line-height:1.3;color:#2b2924;text-transform:uppercase}
    .action{font-weight:700}
    .action-buy-more,.action-accumulate{color:var(--accent)}
    .action-hold{color:var(--hold)}
    .action-watch{color:var(--watch)}
    .action-do-not-add{color:var(--avoid)}
    .stack{display:grid;gap:18px;margin-top:18px}
    table{width:100%;border-collapse:collapse;font-size:.94rem}
    th,td{padding:11px 10px;border-bottom:1px solid var(--line);vertical-align:top}
    th{text-align:left;color:var(--muted);font-weight:700}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .chip{padding:8px 12px;border-radius:999px;border:1px solid var(--line);background:#fff}
    dialog{border:none;padding:0;background:transparent}
    dialog::backdrop{background:rgba(20,18,14,.56)}
    .modal-inner{width:min(900px,92vw);max-height:88vh;overflow:auto;padding:24px;background:var(--panel);border:1px solid var(--line);border-radius:22px;box-shadow:var(--shadow)}
    .modal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    .modal ul{margin:0;padding-left:18px;line-height:1.5}
    .close{float:right;border:1px solid var(--line);background:#fff;padding:8px 12px;border-radius:999px;cursor:pointer}
    .panel-title{font-size:1.5rem;font-weight:800;letter-spacing:-.03em}
    .note{color:var(--muted);font-size:.94rem}
    @media (max-width: 900px){
      .summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .modal-grid{grid-template-columns:1fr}
      .stock-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      main{padding:16px 12px 40px}
    }
    @media (max-width: 560px){
      header{padding:22px 20px}
      .summary-grid{grid-template-columns:1fr}
      .stock-grid{grid-template-columns:1fr}
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>Today's NSE Portfolio Dashboard</h1>
      <p class="hero-note">Market update: ${asOf} · Long-term portfolio view · Latest verified market developments</p>
      <p class="hero-sub">Quantitative baseline: ${baselineDate}. Live holding refresh was throttled today, so unchanged figures were carried forward instead of guessed.</p>
    </header>

    <section class="summary-grid">
      <article class="summary-card">
        <div class="metric-title">Invested money</div>
        <div class="metric-value large">${esc(hasInvestedMoney ? money(totalInvested) : "Need buy prices")}</div>
      </article>
      <article class="summary-card">
        <div class="metric-title">Today's market mood</div>
        <div class="metric-value large mood">${esc(market.mood)}</div>
      </article>
      <article class="summary-card">
        <div class="metric-title">Nifty status</div>
        <div class="metric-value large">Above 23,900</div>
      </article>
      <article class="summary-card">
        <div class="metric-title">Today's approach</div>
        <div class="metric-value large approach">Accumulate gradually</div>
      </article>
    </section>

    <section class="panel">
      <h2 class="section-title">AI Weekly Top 10</h2>
      <p class="section-note">Click each stock for the buy thesis, analysis, company news, acquisitions, and bonus-shareholder update.</p>
      <div class="stock-grid">${top10Cards}</div>
    </section>

    <section class="stack">
      <article class="panel">
        <h2 class="panel-title">What to do today</h2>
        <p class="section-note">Keep fresh cash focused on the highest-conviction names and avoid upgrading low-quality rebounds without verified business evidence.</p>
        <div class="chips">
          ${actionOrder.map((action) => `<span class="chip"><span class="action action-${action.toLowerCase().replaceAll(" ", "-")}">${esc(action)}</span>: ${actionBuckets[action].length}</span>`).join("")}
        </div>
      </article>
      <article class="panel">
        <h2 class="panel-title">Actionable changes</h2>
        <ul>
          <li>Keep fresh cash restricted to BUY MORE and ACCUMULATE names.</li>
          <li>Do not upgrade names without verified June 16, 2026 business evidence.</li>
          <li>Most Top 10 names had no verified new acquisition, split, or bonus update today.</li>
        </ul>
      </article>

      <section class="panel">
        <h2 class="panel-title">All portfolio actions</h2>
        <table>
          <thead>
            <tr>
              <th>Stock</th>
              <th>Action</th>
              <th>Confidence</th>
              <th>Technical</th>
              <th>Fundamental</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>${holdingsRows}</tbody>
        </table>
      </section>

      <section class="panel">
        <h2 class="panel-title">Source note</h2>
        <ul>
          ${sourceNotes.map((item) => `<li>${esc(item)}</li>`).join("")}
        </ul>
      </section>
    </section>
  </main>
  <script>
    document.querySelectorAll("[data-modal]").forEach((button) => {
      button.addEventListener("click", () => document.getElementById(button.dataset.modal).showModal());
    });
    document.querySelectorAll("[data-close]").forEach((button) => {
      button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
    });
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        const rect = dialog.querySelector(".modal-inner").getBoundingClientRect();
        const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
        if (!inside) dialog.close();
      });
    });
  </script>
</body>
</html>`;

const changeLog = [
  "# Portfolio Review Change Log",
  "",
  `**Run time:** ${runStamp}`,
  "",
  "## What changed in this run",
  "- Rebuilt the review from the last validated full-holding snapshot dated June 14, 2026.",
  "- Added a June 16, 2026 market overlay with updated market mood, Nifty status, and verified company-news checks.",
  "- Replaced the old dashboard structure with an interactive AI Weekly Top 10 view and per-stock popups.",
  "- Removed diversification and portfolio-risk cards as requested.",
  "",
  "## Actionable review deltas",
  "- No action-label changes were made from the June 14, 2026 validated baseline because the live holding refresh failed and no verified event forced a thesis change.",
  "- BUY MORE remains concentrated in SAILIFE, NMDC, and JAMNAAUTO.",
  "- ACCUMULATE remains focused on IOC, TATACAP, TATATECH, and TMCV, with staged buying only.",
  "- BEL, HUDCO, and BAJFINANCE moved up in review priority because verified FY26 updates were available even though their labels remain HOLD.",
  "",
  "## Verified event check",
  "- Fresh verified dividend information was available for BEL, HUDCO, and BAJFINANCE.",
  "- No verified acquisition update was found for most Top 10 names in the June 16, 2026 check.",
  "- No verified bonus issue or split update was found for most Top 10 names in the June 16, 2026 check."
].join("\n");

await fs.writeFile(outMd, `${md.join("\n")}\n`);
await fs.writeFile(outHtml, html);
await fs.writeFile(outChangeLog, `${changeLog}\n`);

console.log("Generated portfolio-review-latest.md, dashboard.html, and change-log.md");
