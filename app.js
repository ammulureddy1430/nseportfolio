const stocks = [
  { symbol: "HINDALCO", name: "Hindalco Industries", sector: "Metals", price: 642.8, change: 2.81, volume: 10942179, signal: "Relative strength" },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Conglomerate", price: 2485.7, change: 2.77, volume: 2188912, signal: "Breakout watch" },
  { symbol: "TRENT", name: "Trent", sector: "Retail", price: 5728.4, change: 2.64, volume: 1392767, signal: "Momentum" },
  { symbol: "ADANIPORTS", name: "Adani Ports & SEZ", sector: "Infrastructure", price: 1421.6, change: 2.51, volume: 7476052, signal: "Volume support" },
  { symbol: "ETERNAL", name: "Eternal", sector: "Consumer Internet", price: 214.2, change: 2.44, volume: 48279727, signal: "High liquidity" },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking", price: 1668.4, change: 1.78, volume: 62861293, signal: "Index support" },
  { symbol: "ONGC", name: "ONGC", sector: "Energy", price: 253.7, change: 1.69, volume: 13626398, signal: "Defensive bid" },
  { symbol: "HDFCLIFE", name: "HDFC Life Insurance", sector: "Insurance", price: 594.8, change: 1.4, volume: 3022526, signal: "Steady accumulation" },
  { symbol: "TITAN", name: "Titan", sector: "Consumer", price: 3128.2, change: -1.34, volume: 1283713, signal: "Profit booking" },
  { symbol: "APOLLOHOSP", name: "Apollo Hospitals", sector: "Healthcare", price: 6844.5, change: -1.16, volume: 400487, signal: "Weak close" },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "NBFC", price: 6732.9, change: -1.08, volume: 2477680, signal: "Rate-sensitive" },
  { symbol: "DRREDDY", name: "Dr. Reddy's Lab", sector: "Pharma", price: 1216.3, change: -0.97, volume: 1230733, signal: "Distribution" },
  { symbol: "SBILIFE", name: "SBI Life Insurance", sector: "Insurance", price: 1430.1, change: -0.82, volume: 5153618, signal: "Under pressure" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", price: 1681.5, change: -0.74, volume: 6241160, signal: "Cooling off" }
];

const sectorData = [
  { name: "IT", change: 2.66 },
  { name: "Metals", change: 0.49 },
  { name: "NIFTY 50", change: 0.05 },
  { name: "Oil & Gas", change: -0.37 },
  { name: "Healthcare", change: -0.82 },
  { name: "Bank", change: -1.1 },
  { name: "Auto", change: -1.7 },
  { name: "FMCG", change: -2.3 }
];

const flowHistory = [
  { date: "22 May", fii: -4440.47, dii: 6003.53 },
  { date: "25 May", fii: 821.75, dii: 3856.88 },
  { date: "26 May", fii: -2407.87, dii: 1361.43 },
  { date: "27 May", fii: -1042.7, dii: 3821 },
  { date: "01 Jun", fii: -3911.68, dii: 5109.13 },
  { date: "02 Jun", fii: -8362.92, dii: 9589.32 },
  { date: "03 Jun", fii: -5616.56, dii: 5740.89 }
];

const searchInput = document.querySelector("#searchInput");
const sectorFilter = document.querySelector("#sectorFilter");
const viewFilter = document.querySelector("#viewFilter");
const gainersList = document.querySelector("#gainersList");
const losersList = document.querySelector("#losersList");
const stockTable = document.querySelector("#stockTable");
const resultCount = document.querySelector("#resultCount");

