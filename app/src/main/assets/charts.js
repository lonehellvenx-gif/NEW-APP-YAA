// DompetKu v2.0.0 — Modern Interactive SVG Infographics (Work Item [7])
(function () {
  const CHART_PALETTE = [
    "#E11D48", "#2563EB", "#D97706", "#7C3AED",
    "#0D9488", "#EA580C", "#0284C7", "#16A34A",
    "#DB2777", "#4F46E5", "#CA8A04", "#64748B"
  ];
  const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  let selectedDonutCatId = null;

  function renderEmpty(el, ico, title, sub) {
    el.innerHTML = `<div class="empty-state"><span class="empty-ico">${ico}</span><b>${title}</b><br/>${sub}</div>`;
  }

  function assignDistinctColor(index) {
    return CHART_PALETTE[index % CHART_PALETTE.length];
  }

  function drawDonut(el, txs, ctx) {
    const byCat = {};
    txs.filter(t => t.type === "expense").forEach(t => {
      const k = t.categoryId || "c_other_e";
      byCat[k] = (byCat[k] || 0) + Number(t.amount || 0);
    });
    const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, [, v]) => s + v, 0);
    if (!total) {
      selectedDonutCatId = null;
      return renderEmpty(el, "🍩", "Belum Ada Pengeluaran", "Catat transaksi pengeluaran untuk melihat proporsi kategori.");
    }
    if (selectedDonutCatId && !byCat[selectedDonutCatId]) selectedDonutCatId = null;

    const r = 68, cx = 100, cy = 100, C = 2 * Math.PI * r;
    let offset = 0;
    const items = entries.map(([cid, val], i) => {
      const cat = ctx.getCat(cid);
      const color = assignDistinctColor(i);
      const pct = Math.round((val / total) * 100);
      return { cid, val, cat, color, pct };
    });

    const arcs = items.map(item => {
      const len = Math.max(1.5, (item.val / total) * C);
      const isSelected = selectedDonutCatId === item.cid;
      const isDimmed = selectedDonutCatId && !isSelected;
      const sw = isSelected ? 30 : 24;
      const op = isDimmed ? 0.3 : 1;
      const circle = `<circle class="donut-slice" cx="${cx}" cy="${cy}" r="${r}" fill="none"
        stroke="${item.color}" stroke-width="${sw}" opacity="${op}"
        stroke-dasharray="${len} ${Math.max(0, C - len)}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${cx} ${cy})" data-cid="${item.cid}" />`;
      offset += len;
      return circle;
    }).join("");

    const activeItem = items.find(i => i.cid === selectedDonutCatId);
    const centerTop = activeItem ? `${activeItem.cat.icon} ${activeItem.cat.name.slice(0, 14)}` : "TOTAL KELUAR";
    const centerMid = activeItem ? ctx.formatIdr(activeItem.val) : ctx.formatIdr(total);
    const centerBot = activeItem ? `${activeItem.pct}% dari total` : `${items.length} kategori • Tap iris`;

    const legend = items.slice(0, 8).map(item => {
      const cls = selectedDonutCatId
        ? (selectedDonutCatId === item.cid ? "legend-chip active" : "legend-chip dimmed")
        : "legend-chip";
      return `<button type="button" class="${cls}" data-cid="${item.cid}">
        <span class="legend-dot" style="background:${item.color}"></span>
        <span>${ctx.escapeHtml(item.cat.name)} ${item.pct}%</span>
      </button>`;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 200 200" width="196" height="196">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="24" />
        ${arcs}
        <text x="100" y="88" text-anchor="middle" font-size="9.5" fill="var(--text-muted)" font-weight="700">${ctx.escapeHtml(centerTop)}</text>
        <text x="100" y="106" text-anchor="middle" font-size="11.5" fill="var(--text)" font-weight="800">${ctx.escapeHtml(centerMid)}</text>
        <text x="100" y="121" text-anchor="middle" font-size="9" fill="var(--text-muted)" font-weight="600">${ctx.escapeHtml(centerBot)}</text>
      </svg>
      <div class="chart-legend">${legend}</div>`;

    const toggle = (cid) => {
      selectedDonutCatId = (selectedDonutCatId === cid) ? null : cid;
      drawDonut(el, txs, ctx);
    };
    el.querySelectorAll("[data-cid]").forEach(node => {
      node.addEventListener("click", () => toggle(node.getAttribute("data-cid")));
    });
  }

  function buildAdaptiveBuckets(txs, range) {
    const tf = range.timeframe || "daily";
    const buckets = {};
    const order = [];
    const ensure = (key, label) => {
      if (!buckets[key]) { buckets[key] = { key, label, inc: 0, exp: 0 }; order.push(key); }
      return buckets[key];
    };

    if (tf === "daily") {
      const sorted = [...txs].sort((a, b) => (a.time || "00:00").localeCompare(b.time || "00:00"));
      sorted.forEach(t => {
        if (t.type !== "income" && t.type !== "expense") return;
        const hr = (t.time || "12:00").slice(0, 2) + ":00";
        const b = ensure(hr, hr);
        if (t.type === "income") b.inc += Number(t.amount || 0);
        else b.exp += Number(t.amount || 0);
      });
    } else if (tf === "three_months" || tf === "yearly") {
      const s = range.startDate.split("-").map(Number);
      const e = range.endDate.split("-").map(Number);
      let y = s[0], m = s[1], guard = 0;
      while ((y < e[0] || (y === e[0] && m <= e[1])) && guard++ < 24) {
        const key = `${y}-${String(m).padStart(2, "0")}`;
        ensure(key, MONTH_SHORT[m - 1]);
        m++;
        if (m > 12) { m = 1; y++; }
      }
      txs.forEach(t => {
        if (t.type !== "income" && t.type !== "expense") return;
        const key = (t.date || "").slice(0, 7);
        const b = ensure(key, MONTH_SHORT[(Number(key.slice(5, 7)) || 1) - 1] || key);
        if (t.type === "income") b.inc += Number(t.amount || 0);
        else b.exp += Number(t.amount || 0);
      });
    } else {
      const sorted = [...txs].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      sorted.forEach(t => {
        if (t.type !== "income" && t.type !== "expense") return;
        const key = t.date;
        const lbl = key.slice(8, 10) + "/" + key.slice(5, 7);
        const b = ensure(key, lbl);
        if (t.type === "income") b.inc += Number(t.amount || 0);
        else b.exp += Number(t.amount || 0);
      });
    }
    return order.map(k => buckets[k]).slice(-12);
  }

  function drawBar(el, txs, range, ctx) {
    const items = buildAdaptiveBuckets(txs, range);
    if (!items.length) {
      return renderEmpty(el, "📊", "Belum Ada Aktivitas", "Pemasukan & pengeluaran periode ini akan tampil sebagai grafik batang.");
    }
    const maxVal = Math.max(1, ...items.flatMap(b => [b.inc, b.exp]));
    const W = 340, H = 188, padL = 8, padR = 8, padB = 28, padT = 18;
    const plotH = H - padB - padT;
    const colW = (W - padL - padR) / items.length;

    const gridLines = [0.25, 0.5, 0.75, 1].map(f => {
      const gy = (H - padB) - f * plotH;
      return `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--border)" stroke-dasharray="3 3" stroke-width="0.8" />`;
    }).join("");

    const bars = items.map((b, i) => {
      const x = padL + i * colW;
      const hInc = (b.inc / maxVal) * plotH;
      const hExp = (b.exp / maxVal) * plotH;
      const bw = Math.max(4, Math.min(14, colW * 0.36));
      const xInc = x + (colW - (bw * 2 + 2)) / 2;
      const xExp = xInc + bw + 2;
      const showLbl = items.length <= 7 || i % 2 === 0 || i === items.length - 1;
      const tip = `${b.label}: Masuk ${ctx.formatIdr(b.inc)} | Keluar ${ctx.formatIdr(b.exp)}`;
      return `<g class="bar-anim" data-tip="${ctx.escapeHtml(tip)}" style="cursor:pointer;">
        <rect x="${xInc}" y="${H - padB - hInc}" width="${bw}" height="${Math.max(0, hInc)}" rx="3" fill="var(--tx-income)" />
        <rect x="${xExp}" y="${H - padB - hExp}" width="${bw}" height="${Math.max(0, hExp)}" rx="3" fill="var(--tx-expense)" />
        ${showLbl ? `<text x="${x + colW / 2}" y="${H - 9}" text-anchor="middle" font-size="9" fill="var(--text-muted)" font-weight="600">${ctx.escapeHtml(b.label)}</text>` : ""}
      </g>`;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:205px;">
        ${gridLines}
        ${bars}
        <text x="${W - padR}" y="12" text-anchor="end" font-size="9" fill="var(--text-muted)" font-weight="700">Maks: ${ctx.escapeHtml(ctx.formatCompact(maxVal))}</text>
      </svg>
      <div class="chart-legend">
        <span class="legend-chip"><span class="legend-dot" style="background:var(--tx-income)"></span>Pemasukan</span>
        <span class="legend-chip"><span class="legend-dot" style="background:var(--tx-expense)"></span>Pengeluaran</span>
      </div>`;

    el.querySelectorAll("[data-tip]").forEach(g => g.addEventListener("click", () => ctx.toast(g.getAttribute("data-tip"))));
  }

  function drawLine(el, txs, range, ctx) {
    const items = buildAdaptiveBuckets(txs, range);
    if (!items.length) {
      return renderEmpty(el, "📈", "Belum Ada Tren", "Catat transaksi untuk melihat tren pengeluaran dari waktu ke waktu.");
    }
    const pts = items.length === 1 ? [items[0], items[0]] : items;
    const maxV = Math.max(1, ...pts.map(p => p.exp));
    const W = 340, H = 185, pad = 24;
    const coords = pts.map((p, i) => ({
      x: pad + (i / Math.max(1, pts.length - 1)) * (W - pad * 2),
      y: (H - pad) - (p.exp / maxV) * (H - pad * 2),
      label: p.label,
      val: p.exp
    }));

    const lineD = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaD = `${lineD} L${coords[coords.length - 1].x},${H - pad} L${coords[0].x},${H - pad} Z`;
    const dots = coords.map(c =>
      `<circle cx="${c.x}" cy="${c.y}" r="4" fill="var(--tx-expense)" stroke="var(--surface)" stroke-width="1.5"
        style="cursor:pointer;" data-tip="${ctx.escapeHtml(c.label + ': ' + ctx.formatIdr(c.val))}" />`
    ).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:200px;">
        <defs>
          <linearGradient id="expAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--tx-expense)" stop-opacity="0.32" />
            <stop offset="100%" stop-color="var(--tx-expense)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <path d="${areaD}" fill="url(#expAreaGrad)" />
        <path d="${lineD}" fill="none" stroke="var(--tx-expense)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        ${dots}
        <text x="${pad}" y="${H - 6}" font-size="9.5" fill="var(--text-muted)">${ctx.escapeHtml(coords[0].label)}</text>
        <text x="${W - pad}" y="${H - 6}" text-anchor="end" font-size="9.5" fill="var(--text-muted)">${ctx.escapeHtml(coords[coords.length - 1].label)}</text>
        <text x="${W - pad}" y="13" text-anchor="end" font-size="9.5" fill="var(--tx-expense)" font-weight="800">Puncak: ${ctx.escapeHtml(ctx.formatIdr(maxV))}</text>
      </svg>`;

    el.querySelectorAll("[data-tip]").forEach(c => c.addEventListener("click", () => ctx.toast(c.getAttribute("data-tip"))));
  }

  function buildBalanceOhlc(allTxs, activePockets, range) {
    const sorted = [...allTxs].sort((a, b) => (a.timestampEpochMs || 0) - (b.timestampEpochMs || 0));
    let bal = activePockets.reduce((s, p) => s + Number(p.initialBalance || 0), 0);
    const daily = {};
    for (const t of sorted) {
      const amt = Number(t.amount || 0);
      if (t.type === "income") bal += amt;
      else if (t.type === "expense") bal -= amt;
      else if (t.type === "adjustment") bal += amt;
      else if (t.type === "investment") bal += (t.invDir === "in" ? amt : -amt);

      if (t.date >= range.startDate && t.date <= range.endDate) {
        if (!daily[t.date]) daily[t.date] = { open: bal, high: bal, low: bal, close: bal };
        daily[t.date].high = Math.max(daily[t.date].high, bal);
        daily[t.date].low = Math.min(daily[t.date].low, bal);
        daily[t.date].close = bal;
      }
    }
    const dates = Object.keys(daily).sort().slice(-12);
    let prev = dates.length ? daily[dates[0]].open : bal;
    return dates.map(d => {
      const o = prev;
      const item = { date: d, open: o, high: Math.max(o, daily[d].high), low: Math.min(o, daily[d].low), close: daily[d].close };
      prev = item.close;
      return item;
    });
  }

  function drawCandle(el, allTxs, activePockets, range, ctx) {
    const pts = buildBalanceOhlc(allTxs, activePockets, range);
    if (!pts.length) {
      return renderEmpty(el, "🕯️", "Belum Ada Pergerakan Saldo", "Grafik candlestick menampilkan rentang naik/turun saldo harian.");
    }
    const W = 340, H = 184, pad = 22;
    const minV = Math.min(...pts.map(p => p.low));
    const maxV = Math.max(...pts.map(p => p.high));
    const span = Math.max(1, maxV - minV);
    const step = (W - pad * 2) / pts.length;
    const yOf = v => (H - pad) - ((v - minV) / span) * (H - pad * 2);

    const candles = pts.map((p, i) => {
      const cx = pad + i * step + step / 2;
      const up = p.close >= p.open;
      const col = up ? "var(--tx-income)" : "var(--tx-expense)";
      const yTop = yOf(Math.max(p.open, p.close));
      const yBot = yOf(Math.min(p.open, p.close));
      const bw = Math.max(5, Math.min(14, step * 0.56));
      const tip = `${p.date}: Tutup ${ctx.formatIdr(p.close)}`;
      return `<g data-tip="${ctx.escapeHtml(tip)}" style="cursor:pointer;">
        <line x1="${cx}" y1="${yOf(p.high)}" x2="${cx}" y2="${yOf(p.low)}" stroke="${col}" stroke-width="2" />
        <rect x="${cx - bw / 2}" y="${yTop}" width="${bw}" height="${Math.max(4, yBot - yTop)}" rx="2" fill="${col}" />
      </g>`;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:200px;">
        ${candles}
        <text x="${pad}" y="13" font-size="9" fill="var(--text-muted)">High: ${ctx.escapeHtml(ctx.formatCompact(maxV))}</text>
        <text x="${W - pad}" y="13" text-anchor="end" font-size="9" fill="var(--text-muted)">Low: ${ctx.escapeHtml(ctx.formatCompact(minV))}</text>
      </svg>
      <div class="chart-legend">
        <span class="legend-chip"><span class="legend-dot" style="background:var(--tx-income)"></span>Saldo Naik</span>
        <span class="legend-chip"><span class="legend-dot" style="background:var(--tx-expense)"></span>Saldo Turun</span>
      </div>`;

    el.querySelectorAll("[data-tip]").forEach(g => g.addEventListener("click", () => ctx.toast(g.getAttribute("data-tip"))));
  }

  function drawHeatmap(el, allTxs, range, ctx) {
    const parts = (range.endDate || "2026-12-01").split("-").map(Number);
    const y = parts[0], m = parts[1] - 1;
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const ymPrefix = `${y}-${String(m + 1).padStart(2, "0")}`;

    const daySpend = {};
    allTxs.filter(t => t.type === "expense" && (t.date || "").startsWith(ymPrefix)).forEach(t => {
      const d = Number(t.date.slice(8, 10));
      daySpend[d] = (daySpend[d] || 0) + Number(t.amount || 0);
    });
    const maxSpend = Math.max(1, ...Object.values(daySpend));
    const heads = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map(d => `<div class="hm-head">${d}</div>`).join("");
    let cells = "";
    for (let i = 0; i < firstDay; i++) cells += `<div></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const val = daySpend[d] || 0;
      const ratio = val / maxSpend;
      let bg = "var(--surface-2)", fg = "var(--text-muted)";
      if (val > 0) {
        if (ratio > 0.75) { bg = "#991B1B"; fg = "#FFFFFF"; }
        else if (ratio > 0.45) { bg = "#DC2626"; fg = "#FFFFFF"; }
        else if (ratio > 0.2) { bg = "#F87171"; fg = "#FFFFFF"; }
        else { bg = "#FECACA"; fg = "#7F1D1D"; }
      }
      const tip = `${String(d).padStart(2, "0")} ${MONTH_SHORT[m]} ${y}: ${ctx.formatIdr(val)}`;
      cells += `<div class="hm-cell" style="background:${bg};color:${fg}" data-tip="${ctx.escapeHtml(tip)}">${d}</div>`;
    }
    el.innerHTML = `<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">Intensitas Pengeluaran — ${MONTH_SHORT[m]} ${y}</div>
      <div class="heatmap-grid">${heads}${cells}</div>`;

    el.querySelectorAll("[data-tip]").forEach(c => c.addEventListener("click", () => ctx.toast(c.getAttribute("data-tip"))));
  }

  window.DompetKuCharts = { CHART_PALETTE, drawDonut, drawBar, drawLine, drawCandle, drawHeatmap };
})();