function formatCurrency(value) {
  return `Rs ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatVolume(value) {
  if (value >= 10000000) return `${(value / 10000000).toFixed(2)} Cr`;
  if (value >= 100000) return `${(value / 100000).toFixed(2)} L`;
  return value.toLocaleString("en-IN");
}

function changeClass(value) {
  return value >= 0 ? "positive" : "negative";
}

function renderRankList(target, rows) {
  target.innerHTML = rows
    .map((stock, index) => `
      <div class="rank-row">
        <span class="rank-index">${index + 1}</span>
        <span>
          <span class="stock-name">${stock.name}</span>
          <span class="stock-meta">${stock.symbol} • ${stock.sector} • Vol ${formatVolume(stock.volume)}</span>
        </span>
        <span class="change ${changeClass(stock.change)}">${stock.change > 0 ? "+" : ""}${stock.change.toFixed(2)}%</span>
      </div>
    `)
    .join("");
}

function filteredStocks() {
  const query = searchInput.value.trim().toLowerCase();
  const sector = sectorFilter.value;
  const view = viewFilter.value;

  return stocks.filter((stock) => {
    const matchesQuery = !query || `${stock.name} ${stock.symbol} ${stock.sector}`.toLowerCase().includes(query);
    const matchesSector = sector === "All" || stock.sector === sector;
    const matchesView = view === "all" || (view === "gainers" && stock.change > 0) || (view === "losers" && stock.change < 0);
    return matchesQuery && matchesSector && matchesView;
  });
}

function renderTable() {
  const rows = filteredStocks().sort((a, b) => b.change - a.change);
  resultCount.textContent = `${rows.length} results`;
  stockTable.innerHTML = rows
    .map((stock) => `
      <tr>
        <td><strong>${stock.name}</strong><br><span class="stock-meta">${stock.symbol}</span></td>
        <td>${stock.sector}</td>
        <td>${formatCurrency(stock.price)}</td>
        <td class="${changeClass(stock.change)}"><strong>${stock.change > 0 ? "+" : ""}${stock.change.toFixed(2)}%</strong></td>
        <td>${formatVolume(stock.volume)}</td>
        <td><span class="signal ${changeClass(stock.change)}">${stock.signal}</span></td>
      </tr>
    `)
    .join("");
}

function seedControls() {
  [...new Set(stocks.map((stock) => stock.sector))]
    .sort()
    .forEach((sector) => {
      const option = document.createElement("option");
      option.value = sector;
      option.textContent = sector;
      sectorFilter.append(option);
    });
}

function drawBarChart(canvas, data, options) {
  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth;
  const height = canvas.height;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  ctx.font = "12px Inter, sans-serif";

  const values = data.flatMap(options.values);
  const max = Math.max(...values.map((value) => Math.abs(value))) || 1;
  const padding = { top: 18, right: 20, bottom: 42, left: 48 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const zeroY = padding.top + chartH / 2;

  ctx.strokeStyle = "#d9dee5";
  ctx.beginPath();
  ctx.moveTo(padding.left, zeroY);
  ctx.lineTo(width - padding.right, zeroY);
  ctx.stroke();

  data.forEach((item, index) => {
    const groupW = chartW / data.length;
    const startX = padding.left + index * groupW + groupW * 0.18;
    const bars = options.values(item);
    bars.forEach((value, barIndex) => {
      const barW = options.grouped ? groupW * 0.24 : groupW * 0.56;
      const x = startX + (options.grouped ? barIndex * (barW + 5) : groupW * 0.12);
      const barH = Math.abs(value) / max * (chartH / 2 - 12);
      const y = value >= 0 ? zeroY - barH : zeroY;
      ctx.fillStyle = options.colors[barIndex] || (value >= 0 ? "#178a5b" : "#c94949");
      ctx.fillRect(x, y, barW, barH);
    });
    ctx.fillStyle = "#64707d";
    ctx.textAlign = "center";
    ctx.fillText(item.name || item.date, padding.left + index * groupW + groupW / 2, height - 16);
  });
}

function drawCharts() {
  drawBarChart(document.querySelector("#flowChart"), flowHistory, {
    grouped: true,
    colors: ["#c94949", "#178a5b"],
    values: (item) => [item.fii, item.dii]
  });
  drawBarChart(document.querySelector("#sectorChart"), sectorData, {
    grouped: false,
    colors: ["#2f6faa"],
    values: (item) => [item.change]
  });
}

function boot() {
  seedControls();
  const top = [...stocks].sort((a, b) => b.change - a.change)[0];
  const low = [...stocks].sort((a, b) => a.change - b.change)[0];
  document.querySelector("#topPerformer").textContent = top.name;
  document.querySelector("#topPerformerMeta").textContent = `${top.change > 0 ? "+" : ""}${top.change.toFixed(2)}% • ${top.sector}`;
  document.querySelector("#lowPerformer").textContent = low.name;
  document.querySelector("#lowPerformerMeta").textContent = `${low.change.toFixed(2)}% • ${low.sector}`;
  renderRankList(gainersList, [...stocks].filter((stock) => stock.change > 0).sort((a, b) => b.change - a.change).slice(0, 5));
  renderRankList(losersList, [...stocks].filter((stock) => stock.change < 0).sort((a, b) => a.change - b.change).slice(0, 5));
  renderTable();
  drawCharts();
}

[searchInput, sectorFilter, viewFilter].forEach((control) => control.addEventListener("input", renderTable));
window.addEventListener("resize", drawCharts);
boot();
