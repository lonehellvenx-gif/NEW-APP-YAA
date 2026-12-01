// DompetKu v2.0.0 — Main Application Controller
const STORAGE_KEY = "dompetku_apk_v1";
const PRE_V2_SNAPSHOT_KEY = "dompetku_apk_v1_pre_v2_backup";
const DRAFT_KEY = "dompetku_tx_draft_v2";
const MONTH_SHORT_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTH_FULL_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const TF_LABELS = {
  daily: "Harian", weekly: "Mingguan", monthly: "Bulanan",
  three_months: "3 Bulan", yearly: "Tahunan", custom: "Custom"
};

const DEFAULT_CATEGORIES = [
  { id: "c_food", name: "Makanan", type: "expense", icon: "🍜", color: "#E11D48", sortOrder: 0, archived: false, subcategories: [
    { id: "sub_food_0", name: "Makan Siang", archived: false },
    { id: "sub_food_1", name: "Makan Malam", archived: false },
    { id: "sub_food_2", name: "Sarapan", archived: false },
    { id: "sub_food_3", name: "Minuman", archived: false },
    { id: "sub_food_4", name: "Masak di Rumah", archived: false }
  ]},
  { id: "c_ck_17", name: "Jajan / Cemilan", type: "expense", icon: "🍿", color: "#D97706", sortOrder: 1, archived: false, subcategories: [
    { id: "sub_snack_0", name: "Kopi", archived: false },
    { id: "sub_snack_1", name: "Jajan", archived: false },
    { id: "sub_snack_2", name: "Snack", archived: false }
  ]},
  { id: "c_trans", name: "Transportasi", type: "expense", icon: "🚗", color: "#2563EB", sortOrder: 2, archived: false, subcategories: [
    { id: "sub_trans_0", name: "GoRide", archived: false },
    { id: "sub_trans_1", name: "GoCar", archived: false },
    { id: "sub_trans_2", name: "Bensin", archived: false },
    { id: "sub_trans_3", name: "Tiket KAI", archived: false },
    { id: "sub_trans_4", name: "Cuci Motor", archived: false }
  ]},
  { id: "c_shop", name: "Belanja", type: "expense", icon: "🛍️", color: "#DB2777", sortOrder: 3, archived: false, subcategories: [
    { id: "sub_shop_0", name: "Kebutuhan Harian", archived: false },
    { id: "sub_shop_1", name: "Belanja Bulanan", archived: false },
    { id: "sub_shop_2", name: "Perabot", archived: false }
  ]},
  { id: "c_bill", name: "Tagihan", type: "expense", icon: "⚡", color: "#CA8A04", sortOrder: 4, archived: false, subcategories: [
    { id: "sub_bill_0", name: "Listrik", archived: false },
    { id: "sub_bill_1", name: "Internet / WiFi", archived: false },
    { id: "sub_bill_2", name: "Air", archived: false }
  ]},
  { id: "c_laundry", name: "Laundry", type: "expense", icon: "🧺", color: "#0D9488", sortOrder: 5, archived: false, subcategories: [
    { id: "sub_laundry_0", name: "Cuci Setrika", archived: false },
    { id: "sub_laundry_1", name: "Cuci Kilat", archived: false }
  ]},
  { id: "c_fun", name: "Hiburan", type: "expense", icon: "🎮", color: "#7C3AED", sortOrder: 6, archived: false, subcategories: [
    { id: "sub_fun_0", name: "Top Up Game", archived: false },
    { id: "sub_fun_1", name: "Streaming", archived: false },
    { id: "sub_fun_2", name: "Nonton", archived: false }
  ]},
  { id: "c_health", name: "Kesehatan", type: "expense", icon: "💊", color: "#DC2626", sortOrder: 7, archived: false, subcategories: [
    { id: "sub_health_0", name: "BPJS", archived: false },
    { id: "sub_health_1", name: "Apotek / Obat", archived: false }
  ]},
  { id: "c_ck_33", name: "Rumah / Kos", type: "expense", icon: "🏠", color: "#EA580C", sortOrder: 8, archived: false, subcategories: [
    { id: "sub_home_0", name: "Kos", archived: false },
    { id: "sub_home_1", name: "Perawatan", archived: false }
  ]},
  { id: "c_ck_37", name: "Pulsa & Data", type: "expense", icon: "📶", color: "#0284C7", sortOrder: 9, archived: false, subcategories: [
    { id: "sub_pulsa_0", name: "Pulsa", archived: false },
    { id: "sub_pulsa_1", name: "Paket Data", archived: false }
  ]},
  { id: "c_edu", name: "Pendidikan", type: "expense", icon: "📚", color: "#4F46E5", sortOrder: 10, archived: false, subcategories: [] },
  { id: "c_other_e", name: "Lainnya", type: "expense", icon: "📦", color: "#64748B", sortOrder: 11, archived: false, subcategories: [] },
  { id: "c_salary", name: "Gaji", type: "income", icon: "💼", color: "#157A4B", sortOrder: 12, archived: false, subcategories: [
    { id: "sub_sal_0", name: "Gaji Bulanan", archived: false },
    { id: "sub_sal_1", name: "Tunjangan", archived: false }
  ]},
  { id: "c_bonus", name: "Bonus", type: "income", icon: "🎉", color: "#0D9488", sortOrder: 13, archived: false, subcategories: [
    { id: "sub_bon_0", name: "Konsinyering", archived: false },
    { id: "sub_bon_1", name: "Beras", archived: false },
    { id: "sub_bon_2", name: "Insentif", archived: false }
  ]},
  { id: "c_transfer_in", name: "Transfer Masuk", type: "income", icon: "💸", color: "#059669", sortOrder: 14, archived: false, subcategories: [
    { id: "sub_tin_0", name: "Keluarga", archived: false },
    { id: "sub_tin_1", name: "Reimburse", archived: false }
  ]},
  { id: "c_gift", name: "Hadiah", type: "income", icon: "🎁", color: "#7C3AED", sortOrder: 15, archived: false, subcategories: [] },
  { id: "c_other_i", name: "Lainnya", type: "income", icon: "✨", color: "#64748B", sortOrder: 16, archived: false, subcategories: [] }
];

let state = null;
let bootstrapCfg = null;
let currentTab = "dashboard";
let currentPeriod = "daily";
let periodStepOffset = 0;
let dashChartType = "donut";
let editingTxId = null;
let editingPocketId = null;
let editingCatId = null;
let selectedTxType = "expense";
let catMgmtTab = "expense";
let budgetModalTf = "daily";
let pendingRestoreCandidate = null;
let pinBuffer = "";

function formatNumberId(val) {
  const n = Math.round(Number(val) || 0);
  const sign = n < 0 ? "-" : "";
  return sign + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatIdr(val, showPlus = false) {
  const n = Math.round(Number(val) || 0);
  const absFormatted = formatNumberId(Math.abs(n));
  if (n < 0) return `-Rp ${absFormatted}`;
  if (n > 0 && showPlus) return `+Rp ${absFormatted}`;
  return `Rp ${absFormatted}`;
}

function formatCompactIdr(val) {
  const n = Math.round(Number(val) || 0);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(1).replace(".", ",")}M`;
  if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(1).replace(".", ",")}jt`;
  if (abs >= 1e3) return `${sign}Rp ${Math.round(abs / 1e3)}rb`;
  return formatIdr(n);
}

function parseRawAmount(str, allowNegative = false) {
  if (!str) return 0;
  const trimmed = String(str).trim();
  const isNeg = allowNegative && trimmed.startsWith("-");
  const digits = trimmed.replace(/\D/g, "").replace(/^0+/, "").slice(0, 15);
  if (!digits) return 0;
  const num = Number(digits);
  return isNeg ? -num : num;
}

function formatInputWithCursor(rawText, cursorPos, allowNegative = false) {
  const text = String(rawText || "");
  const safeCursor = Math.max(0, Math.min(cursorPos || 0, text.length));
  const hasMinus = allowNegative && text.trimStart().startsWith("-");

  let digitsBefore = 0;
  let rawDigits = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch >= "0" && ch <= "9") {
      rawDigits += ch;
      if (i < safeCursor) digitsBefore++;
    }
  }
  if (!rawDigits) {
    return hasMinus ? { display: "-", cursor: 1, raw: 0 } : { display: "", cursor: 0, raw: 0 };
  }

  let firstNonZero = -1;
  for (let i = 0; i < rawDigits.length; i++) {
    if (rawDigits[i] !== "0") { firstNonZero = i; break; }
  }
  let cleanDigits, strippedZeros;
  if (firstNonZero === -1) {
    cleanDigits = "0";
    strippedZeros = rawDigits.length - 1;
  } else {
    cleanDigits = rawDigits.slice(firstNonZero);
    strippedZeros = firstNonZero;
  }
  cleanDigits = cleanDigits.slice(0, 15);
  const adjBefore = Math.max(0, Math.min(digitsBefore - strippedZeros, cleanDigits.length));
  const magnitude = Number(cleanDigits) || 0;
  const formattedAbs = formatNumberId(magnitude);
  const display = hasMinus ? `-${formattedAbs}` : formattedAbs;

  let newCursor = hasMinus ? 1 : 0;
  if (adjBefore > 0) {
    let seen = 0;
    for (let i = 0; i < display.length; i++) {
      if (display[i] >= "0" && display[i] <= "9") {
        seen++;
        if (seen === adjBefore) { newCursor = i + 1; break; }
      }
    }
  }
  return { display, cursor: newCursor, raw: hasMinus ? -magnitude : magnitude };
}

function attachLiveIdrInput(inputEl, allowNegativeFn = () => false, onChangeCb = null) {
  inputEl.addEventListener("input", () => {
    const allowNeg = typeof allowNegativeFn === "function" ? allowNegativeFn() : !!allowNegativeFn;
    const pos = inputEl.selectionStart != null ? inputEl.selectionStart : inputEl.value.length;
    const res = formatInputWithCursor(inputEl.value, pos, allowNeg);
    inputEl.value = res.display;
    try { inputEl.setSelectionRange(res.cursor, res.cursor); } catch (_) {}
    if (onChangeCb) onChangeCb(res.raw);
  });
}

function pad2(n) { return String(n).padStart(2, "0"); }
function localDateIso(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function localTimeHm(d = new Date()) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function parseLocalDate(iso) { const [y, m, d] = (iso || localDateIso()).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function toTimestampEpochMs(dateIso, timeHm) {
  const [y, m, d] = (dateIso || localDateIso()).split("-").map(Number);
  const [hh, mm] = (timeHm || "12:00").split(":").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
}
function formatDayMonthYear(iso) { const [y, m, d] = iso.split("-").map(Number); return `${pad2(d)} ${MONTH_SHORT_ID[(m || 1) - 1]} ${y}`; }
function formatEpochReadable(epochMs) {
  if (!epochMs || epochMs <= 0) return "Belum pernah";
  const d = new Date(Number(epochMs));
  return `${pad2(d.getDate())} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function resolveRangePair(timeframe = currentPeriod, offset = periodStepOffset) {
  if (timeframe === "custom") {
    const s = document.getElementById("customStart").value || localDateIso();
    const e = document.getElementById("customEnd").value || localDateIso();
    const startDate = s <= e ? s : e;
    const endDate = s <= e ? e : s;
    const d1 = parseLocalDate(startDate), d2 = parseLocalDate(endDate);
    const spanDays = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
    const pe = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() - 1);
    const ps = new Date(pe.getFullYear(), pe.getMonth(), pe.getDate() - spanDays + 1);
    return {
      current: {
        timeframe: "custom", startDate, endDate,
        startEpochMs: d1.getTime(),
        endEpochMsExclusive: new Date(d2.getFullYear(), d2.getMonth(), d2.getDate() + 1).getTime(),
        label: `${formatDayMonthYear(startDate)} – ${formatDayMonthYear(endDate)}`,
        stepOffset: 0, isCurrentPeriod: true
      },
      previous: {
        timeframe: "custom", startDate: localDateIso(ps), endDate: localDateIso(pe),
        startEpochMs: ps.getTime(),
        endEpochMsExclusive: new Date(pe.getFullYear(), pe.getMonth(), pe.getDate() + 1).getTime(),
        label: "", stepOffset: -1, isCurrentPeriod: false
      }
    };
  }

  if (window.AndroidBridge && window.AndroidBridge.resolveDateRangeJson) {
    try { return JSON.parse(window.AndroidBridge.resolveDateRangeJson(timeframe, offset)); } catch (_) {}
  }

  const now = new Date();
  const resolveOne = (tf, off) => {
    let s, e, label;
    if (tf === "daily") {
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
      s = target; e = target; label = formatDayMonthYear(localDateIso(target));
    } else if (tf === "weekly") {
      const day = now.getDate();
      const bIdx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
      const lin = now.getFullYear() * 48 + now.getMonth() * 4 + bIdx + off;
      const ty = Math.floor(lin / 48);
      const rem = ((lin % 48) + 48) % 48;
      const tm = Math.floor(rem / 4);
      const tb = rem % 4;
      const lastDom = new Date(ty, tm + 1, 0).getDate();
      const sd = tb === 0 ? 1 : tb === 1 ? 8 : tb === 2 ? 15 : 22;
      const ed = tb === 0 ? 7 : tb === 1 ? 14 : tb === 2 ? 21 : lastDom;
      s = new Date(ty, tm, sd); e = new Date(ty, tm, ed);
      label = `${pad2(sd)}–${pad2(ed)} ${MONTH_SHORT_ID[tm]} ${ty}`;
    } else if (tf === "monthly") {
      const mDate = new Date(now.getFullYear(), now.getMonth() + off, 1);
      s = mDate; e = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0);
      label = `${MONTH_FULL_ID[mDate.getMonth()]} ${mDate.getFullYear()}`;
    } else if (tf === "three_months") {
      const anchor = new Date(now.getFullYear(), now.getMonth() + off * 3, 1);
      s = new Date(anchor.getFullYear(), anchor.getMonth() - 2, 1);
      e = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
      label = `${MONTH_SHORT_ID[s.getMonth()]} ${s.getFullYear()} – ${MONTH_SHORT_ID[e.getMonth()]} ${e.getFullYear()}`;
    } else {
      const ty = now.getFullYear() + off;
      s = new Date(ty, 0, 1); e = new Date(ty, 11, 31); label = `Tahun ${ty}`;
    }
    const startDate = localDateIso(s), endDate = localDateIso(e);
    return {
      timeframe: tf, startDate, endDate, startEpochMs: s.getTime(),
      endEpochMsExclusive: new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1).getTime(),
      label, stepOffset: off, isCurrentPeriod: off === 0
    };
  };
  return { current: resolveOne(timeframe, offset), previous: resolveOne(timeframe, offset - 1) };
}

function isTxInRange(tx, range) {
  if (tx.timestampEpochMs && tx.timestampEpochMs > 0 && range.startEpochMs && range.endEpochMsExclusive) {
    return tx.timestampEpochMs >= range.startEpochMs && tx.timestampEpochMs < range.endEpochMsExclusive;
  }
  return tx.date >= range.startDate && tx.date <= range.endDate;
}

function getTransactionsInRange(range) {
  return state.transactions.filter(t => isTxInRange(t, range)).sort((a, b) => (b.timestampEpochMs || 0) - (a.timestampEpochMs || 0));
}

function createEmptyBudgets() {
  return {
    byTimeframe: {
      daily: { overall: 0, byCategory: {} },
      weekly: { overall: 0, byCategory: {} },
      monthly: { overall: 4500000, byCategory: { c_food: 1500000, c_trans: 600000, c_bill: 1000000 } },
      three_months: { overall: 0, byCategory: {} },
      yearly: { overall: 0, byCategory: {} }
    }
  };
}

function createFreshState() {
  return {
    schemaVersion: 2,
    subcategoriesSeeded: true,
    pockets: [
      { id: "p_cash", name: "Tunai", icon: "💵", color: "#0B6E4F", initialBalance: 0, archived: false, shared: false },
      { id: "p_bni", name: "Bank BNI", icon: "🏛️", color: "#EA580C", initialBalance: 0, archived: false, shared: false },
      { id: "p_gopay", name: "GoPay", icon: "📱", color: "#0284C7", initialBalance: 0, archived: false, shared: false },
      { id: "p_jago", name: "Bank Jago", icon: "🦁", color: "#D97706", initialBalance: 0, archived: false, shared: false }
    ],
    categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
    transactions: [],
    budgets: createEmptyBudgets(),
    smartDefaults: { lastSubcategoryByCategory: {} },
    backupMeta: { lastDriveBackupAt: 0, lastLocalBackupAt: 0 },
    recurring: [],
    debts: [],
    settings: { dark: false, currency: "IDR", reminderTime: "20:00", pin: "" }
  };
}

function createDemoState() {
  const s = createFreshState();
  const today = localDateIso();
  const yest = localDateIso(new Date(Date.now() - 86400000));
  s.pockets[0].initialBalance = 500000;
  s.pockets[1].initialBalance = 6500000;
  s.transactions = [
    { id: "demo_1", date: today, time: "08:15", timestampEpochMs: toTimestampEpochMs(today, "08:15"), type: "expense", amount: 28000, pocketId: "p_cash", toPocketId: null, categoryId: "c_food", subcat: "Sarapan", note: "Nasi uduk & kopi", tags: ["#harian"] },
    { id: "demo_2", date: today, time: "12:30", timestampEpochMs: toTimestampEpochMs(today, "12:30"), type: "expense", amount: 45000, pocketId: "p_gopay", toPocketId: null, categoryId: "c_food", subcat: "Makan Siang", note: "Ayam bakar kantor", tags: ["#kantor"] },
    { id: "demo_3", date: yest, time: "09:00", timestampEpochMs: toTimestampEpochMs(yest, "09:00"), type: "income", amount: 6718720, pocketId: "p_bni", toPocketId: null, categoryId: "c_salary", subcat: "Gaji Bulanan", note: "Gaji Bulanan", tags: [] }
  ];
  s.budgets.byTimeframe.daily.overall = 120000;
  s.budgets.byTimeframe.weekly.overall = 900000;
  return s;
}

function migrateStateInJs(rawObj) {
  const s = JSON.parse(JSON.stringify(rawObj));
  s.schemaVersion = 2;
  if (!Array.isArray(s.pockets)) s.pockets = [];
  if (!Array.isArray(s.transactions)) s.transactions = [];
  if (!Array.isArray(s.categories)) s.categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));

  const observedSub = {};
  s.transactions.forEach(t => {
    if (!t.time) t.time = "12:00";
    if (!t.timestampEpochMs || t.timestampEpochMs <= 0) {
      t.timestampEpochMs = toTimestampEpochMs(t.date || localDateIso(), t.time);
    }
    if (!Array.isArray(t.tags)) t.tags = [];
    if (t.categoryId && t.subcat && String(t.subcat).trim()) {
      observedSub[t.categoryId] = observedSub[t.categoryId] || new Set();
      observedSub[t.categoryId].add(String(t.subcat).trim());
    }
  });

  const defById = {};
  DEFAULT_CATEGORIES.forEach(dc => { defById[dc.id] = dc; });
  s.categories.forEach((c, i) => {
    if (typeof c.sortOrder !== "number") c.sortOrder = i;
    if (typeof c.archived !== "boolean") c.archived = false;
    if (!Array.isArray(c.subcategories)) c.subcategories = [];
    const seen = new Set(c.subcategories.map(sc => sc.name.toLowerCase()));
    if (!s.subcategoriesSeeded && c.subcategories.length === 0 && defById[c.id]) {
      defById[c.id].subcategories.forEach((sc, idx) => {
        if (!seen.has(sc.name.toLowerCase())) {
          seen.add(sc.name.toLowerCase());
          c.subcategories.push({ id: `sub_${c.id}_${idx}`, name: sc.name, archived: false });
        }
      });
    }
    if (observedSub[c.id]) {
      let k = 0;
      observedSub[c.id].forEach(name => {
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          c.subcategories.push({ id: `sub_${c.id}_obs_${k++}`, name, archived: false });
        }
      });
    }
  });
  s.subcategoriesSeeded = true;

  if (!s.budgets || !s.budgets.byTimeframe) {
    const oldOverall = Number(s.budgets?.overall || 0);
    const oldByCat = s.budgets?.byCategory || {};
    s.budgets = {
      byTimeframe: {
        daily: { overall: 0, byCategory: {} },
        weekly: { overall: 0, byCategory: {} },
        monthly: { overall: oldOverall, byCategory: { ...oldByCat } },
        three_months: { overall: 0, byCategory: {} },
        yearly: { overall: 0, byCategory: {} }
      }
    };
  }
  ["daily", "weekly", "monthly", "three_months", "yearly"].forEach(tf => {
    if (!s.budgets.byTimeframe[tf]) s.budgets.byTimeframe[tf] = { overall: 0, byCategory: {} };
    if (!s.budgets.byTimeframe[tf].byCategory) s.budgets.byTimeframe[tf].byCategory = {};
  });

  if (!s.smartDefaults) s.smartDefaults = { lastSubcategoryByCategory: {} };
  if (!s.smartDefaults.lastSubcategoryByCategory) s.smartDefaults.lastSubcategoryByCategory = {};
  if (!s.backupMeta) s.backupMeta = { lastDriveBackupAt: 0, lastLocalBackupAt: 0 };
  if (!Array.isArray(s.recurring)) s.recurring = [];
  if (!Array.isArray(s.debts)) s.debts = [];
  if (!s.settings) s.settings = { dark: false, currency: "IDR", reminderTime: "20:00", pin: "" };
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if ((parsed.schemaVersion || 1) < 2) {
        if (!localStorage.getItem(PRE_V2_SNAPSHOT_KEY)) {
          localStorage.setItem(PRE_V2_SNAPSHOT_KEY, raw);
        }
        if (window.AndroidBridge && window.AndroidBridge.migrateStateJson) {
          state = migrateStateInJs(JSON.parse(window.AndroidBridge.migrateStateJson(raw)));
        } else {
          state = migrateStateInJs(parsed);
        }
        saveState();
      } else {
        state = migrateStateInJs(parsed);
      }
      return;
    }
  } catch (e) {
    console.error("Failed loading state:", e);
  }
  state = createFreshState();
  saveState();
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

function toast(msg) {
  if (window.AndroidBridge && window.AndroidBridge.showToast) {
    window.AndroidBridge.showToast(msg);
    return;
  }
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function getCat(id) {
  return state.categories.find(c => c.id === id) || { id: "c_other_e", name: "Lainnya", icon: "📦", color: "#64748B", type: "expense", subcategories: [] };
}

function getPocket(id) {
  return state.pockets.find(p => p.id === id) || { id: "p_cash", name: "Kantong", icon: "👛", color: "#0B6E4F" };
}

function getPocketBalance(pocketId) {
  const p = state.pockets.find(x => x.id === pocketId);
  if (!p) return 0;
  let bal = Number(p.initialBalance) || 0;
  for (const t of state.transactions) {
    const amt = Number(t.amount) || 0;
    if (t.type === "income" && t.pocketId === pocketId) bal += amt;
    else if (t.type === "expense" && t.pocketId === pocketId) bal -= amt;
    else if (t.type === "transfer") {
      if (t.pocketId === pocketId) bal -= amt;
      if (t.toPocketId === pocketId) bal += amt;
    } else if (t.type === "adjustment" && t.pocketId === pocketId) bal += amt;
    else if (t.type === "investment" && t.pocketId === pocketId) bal += (t.invDir === "in" ? amt : -amt);
  }
  return bal;
}

function getTotalBalance() {
  return state.pockets.filter(p => !p.archived).reduce((s, p) => s + getPocketBalance(p.id), 0);
}

function renderAll() {
  const pair = resolveRangePair(currentPeriod, periodStepOffset);
  const range = pair.current, prevRange = pair.previous;
  document.getElementById("headerPeriodLabel").textContent = range.label;
  document.getElementById("periodNavLabel").textContent = range.label;
  document.getElementById("periodNav").style.display = currentPeriod === "custom" ? "none" : "flex";
  document.getElementById("btnResetToday").style.display = (!range.isCurrentPeriod && currentPeriod !== "custom") ? "inline-block" : "none";

  renderDashboard(range, prevRange);
  renderTransactions(range);
  renderFullCharts(range);
  renderPockets();
  renderSettings();
}

function buildChartCtx() {
  return { getCat, formatIdr, formatCompact: formatCompactIdr, escapeHtml, toast };
}

function renderDashboard(range, prevRange) {
  const txs = getTransactionsInRange(range);
  const prevTxs = getTransactionsInRange(prevRange);

  const inc = txs.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount || 0), 0);
  const exp = txs.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevInc = prevTxs.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount || 0), 0);
  const prevExp = prevTxs.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0);
  const diff = inc - exp;

  const expPct = prevExp > 0 ? Math.round(((exp - prevExp) / prevExp) * 100) : 0;
  const incPct = prevInc > 0 ? Math.round(((inc - prevInc) / prevInc) * 100) : 0;

  document.getElementById("heroBalance").textContent = formatIdr(getTotalBalance());
  document.getElementById("heroSurplus").textContent = (diff >= 0 ? "Surplus " : "Defisit ") + formatIdr(Math.abs(diff));
  document.getElementById("heroTrend").textContent = prevExp === 0
    ? (exp === 0 ? "Belum ada pengeluaran" : "Periode aktif")
    : (expPct > 0 ? `▲ Pengeluaran +${expPct}%` : `▼ Hemat ${Math.abs(expPct)}%`);

  document.getElementById("statIncome").textContent = formatIdr(inc);
  document.getElementById("statIncomePrev").textContent = `Lalu: ${formatIdr(prevInc)}`;
  document.getElementById("incTrend").textContent = prevInc > 0 ? `${incPct >= 0 ? "▲" : "▼"} ${Math.abs(incPct)}%` : "Masuk";

  document.getElementById("statExpense").textContent = formatIdr(exp);
  document.getElementById("statExpensePrev").textContent = `Lalu: ${formatIdr(prevExp)}`;
  document.getElementById("expTrend").textContent = prevExp > 0 ? `${expPct >= 0 ? "▲" : "▼"} ${Math.abs(expPct)}%` : "Keluar";

  const activeTfKey = currentPeriod === "custom" ? "monthly" : currentPeriod;
  const tfBudget = state.budgets.byTimeframe[activeTfKey] || { overall: 0, byCategory: {} };
  const tfLabel = TF_LABELS[activeTfKey] || "Bulanan";
  document.getElementById("dashBudgetHeading").textContent = `🎯 Status Anggaran (${tfLabel})`;

  const byCat = {};
  txs.filter(t => t.type === "expense").forEach(t => {
    const cid = t.categoryId || "c_other_e";
    byCat[cid] = (byCat[cid] || 0) + Number(t.amount || 0);
  });

  const alertsEl = document.getElementById("alertsContainer");
  alertsEl.innerHTML = "";
  const overallLimit = Number(tfBudget.overall || 0);
  if (overallLimit > 0) {
    const pct = Math.round((exp / overallLimit) * 100);
    if (exp > overallLimit) {
      alertsEl.innerHTML += `<div class="alert-banner">🚨 Anggaran ${tfLabel} terlampaui (${pct}%)! Melebihi ${formatIdr(exp - overallLimit)}.</div>`;
    } else if (pct >= 80) {
      alertsEl.innerHTML += `<div class="alert-banner warn">⚠️ Pemakaian anggaran ${tfLabel} mencapai ${pct}% (Sisa ${formatIdr(overallLimit - exp)}).</div>`;
    }
  }
  const todayDay = new Date().getDate();
  state.recurring.forEach(r => {
    const dLeft = r.day - todayDay;
    if (dLeft >= 0 && dLeft <= 3) {
      alertsEl.innerHTML += `<div class="alert-banner warn">⏰ Tagihan "${escapeHtml(r.title)}" (${formatIdr(r.amount)}) jatuh tempo ${dLeft === 0 ? "HARI INI" : "H-" + dLeft}.</div>`;
    }
  });

  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const insightEl = document.getElementById("insightContainer");
  if (topCat) {
    const cat = getCat(topCat[0]);
    const share = exp > 0 ? Math.round((topCat[1] / exp) * 100) : 0;
    insightEl.innerHTML = `<div class="insight-banner"><span>💡</span><div>Insight ${tfLabel}: Pengeluaran terbesar di <b>${cat.icon} ${escapeHtml(cat.name)}</b> sebesar <b>${formatIdr(topCat[1])}</b> (${share}%).</div></div>`;
  } else {
    insightEl.innerHTML = `<div class="insight-banner"><span>✨</span><div>Belum ada pengeluaran tercatat pada periode <b>${escapeHtml(range.label)}</b>. Ketuk <b>+ Catat</b> untuk mulai mencatat.</div></div>`;
  }

  renderChartInto(document.getElementById("dashChartBox"), dashChartType, txs, range);

  const ringEl = document.getElementById("dashBudgetRing");
  if (overallLimit > 0) {
    const pctRaw = Math.round((exp / overallLimit) * 100);
    const pctClip = Math.min(100, pctRaw);
    const col = exp > overallLimit ? "var(--tx-expense)" : pctRaw >= 80 ? "var(--warn)" : "var(--tx-income)";
    const r = 30, C = 2 * Math.PI * r;
    const dashLen = (pctClip / 100) * C;
    const remText = exp > overallLimit ? `Melebihi ${formatIdr(exp - overallLimit)}` : `Sisa ${formatIdr(overallLimit - exp)}`;
    ringEl.innerHTML = `
      <div class="budget-hero-row">
        <div class="budget-ring-wrap">
          <svg viewBox="0 0 74 74" width="74" height="74">
            <circle cx="37" cy="37" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="8" />
            <circle cx="37" cy="37" r="${r}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round"
              stroke-dasharray="${dashLen} ${C}" transform="rotate(-90 37 37)" />
          </svg>
          <div class="budget-ring-label" style="color:${col}">${pctRaw}%</div>
        </div>
        <div class="budget-hero-info">
          <div class="budget-hero-title">Total Anggaran ${tfLabel}</div>
          <div class="budget-hero-amt">${formatIdr(exp)} / ${formatIdr(overallLimit)}</div>
          <div class="budget-hero-rem" style="color:${col}">${remText}</div>
        </div>
      </div>`;
  } else {
    ringEl.innerHTML = "";
  }

  const catLimits = Object.entries(tfBudget.byCategory || {}).filter(([, lim]) => Number(lim) > 0);
  const bList = document.getElementById("dashBudgetList");
  if (catLimits.length) {
    bList.innerHTML = catLimits.map(([cid, lim]) => {
      const c = getCat(cid), used = byCat[cid] || 0, limit = Number(lim);
      const rawPct = Math.round((used / limit) * 100);
      const clipPct = Math.min(100, rawPct);
      const col = used > limit ? "var(--tx-expense)" : rawPct >= 80 ? "var(--warn)" : "var(--tx-income)";
      const remLabel = used > limit ? `Lebih ${formatIdr(used - limit)}` : `Sisa ${formatIdr(limit - used)}`;
      return `<div class="budget-item">
        <div class="budget-row"><span>${c.icon} ${escapeHtml(c.name)}</span><span style="color:${col}">${rawPct}%</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${clipPct}%;background:${col}"></div></div>
        <div class="budget-row-sub"><span>${formatIdr(used)} / ${formatIdr(limit)}</span><span style="color:${col}">${remLabel}</span></div>
      </div>`;
    }).join("");
  } else if (overallLimit <= 0) {
    bList.innerHTML = `<div class="empty-state" style="padding:14px 8px;">Anggaran <b>${tfLabel}</b> belum diatur. Ketuk <b>Atur Budget</b> untuk menetapkan batas.</div>`;
  } else {
    bList.innerHTML = "";
  }

  const top5 = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 5);
  document.getElementById("top5List").innerHTML = top5.length
    ? top5.map(([cid, amt], idx) => {
        const c = getCat(cid);
        const pct = exp > 0 ? Math.round((amt / exp) * 100) : 0;
        const barCol = window.DompetKuCharts.CHART_PALETTE[idx % window.DompetKuCharts.CHART_PALETTE.length];
        return `<div class="top-cat-row">
          <div class="top-cat-head">
            <span>${c.icon} ${escapeHtml(c.name)} <small style="color:var(--text-muted);font-weight:600;">(${pct}%)</small></span>
            <span style="color:var(--tx-expense);">${formatIdr(amt)}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${barCol}"></div></div>
        </div>`;
      }).join("")
    : `<div class="empty-state" style="padding:16px 8px;">Belum ada pengeluaran pada periode ini.</div>`;

  document.getElementById("recentTxList").innerHTML = txs.slice(0, 6).map(renderTxRow).join("")
    || `<div class="empty-state" style="padding:16px 8px;">Belum ada transaksi pada periode <b>${escapeHtml(range.label)}</b>.</div>`;
}

function renderTxRow(t) {
  const p = getPocket(t.pocketId);
  let ico = "💸", bg = "var(--surface-2)", title = t.note || "Transaksi", sign = "", amtColor = "var(--text)";
  if (t.type === "expense") {
    const c = getCat(t.categoryId); ico = c.icon; bg = "var(--tx-expense-bg)"; title = t.note || c.name; sign = "-"; amtColor = "var(--tx-expense)";
  } else if (t.type === "income") {
    const c = getCat(t.categoryId); ico = c.icon; bg = "var(--tx-income-bg)"; title = t.note || c.name; sign = "+"; amtColor = "var(--tx-income)";
  } else if (t.type === "transfer") {
    const p2 = getPocket(t.toPocketId); ico = "🔄"; bg = "var(--tx-transfer-bg)"; title = t.note || `Transfer: ${p.name} → ${p2.name}`; amtColor = "var(--tx-transfer)";
  } else if (t.type === "investment") {
    ico = "📈"; bg = "var(--tx-investment-bg)"; title = t.note || "Investasi"; sign = t.invDir === "in" ? "+" : "-"; amtColor = "var(--tx-investment)";
  } else {
    ico = "⚖️"; bg = "var(--tx-adjustment-bg)"; title = t.note || "Koreksi Saldo"; sign = Number(t.amount) >= 0 ? "+" : "-"; amtColor = "var(--tx-adjustment)";
  }
  const tagsHtml = (t.tags || []).map(tag => `<span class="tag-chip">${escapeHtml(tag)}</span>`).join("");
  const subParts = [`${formatDayMonthYear(t.date)} ${t.time || ""}`.trim(), p.name, t.subcat].filter(Boolean);
  return `<div class="tx-item" onclick="openTxModal('${t.id}')">
    <div class="tx-ico" style="background:${bg};">${ico}</div>
    <div class="tx-info">
      <div class="tx-title">${escapeHtml(title)}${tagsHtml}</div>
      <div class="tx-sub">${escapeHtml(subParts.join(" • "))}</div>
    </div>
    <div class="tx-amt" style="color:${amtColor};">${sign}${formatIdr(Math.abs(t.amount))}</div>
  </div>`;
}

function renderTransactions(range) {
  const q = (document.getElementById("txSearch").value || "").toLowerCase();
  const tf = document.getElementById("txTypeFilter").value;
  const list = getTransactionsInRange(range).filter(t => {
    if (tf !== "all" && t.type !== tf) return false;
    if (!q) return true;
    const cat = getCat(t.categoryId).name.toLowerCase();
    return `${t.note || ""} ${cat} ${t.subcat || ""} ${(t.tags || []).join(" ")}`.toLowerCase().includes(q);
  });
  document.getElementById("txCountLabel").textContent = `${list.length} item`;
  document.getElementById("allTxList").innerHTML = list.map(renderTxRow).join("")
    || `<div class="empty-state"><span class="empty-ico">🧾</span>Tidak ada transaksi pada periode <b>${escapeHtml(range.label)}</b>.</div>`;

  document.getElementById("recurringList").innerHTML = state.recurring.length
    ? state.recurring.map(r => {
        const p = getPocket(r.pocketId);
        return `<div class="tx-item" style="cursor:default;">
          <div class="tx-ico" style="background:var(--warn-bg);">🔁</div>
          <div class="tx-info">
            <div class="tx-title">${escapeHtml(r.title)}</div>
            <div class="tx-sub">Tiap tanggal ${r.day} • ${escapeHtml(p.name)}</div>
          </div>
          <div style="text-align:right;">
            <div class="tx-amt">${formatIdr(r.amount)}</div>
            <button type="button" class="chip" style="padding:3px 9px;font-size:10px;margin-top:4px;" onclick="payRecurring('${r.id}')">Catat</button>
          </div>
        </div>`;
      }).join("")
    : `<div class="empty-state" style="padding:14px;">Belum ada tagihan berulang.</div>`;

  document.getElementById("debtList").innerHTML = state.debts.length
    ? state.debts.map(d => `<div class="tx-item" style="cursor:default;">
        <div class="tx-ico" style="background:${d.type === "receivable" ? "var(--tx-income-bg)" : "var(--tx-expense-bg)"};">${d.type === "receivable" ? "🤝" : "📌"}</div>
        <div class="tx-info">
          <div class="tx-title">${d.type === "receivable" ? "Piutang" : "Utang"}: ${escapeHtml(d.person)} ${d.paid ? '<span class="tag-chip">LUNAS</span>' : ""}</div>
          <div class="tx-sub">${escapeHtml(d.note || "-")}</div>
        </div>
        <div style="text-align:right;">
          <div class="tx-amt" style="color:${d.type === "receivable" ? "var(--tx-income)" : "var(--tx-expense)"};">${formatIdr(d.amount)}</div>
          ${!d.paid ? `<button type="button" class="chip" style="padding:3px 9px;font-size:10px;margin-top:4px;" onclick="settleDebt('${d.id}')">Lunasi</button>` : ""}
        </div>
      </div>`).join("")
    : `<div class="empty-state" style="padding:14px;">Tidak ada catatan utang/piutang.</div>`;
}

function renderChartInto(el, type, txs, range) {
  const ctx = buildChartCtx();
  const activePockets = state.pockets.filter(p => !p.archived);
  if (type === "donut") window.DompetKuCharts.drawDonut(el, txs, ctx);
  else if (type === "bar") window.DompetKuCharts.drawBar(el, txs, range, ctx);
  else if (type === "line") window.DompetKuCharts.drawLine(el, txs, range, ctx);
  else if (type === "candle") window.DompetKuCharts.drawCandle(el, state.transactions, activePockets, range, ctx);
  else if (type === "heatmap") window.DompetKuCharts.drawHeatmap(el, state.transactions, range, ctx);
}

function renderFullCharts(range) {
  const txs = getTransactionsInRange(range);
  renderChartInto(document.getElementById("chartDonutFull"), "donut", txs, range);
  renderChartInto(document.getElementById("chartBarFull"), "bar", txs, range);
  renderChartInto(document.getElementById("chartLineFull"), "line", txs, range);
  renderChartInto(document.getElementById("chartCandleFull"), "candle", txs, range);
  renderChartInto(document.getElementById("chartHeatmapFull"), "heatmap", txs, range);
}

function renderPockets() {
  const active = state.pockets.filter(p => !p.archived);
  const archived = state.pockets.filter(p => p.archived);
  document.getElementById("pocketGrid").innerHTML = active.map(p => `
    <div class="pocket-card" style="background:linear-gradient(135deg,${p.color},${p.color}cc)" onclick="openPocketModal('${p.id}')">
      ${p.shared ? '<span class="p-badge">👨‍👩‍👧 Shared</span>' : ""}
      <div class="p-ico">${p.icon}</div>
      <div class="p-name">${escapeHtml(p.name)}</div>
      <div class="p-bal">${formatIdr(getPocketBalance(p.id))}</div>
    </div>`).join("");

  document.getElementById("archivedPocketsCard").style.display = archived.length ? "block" : "none";
  document.getElementById("archivedPocketList").innerHTML = archived.map(p => `
    <div class="tx-item" onclick="openPocketModal('${p.id}')">
      <div class="tx-ico" style="background:var(--surface-2);">${p.icon}</div>
      <div class="tx-info"><div class="tx-title">${escapeHtml(p.name)}</div><div class="tx-sub">Diarsipkan</div></div>
      <div class="tx-amt">${formatIdr(getPocketBalance(p.id))}</div>
    </div>`).join("");
}

function renderSettings() {
  document.getElementById("setReminderTime").value = state.settings.reminderTime || "20:00";
  document.getElementById("pinStatusText").textContent = state.settings.pin ? "Aktif (4 Digit PIN)" : "Tidak aktif";

  const exCat = document.getElementById("exportCatFilter");
  const prevVal = exCat.value || "all";
  const sortedCats = [...state.categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  exCat.innerHTML = `<option value="all">Semua Kategori</option>` +
    sortedCats.map(c => `<option value="${c.id}">${c.icon} ${escapeHtml(c.name)}${c.archived ? " (Arsip)" : ""}</option>`).join("");
  exCat.value = prevVal;

  const meta = state.backupMeta || {};
  document.getElementById("backupMetaBox").innerHTML =
    `☁️ Terakhir backup Google Drive: <b>${formatEpochReadable(meta.lastDriveBackupAt)}</b><br/>` +
    `💾 Terakhir backup Lokal: <b>${formatEpochReadable(meta.lastLocalBackupAt)}</b>`;
}

function clearTxErrors() {
  ["errTxAmount", "errTxCategory", "errTxPocket"].forEach(id => {
    const el = document.getElementById(id); el.textContent = ""; el.classList.remove("show");
  });
}

function showTxError(id, msg) {
  const el = document.getElementById(id); el.textContent = msg; el.classList.add("show");
}

function saveFormDraft() {
  if (editingTxId) return;
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
      type: selectedTxType,
      date: document.getElementById("txDate").value,
      time: document.getElementById("txTime").value,
      amountDisplay: document.getElementById("txAmount").value,
      categoryId: document.getElementById("txCategory").value,
      subcat: document.getElementById("txSubcategory").value,
      pocketId: document.getElementById("txPocket").value,
      toPocketId: document.getElementById("txToPocket").value,
      invDir: document.getElementById("txInvDir").value,
      note: document.getElementById("txNote").value,
      tags: document.getElementById("txTags").value
    }));
  } catch (_) {}
}

function clearFormDraft() { try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {} }

function openTxModal(txId = null, restoreDraft = false) {
  editingTxId = txId;
  clearTxErrors();

  const activePockets = state.pockets.filter(p => !p.archived);
  const pOpts = activePockets.map(p => `<option value="${p.id}">${p.icon} ${escapeHtml(p.name)}</option>`).join("");
  document.getElementById("txPocket").innerHTML = pOpts;
  document.getElementById("txToPocket").innerHTML = pOpts;

  if (txId) {
    const t = state.transactions.find(x => x.id === txId);
    if (!t) return;
    selectedTxType = t.type;
    document.getElementById("txModalHeading").textContent = "Edit Transaksi";
    document.getElementById("txDate").value = t.date || localDateIso();
    document.getElementById("txTime").value = t.time || "12:00";
    document.getElementById("txAmount").value = formatNumberId(t.amount);
    document.getElementById("txPocket").value = t.pocketId;
    if (t.toPocketId) document.getElementById("txToPocket").value = t.toPocketId;
    if (t.invDir) document.getElementById("txInvDir").value = t.invDir;
    document.getElementById("txNote").value = t.note || "";
    document.getElementById("txTags").value = (t.tags || []).join(" ");
    document.getElementById("btnDeleteTx").style.display = "block";
    applyTxTypeThemeAndFields(t.categoryId, t.subcat || "");
  } else {
    const now = new Date();
    selectedTxType = "expense";
    document.getElementById("txModalHeading").textContent = "Catat Transaksi";
    document.getElementById("txDate").value = localDateIso(now);
    document.getElementById("txTime").value = localTimeHm(now);
    document.getElementById("txAmount").value = "";
    document.getElementById("txNote").value = "";
    document.getElementById("txTags").value = "";
    document.getElementById("txInvDir").value = "out";
    document.getElementById("btnDeleteTx").style.display = "none";
    if (activePockets.length > 1) document.getElementById("txToPocket").selectedIndex = 1;

    let draft = null;
    if (restoreDraft) { try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null"); } catch (_) {} }
    if (draft) {
      selectedTxType = draft.type || "expense";
      document.getElementById("txDate").value = draft.date || localDateIso(now);
      document.getElementById("txTime").value = draft.time || localTimeHm(now);
      document.getElementById("txAmount").value = draft.amountDisplay || "";
      if (draft.pocketId) document.getElementById("txPocket").value = draft.pocketId;
      if (draft.toPocketId) document.getElementById("txToPocket").value = draft.toPocketId;
      if (draft.invDir) document.getElementById("txInvDir").value = draft.invDir;
      document.getElementById("txNote").value = draft.note || "";
      document.getElementById("txTags").value = draft.tags || "";
      applyTxTypeThemeAndFields(draft.categoryId || null, draft.subcat || null);
    } else {
      applyTxTypeThemeAndFields(null, null);
    }
  }

  document.getElementById("txModal").classList.add("open");
  if (!txId && !document.getElementById("txAmount").value) {
    setTimeout(() => document.getElementById("txAmount").focus(), 180);
  }
}

function closeTxModal(clearDraft = false) {
  if (clearDraft) clearFormDraft();
  document.getElementById("txModal").classList.remove("open");
}

function applyTxTypeThemeAndFields(preferredCatId = null, preferredSubcat = null) {
  document.getElementById("txSheet").setAttribute("data-tx-theme", selectedTxType);
  document.querySelectorAll("#txTypeTabs .type-tab").forEach(b => b.classList.toggle("active", b.dataset.type === selectedTxType));
  document.getElementById("btnTypeInvest").classList.toggle("active", selectedTxType === "investment");

  const showCats = selectedTxType === "expense" || selectedTxType === "income";
  document.getElementById("txCategoryGroup").style.display = showCats ? "block" : "none";
  document.getElementById("txSubcategoryGroup").style.display = showCats ? "block" : "none";
  document.getElementById("txToPocketGroup").style.display = selectedTxType === "transfer" ? "block" : "none";
  document.getElementById("txInvDirGroup").style.display = selectedTxType === "investment" ? "block" : "none";
  document.getElementById("txPocketLabel").textContent = selectedTxType === "transfer" ? "Dari Kantong" : "Kantong / Rekening";
  document.getElementById("txAmountLabel").textContent = selectedTxType === "adjustment"
    ? "Selisih Koreksi Saldo (boleh minus, mis. -5.000)"
    : "Nominal (Rp)";

  if (selectedTxType !== "adjustment") {
    const amtEl = document.getElementById("txAmount");
    const raw = parseRawAmount(amtEl.value, false);
    amtEl.value = raw > 0 ? formatNumberId(raw) : "";
  }
  if (showCats) populateCategoryDropdown(preferredCatId, preferredSubcat);
}

function populateCategoryDropdown(preferredCatId = null, preferredSubcat = null) {
  const catSel = document.getElementById("txCategory");
  const list = state.categories
    .filter(c => c.type === selectedTxType && (!c.archived || c.id === preferredCatId))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  catSel.innerHTML = list.map(c =>
    `<option value="${c.id}">${c.icon} ${escapeHtml(c.name)}${c.archived ? " (Arsip)" : ""}</option>`
  ).join("");

  if (preferredCatId && list.some(c => c.id === preferredCatId)) catSel.value = preferredCatId;
  else if (list.length) catSel.value = list[0].id;
  populateSubcategoryDropdown(catSel.value, preferredSubcat);
}

function populateSubcategoryDropdown(categoryId, explicitSubcat = null) {
  const subSel = document.getElementById("txSubcategory");
  const hintEl = document.getElementById("smartDefaultHint");
  const cat = getCat(categoryId);
  const subs = (cat.subcategories || []).filter(sc => !sc.archived || sc.name === explicitSubcat);

  let html = `<option value="">Tanpa Sub-kategori</option>`;
  html += subs.map(sc => `<option value="${escapeHtml(sc.name)}">${escapeHtml(sc.name)}</option>`).join("");
  if (explicitSubcat && !subs.some(sc => sc.name === explicitSubcat)) {
    html += `<option value="${escapeHtml(explicitSubcat)}">${escapeHtml(explicitSubcat)}</option>`;
  }
  subSel.innerHTML = html;
  hintEl.textContent = "";

  if (explicitSubcat !== null) { subSel.value = explicitSubcat; return; }
  const remembered = state.smartDefaults?.lastSubcategoryByCategory?.[categoryId];
  if (remembered && subs.some(sc => !sc.archived && sc.name === remembered)) {
    subSel.value = remembered;
    hintEl.textContent = "(otomatis)";
  } else {
    subSel.value = "";
  }
}

function saveTx() {
  clearTxErrors();
  const allowNeg = selectedTxType === "adjustment";
  const amount = parseRawAmount(document.getElementById("txAmount").value, allowNeg);

  let hasErr = false;
  if (selectedTxType === "adjustment") {
    if (amount === 0) { showTxError("errTxAmount", "Nominal koreksi saldo tidak boleh Rp 0"); hasErr = true; }
  } else {
    if (amount <= 0) { showTxError("errTxAmount", "Masukkan nominal lebih dari Rp 0"); hasErr = true; }
  }

  const showCats = selectedTxType === "expense" || selectedTxType === "income";
  const categoryId = showCats ? document.getElementById("txCategory").value : (selectedTxType === "investment" ? "c_inv_tx" : null);
  if (showCats && !categoryId) { showTxError("errTxCategory", "Pilih kategori terlebih dahulu"); hasErr = true; }

  const pocketId = document.getElementById("txPocket").value;
  const toPocketId = selectedTxType === "transfer" ? document.getElementById("txToPocket").value : null;
  if (selectedTxType === "transfer" && pocketId === toPocketId) {
    showTxError("errTxPocket", "Kantong asal dan tujuan harus berbeda"); hasErr = true;
  }
  if (hasErr) return;

  const dateIso = document.getElementById("txDate").value || localDateIso();
  const timeHm = document.getElementById("txTime").value || localTimeHm();
  const subcat = showCats ? document.getElementById("txSubcategory").value : "";
  const tagsRaw = document.getElementById("txTags").value.trim();
  const tags = tagsRaw ? tagsRaw.split(/\s+/).map(t => t.startsWith("#") ? t : "#" + t) : [];

  const txObj = {
    id: editingTxId || `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: selectedTxType, amount,
    invDir: selectedTxType === "investment" ? document.getElementById("txInvDir").value : null,
    pocketId, toPocketId, categoryId, date: dateIso, time: timeHm,
    timestampEpochMs: toTimestampEpochMs(dateIso, timeHm),
    subcat, note: document.getElementById("txNote").value.trim(), tags
  };

  if (editingTxId) {
    const idx = state.transactions.findIndex(x => x.id === editingTxId);
    if (idx >= 0) state.transactions[idx] = txObj;
  } else {
    state.transactions.unshift(txObj);
  }

  if (showCats && categoryId) {
    state.smartDefaults = state.smartDefaults || { lastSubcategoryByCategory: {} };
    if (subcat) state.smartDefaults.lastSubcategoryByCategory[categoryId] = subcat;
    else delete state.smartDefaults.lastSubcategoryByCategory[categoryId];
  }

  saveState(); clearFormDraft(); closeTxModal(true); renderAll();
  toast("Transaksi berhasil disimpan ✓");
}

function deleteCurrentTx() {
  if (!editingTxId || !confirm("Hapus transaksi ini?")) return;
  state.transactions = state.transactions.filter(x => x.id !== editingTxId);
  saveState(); closeTxModal(true); renderAll(); toast("Transaksi dihapus");
}

function openCategoryManager() { renderCategoryManager(); document.getElementById("catManageModal").classList.add("open"); }
function setCatMgmtTab(type) {
  catMgmtTab = type;
  document.getElementById("cmTabExp").classList.toggle("active", type === "expense");
  document.getElementById("cmTabInc").classList.toggle("active", type === "income");
  renderCategoryManager();
}

function renderCategoryManager() {
  const showArch = document.getElementById("cmShowArchived").checked;
  const list = state.categories
    .filter(c => c.type === catMgmtTab && (showArch || !c.archived))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const el = document.getElementById("catManagerList");
  if (!list.length) { el.innerHTML = `<div class="empty-state">Belum ada kategori pada tipe ini.</div>`; return; }

  el.innerHTML = list.map((c, idx) => {
    const refCount = state.transactions.filter(t => t.categoryId === c.id).length;
    const subs = (c.subcategories || []).filter(sc => showArch || !sc.archived);
    const subChips = subs.map(sc => `
      <span class="subcat-chip" style="${sc.archived ? "opacity:0.55;" : ""}">
        ${escapeHtml(sc.name)}${sc.archived ? " (Arsip)" : ""}
        <button type="button" title="Ubah" onclick="renameSubcategory('${c.id}','${sc.id}')">✎</button>
        <button type="button" title="Hapus/Arsip" onclick="deleteOrArchiveSubcategory('${c.id}','${sc.id}')">✕</button>
      </span>`).join("");

    return `<div class="cat-mgmt-card" style="${c.archived ? "opacity:0.65;" : ""}">
      <div class="cat-mgmt-top">
        <div class="tx-ico" style="background:${c.color}22;width:38px;height:38px;">${c.icon}</div>
        <div class="tx-info">
          <div class="tx-title">${escapeHtml(c.name)} ${c.archived ? '<span class="tag-chip">Arsip</span>' : ""}</div>
          <div class="tx-sub">${refCount} transaksi • ${subs.length} sub-kategori</div>
        </div>
        <div style="display:flex;gap:4px;">
          ${idx > 0 ? `<button type="button" class="btn btn-soft btn-sm" onclick="moveCategory('${c.id}', -1)">↑</button>` : ""}
          ${idx < list.length - 1 ? `<button type="button" class="btn btn-soft btn-sm" onclick="moveCategory('${c.id}', 1)">↓</button>` : ""}
          <button type="button" class="btn btn-soft btn-sm" onclick="openCategoryFormModal('${c.id}')">Edit</button>
          ${c.archived
            ? `<button type="button" class="btn btn-primary btn-sm" onclick="restoreCategory('${c.id}')">Aktifkan</button>`
            : `<button type="button" class="btn btn-danger btn-sm" onclick="deleteOrArchiveCategory('${c.id}')">Hapus</button>`}
        </div>
      </div>
      <div class="subcat-chips">
        ${subChips}
        ${!c.archived ? `<button type="button" class="subcat-chip" style="color:var(--primary);border-style:dashed;cursor:pointer;" onclick="addSubcategory('${c.id}')">+ Sub-kategori</button>` : ""}
      </div>
    </div>`;
  }).join("");
}

function openCategoryFormModal(catId = null) {
  editingCatId = catId;
  if (catId) {
    const c = getCat(catId);
    document.getElementById("catFormTitle").textContent = "Edit Kategori";
    document.getElementById("cType").value = c.type;
    document.getElementById("cName").value = c.name;
    document.getElementById("cIcon").value = c.icon;
    document.getElementById("cColor").value = c.color || "#2563EB";
  } else {
    document.getElementById("catFormTitle").textContent = "Tambah Kategori";
    document.getElementById("cType").value = catMgmtTab;
    document.getElementById("cName").value = "";
    document.getElementById("cIcon").value = "🏷️";
    document.getElementById("cColor").value = "#2563EB";
  }
  document.getElementById("catFormModal").classList.add("open");
}

function saveCategoryForm() {
  const name = document.getElementById("cName").value.trim();
  if (!name) return toast("Nama kategori wajib diisi");
  const type = document.getElementById("cType").value;
  const icon = document.getElementById("cIcon").value.trim() || "🏷️";
  const color = document.getElementById("cColor").value || "#2563EB";

  if (editingCatId) {
    const c = state.categories.find(x => x.id === editingCatId);
    if (c) { c.name = name; c.type = type; c.icon = icon; c.color = color; }
  } else {
    const maxOrder = state.categories.reduce((m, c) => Math.max(m, c.sortOrder || 0), 0);
    state.categories.push({ id: `c_${Date.now()}`, name, type, icon, color, sortOrder: maxOrder + 1, archived: false, subcategories: [] });
  }
  saveState(); closeSingleModal("catFormModal"); renderCategoryManager(); renderAll(); toast("Kategori disimpan ✓");
}

function moveCategory(catId, dir) {
  const list = state.categories.filter(c => c.type === catMgmtTab).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const i = list.findIndex(c => c.id === catId), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const tmp = list[i].sortOrder; list[i].sortOrder = list[j].sortOrder; list[j].sortOrder = tmp;
  saveState(); renderCategoryManager();
}

function deleteOrArchiveCategory(catId) {
  const c = state.categories.find(x => x.id === catId);
  if (!c) return;
  if (state.categories.filter(x => x.type === c.type && !x.archived).length <= 1) return toast("Minimal harus tersisa 1 kategori aktif");
  const refCount = state.transactions.filter(t => t.categoryId === catId).length;
  if (refCount > 0) {
    if (!confirm(`Kategori "${c.name}" dipakai oleh ${refCount} transaksi. Arsipkan agar riwayat lama tetap aman?`)) return;
    c.archived = true; toast(`Kategori "${c.name}" diarsipkan`);
  } else {
    if (!confirm(`Hapus kategori "${c.name}" secara permanen?`)) return;
    state.categories = state.categories.filter(x => x.id !== catId); toast(`Kategori "${c.name}" dihapus`);
  }
  saveState(); renderCategoryManager(); renderAll();
}

function restoreCategory(catId) {
  const c = state.categories.find(x => x.id === catId);
  if (!c) return;
  c.archived = false; saveState(); renderCategoryManager(); renderAll(); toast(`Kategori "${c.name}" diaktifkan kembali`);
}

function addSubcategory(catId) {
  const c = state.categories.find(x => x.id === catId);
  if (!c) return;
  const name = prompt(`Nama sub-kategori baru untuk ${c.name}:`);
  if (!name || !name.trim()) return;
  c.subcategories = c.subcategories || [];
  if (c.subcategories.some(sc => sc.name.toLowerCase() === name.trim().toLowerCase() && !sc.archived)) return toast("Sub-kategori tersebut sudah ada");
  c.subcategories.push({ id: `sub_${Date.now()}`, name: name.trim(), archived: false });
  saveState(); renderCategoryManager(); toast("Sub-kategori ditambahkan ✓");
}

function renameSubcategory(catId, subId) {
  const c = state.categories.find(x => x.id === catId);
  const sc = c?.subcategories?.find(x => x.id === subId);
  if (!sc) return;
  const nextName = prompt("Ubah nama sub-kategori:", sc.name);
  if (!nextName || !nextName.trim()) return;
  const oldName = sc.name; sc.name = nextName.trim();
  state.transactions.forEach(t => { if (t.categoryId === catId && t.subcat === oldName) t.subcat = sc.name; });
  if (state.smartDefaults?.lastSubcategoryByCategory?.[catId] === oldName) state.smartDefaults.lastSubcategoryByCategory[catId] = sc.name;
  saveState(); renderCategoryManager(); renderAll();
}

function deleteOrArchiveSubcategory(catId, subId) {
  const c = state.categories.find(x => x.id === catId);
  const sc = c?.subcategories?.find(x => x.id === subId);
  if (!sc) return;
  const refCount = state.transactions.filter(t => t.categoryId === catId && t.subcat === sc.name).length;
  if (refCount > 0) {
    if (!confirm(`Sub-kategori "${sc.name}" dipakai oleh ${refCount} transaksi. Arsipkan agar riwayat tetap utuh?`)) return;
    sc.archived = true; toast(`Sub-kategori "${sc.name}" diarsipkan`);
  } else {
    if (!confirm(`Hapus sub-kategori "${sc.name}" secara permanen?`)) return;
    c.subcategories = c.subcategories.filter(x => x.id !== subId); toast(`Sub-kategori "${sc.name}" dihapus`);
  }
  if (state.smartDefaults?.lastSubcategoryByCategory?.[catId] === sc.name) delete state.smartDefaults.lastSubcategoryByCategory[catId];
  saveState(); renderCategoryManager();
}

function openBudgetModal() {
  budgetModalTf = currentPeriod === "custom" ? "monthly" : currentPeriod;
  renderBudgetModalFields();
  document.getElementById("budgetModal").classList.add("open");
}

function renderBudgetModalFields() {
  document.querySelectorAll("#budgetTfTabs .chip").forEach(b => b.classList.toggle("active", b.dataset.btf === budgetModalTf));
  const cfg = state.budgets.byTimeframe[budgetModalTf] || { overall: 0, byCategory: {} };
  const overallEl = document.getElementById("budgetOverallInput");
  overallEl.value = cfg.overall > 0 ? formatNumberId(cfg.overall) : "";

  const expCats = state.categories.filter(c => c.type === "expense" && !c.archived).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const container = document.getElementById("budgetCatInputs");
  container.innerHTML = expCats.map(c => {
    const val = Number(cfg.byCategory?.[c.id] || 0);
    return `<div class="form-group">
      <label>${c.icon} ${escapeHtml(c.name)} (Rp)</label>
      <input type="text" inputmode="numeric" class="input budget-cat-in" data-cid="${c.id}" value="${val > 0 ? formatNumberId(val) : ""}" placeholder="0" />
    </div>`;
  }).join("");
  container.querySelectorAll(".budget-cat-in").forEach(inp => attachLiveIdrInput(inp, false));
}

function saveBudgets() {
  const overall = parseRawAmount(document.getElementById("budgetOverallInput").value, false);
  const byCat = {};
  document.querySelectorAll(".budget-cat-in").forEach(inp => {
    const v = parseRawAmount(inp.value, false);
    if (v > 0) byCat[inp.dataset.cid] = v;
  });
  state.budgets.byTimeframe[budgetModalTf] = { overall, byCategory: byCat };
  saveState(); closeModals(); renderAll(); toast(`Anggaran ${TF_LABELS[budgetModalTf]} disimpan ✓`);
}

function buildExportReportPayload() {
  const range = resolveRangePair(currentPeriod, periodStepOffset).current;
  const catFilter = document.getElementById("exportCatFilter").value;
  const txs = getTransactionsInRange(range).filter(t => catFilter === "all" || t.categoryId === catFilter);
  const typeLabelMap = { expense: "Pengeluaran", income: "Pemasukan", transfer: "Transfer", adjustment: "Koreksi Saldo", investment: "Investasi" };

  let totalIncome = 0, totalExpense = 0, totalTransfers = 0, totalInvIn = 0, totalInvOut = 0;
  const byPeriod = {};

  const rows = txs.map(t => {
    const amt = Number(t.amount || 0);
    const pKey = (currentPeriod === "yearly" || currentPeriod === "three_months") ? (t.date || "").slice(0, 7) : (t.date || "");
    if (!byPeriod[pKey]) byPeriod[pKey] = { periodLabel: pKey, income: 0, expense: 0, netBalance: 0 };

    if (t.type === "income") { totalIncome += amt; byPeriod[pKey].income += amt; }
    else if (t.type === "expense") { totalExpense += amt; byPeriod[pKey].expense += amt; }
    else if (t.type === "transfer") totalTransfers += amt;
    else if (t.type === "investment") { if (t.invDir === "in") totalInvIn += amt; else totalInvOut += amt; }

    return {
      dateIso: t.date || "", timeHm: t.time || "12:00",
      typeLabel: typeLabelMap[t.type] || t.type, rawType: t.type,
      categoryName: t.categoryId ? getCat(t.categoryId).name : (typeLabelMap[t.type] || t.type),
      subcategoryName: t.subcat || "",
      pocketName: getPocket(t.pocketId).name,
      toPocketName: t.toPocketId ? getPocket(t.toPocketId).name : "",
      amount: amt, note: t.note || "", tags: (t.tags || []).join(" ")
    };
  });

  const periodSummaries = Object.values(byPeriod)
    .sort((a, b) => a.periodLabel.localeCompare(b.periodLabel))
    .map(p => ({ ...p, netBalance: p.income - p.expense }));

  const now = new Date();
  return {
    reportTitle: "Laporan Keuangan DompetKu", periodLabel: range.label,
    exportedAtLabel: `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} ${localTimeHm(now)}`,
    totalIncome, totalExpense, netCashFlow: totalIncome - totalExpense, totalBalance: getTotalBalance(),
    totalTransfers, totalInvestmentIn: totalInvIn, totalInvestmentOut: totalInvOut,
    periodSummaries, transactions: rows
  };
}

function exportRealXlsx() {
  const payload = buildExportReportPayload();
  const fname = `DompetKu_Laporan_${localDateIso()}.xlsx`;
  if (window.AndroidBridge && window.AndroidBridge.exportXlsxReport) {
    toast("Menyiapkan file Excel (.xlsx)...");
    window.AndroidBridge.exportXlsxReport(JSON.stringify(payload), fname);
  } else { toast("Export .xlsx native tersedia di aplikasi Android DompetKu"); }
}

function exportNativePdf() {
  const payload = buildExportReportPayload();
  const fname = `DompetKu_Laporan_${localDateIso()}.pdf`;
  if (window.AndroidBridge && window.AndroidBridge.exportPdfReport) {
    toast("Menyiapkan laporan PDF...");
    window.AndroidBridge.exportPdfReport(JSON.stringify(payload), fname);
  } else { window.print(); }
}

function exportCSV() {
  const payload = buildExportReportPayload();
  const lines = ["Tanggal,Waktu,Jenis,Kategori,Sub-kategori,Kantong,Ke Kantong,Nominal,Catatan,Tag"];
  payload.transactions.forEach(r => {
    lines.push([
      r.dateIso, r.timeHm, r.typeLabel, `"${r.categoryName}"`, `"${r.subcategoryName}"`,
      `"${r.pocketName}"`, `"${r.toPocketName}"`, r.amount,
      `"${r.note.replace(/"/g, '""')}"`, `"${r.tags}"`
    ].join(","));
  });
  const csv = lines.join("\n"), fname = `DompetKu_${localDateIso()}.csv`;
  if (window.AndroidBridge && window.AndroidBridge.saveFile) {
    window.AndroidBridge.saveFile(fname, "text/csv", btoa(unescape(encodeURIComponent(csv))));
  } else {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = fname; a.click();
  }
}

function startLocalBackup() {
  const suggested = `DompetKu_Backup_${localDateIso()}.json`;
  if (window.AndroidBridge && window.AndroidBridge.startLocalBackupSaf) {
    window.AndroidBridge.startLocalBackupSaf(JSON.stringify(state), suggested);
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    a.download = suggested; a.click();
    state.backupMeta.lastLocalBackupAt = Date.now(); saveState(); renderSettings();
  }
}

function startLocalRestore() {
  if (window.AndroidBridge && window.AndroidBridge.startLocalRestoreSaf) window.AndroidBridge.startLocalRestoreSaf();
  else document.getElementById("importFileFallback").click();
}

function startDriveBackup() {
  if (window.AndroidBridge && window.AndroidBridge.startDriveBackup) {
    toast("Menghubungkan ke Google Drive...");
    window.AndroidBridge.startDriveBackup(JSON.stringify(state));
  } else { toast("Backup Google Drive hanya tersedia di aplikasi Android."); }
}

function startDriveRestore() {
  if (window.AndroidBridge && window.AndroidBridge.startDriveRestore) {
    toast("Mengambil backup terbaru dari Google Drive...");
    window.AndroidBridge.startDriveRestore();
  } else { toast("Restore Google Drive hanya tersedia di aplikasi Android."); }
}

function handleFallbackImportFile(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const inner = parsed.payload || parsed;
      if (!Array.isArray(inner.pockets) || !Array.isArray(inner.transactions)) throw new Error("Format backup tidak valid");
      const migrated = migrateStateInJs(inner);
      window.onBackupRestoreCandidate({
        ok: true, source: "local", fileName: file.name, transactionCount: migrated.transactions.length,
        sourceSchemaVersion: parsed.schemaVersion || 1, exportedAtEpochMs: parsed.exportedAtEpochMs || 0, migratedPayload: migrated
      });
    } catch (e) { toast("File backup rusak / tidak valid: " + e.message); }
  };
  reader.readAsText(file);
  ev.target.value = "";
}

function confirmRestoreBackup(mode) {
  if (!pendingRestoreCandidate) return;
  try {
    localStorage.setItem(PRE_V2_SNAPSHOT_KEY, JSON.stringify(state));
    const incoming = migrateStateInJs(pendingRestoreCandidate.migratedPayload);
    if (mode === "merge") {
      const existingP = new Set(state.pockets.map(p => p.id));
      incoming.pockets.forEach(p => { if (!existingP.has(p.id)) state.pockets.push(p); });
      const existingC = new Set(state.categories.map(c => c.id));
      incoming.categories.forEach(c => { if (!existingC.has(c.id)) state.categories.push(c); });
      const existingT = new Set(state.transactions.map(t => t.id));
      let added = 0;
      incoming.transactions.forEach(t => { if (!existingT.has(t.id)) { state.transactions.push(t); added++; } });
      state.transactions.sort((a, b) => (b.timestampEpochMs || 0) - (a.timestampEpochMs || 0));
      toast(`Berhasil menggabungkan ${added} transaksi baru ✓`);
    } else {
      state = incoming;
      toast(`Data dipulihkan (${state.transactions.length} transaksi) ✓`);
    }
    pendingRestoreCandidate = null;
    saveState(); applyTheme(); closeModals(); renderAll();
  } catch (e) { toast("Gagal memulihkan, data lama dipertahankan: " + e.message); }
}

window.onNativeDateRollover = function () { renderAll(); };
window.onLocalBackupDone = function (res) {
  if (res && res.ok) { state.backupMeta = state.backupMeta || {}; state.backupMeta.lastLocalBackupAt = res.timestamp || Date.now(); saveState(); renderSettings(); }
};
window.onDriveOperationResult = function (res) {
  if (res && res.ok && res.action === "backup") { state.backupMeta = state.backupMeta || {}; state.backupMeta.lastDriveBackupAt = res.timestamp || Date.now(); saveState(); renderSettings(); }
};
window.onBackupRestoreCandidate = function (res) {
  if (!res || !res.ok) return;
  pendingRestoreCandidate = res;
  const srcLabel = res.source === "drive" ? "Google Drive" : "Penyimpanan Lokal";
  const timeStr = res.exportedAtEpochMs ? formatEpochReadable(res.exportedAtEpochMs) : "Tidak tercatat (v1)";
  document.getElementById("restoreSummaryBox").innerHTML =
    `Sumber: <b>${srcLabel}</b>${res.fileName ? ` (${escapeHtml(res.fileName)})` : ""}<br/>` +
    `Jumlah Transaksi: <b>${res.transactionCount} transaksi</b><br/>` +
    `Skema Backup: <b>v${res.sourceSchemaVersion}</b> (otomatis ditingkatkan ke v2)<br/>` +
    `Waktu Backup: <b>${timeStr}</b>`;
  document.getElementById("restoreModal").classList.add("open");
};
window.onExportDone = function () {};

function openPocketModal(id = null) {
  editingPocketId = id;
  if (id) {
    const p = getPocket(id);
    document.getElementById("pName").value = p.name;
    document.getElementById("pIcon").value = p.icon;
    document.getElementById("pColor").value = p.color;
    document.getElementById("pInit").value = formatNumberId(p.initialBalance);
    document.getElementById("pShared").checked = !!p.shared;
    const btn = document.getElementById("btnArchivePocket");
    btn.style.display = "block"; btn.textContent = p.archived ? "Aktifkan" : "Arsipkan";
  } else {
    document.getElementById("pName").value = ""; document.getElementById("pIcon").value = "🏦";
    document.getElementById("pColor").value = "#0B6E4F"; document.getElementById("pInit").value = "0";
    document.getElementById("pShared").checked = false; document.getElementById("btnArchivePocket").style.display = "none";
  }
  document.getElementById("pocketModal").classList.add("open");
}

function savePocket() {
  const name = document.getElementById("pName").value.trim();
  if (!name) return toast("Nama kantong wajib diisi");
  const data = {
    id: editingPocketId || `p_${Date.now()}`, name,
    icon: document.getElementById("pIcon").value.trim() || "👛",
    color: document.getElementById("pColor").value || "#0B6E4F",
    initialBalance: parseRawAmount(document.getElementById("pInit").value, true),
    shared: document.getElementById("pShared").checked,
    archived: editingPocketId ? !!getPocket(editingPocketId).archived : false
  };
  if (editingPocketId) { const i = state.pockets.findIndex(x => x.id === editingPocketId); if (i >= 0) state.pockets[i] = data; }
  else state.pockets.push(data);
  saveState(); closeModals(); renderAll(); toast("Kantong disimpan ✓");
}

function toggleArchivePocket() {
  if (!editingPocketId) return;
  const p = state.pockets.find(x => x.id === editingPocketId);
  if (p) p.archived = !p.archived;
  saveState(); closeModals(); renderAll(); toast(p.archived ? "Kantong diarsipkan" : "Kantong diaktifkan");
}

function openRecurringModal() {
  document.getElementById("rPocket").innerHTML = state.pockets.filter(p => !p.archived)
    .map(p => `<option value="${p.id}">${p.icon} ${escapeHtml(p.name)}</option>`).join("");
  document.getElementById("rTitle").value = ""; document.getElementById("rAmount").value = "";
  document.getElementById("recModal").classList.add("open");
}

function saveRecurring() {
  const title = document.getElementById("rTitle").value.trim();
  const amount = parseRawAmount(document.getElementById("rAmount").value, false);
  if (!title || amount <= 0) return toast("Lengkapi nama & nominal tagihan");
  state.recurring.push({
    id: `r_${Date.now()}`, title, amount,
    day: Math.max(1, Math.min(28, Number(document.getElementById("rDay").value) || 1)),
    pocketId: document.getElementById("rPocket").value
  });
  saveState(); closeModals(); renderAll(); toast("Jadwal tagihan disimpan ✓");
}

function payRecurring(id) {
  const r = state.recurring.find(x => x.id === id);
  if (!r) return;
  const now = new Date();
  state.transactions.unshift({
    id: `tx_${Date.now()}`, type: "expense", amount: r.amount, pocketId: r.pocketId,
    toPocketId: null, categoryId: "c_bill", date: localDateIso(now), time: localTimeHm(now),
    timestampEpochMs: now.getTime(), subcat: "Tagihan Rutin", note: r.title, tags: ["#rutin"]
  });
  saveState(); renderAll(); toast(`Tagihan "${r.title}" tercatat ✓`);
}

function openDebtModal() {
  document.getElementById("dPerson").value = ""; document.getElementById("dAmount").value = ""; document.getElementById("dNote").value = "";
  document.getElementById("debtModal").classList.add("open");
}

function saveDebt() {
  const person = document.getElementById("dPerson").value.trim();
  const amount = parseRawAmount(document.getElementById("dAmount").value, false);
  if (!person || amount <= 0) return toast("Lengkapi nama & nominal");
  state.debts.unshift({
    id: `d_${Date.now()}`, type: document.getElementById("dType").value,
    person, amount, note: document.getElementById("dNote").value.trim(), paid: false
  });
  saveState(); closeModals(); renderAll(); toast("Utang/piutang dicatat ✓");
}

function settleDebt(id) {
  const d = state.debts.find(x => x.id === id);
  if (!d || d.paid) return;
  d.paid = true;
  const now = new Date(), pId = state.pockets.find(p => !p.archived)?.id || "p_cash";
  state.transactions.unshift({
    id: `tx_${Date.now()}`, type: d.type === "receivable" ? "income" : "expense", amount: d.amount, pocketId: pId,
    toPocketId: null, categoryId: d.type === "receivable" ? "c_other_i" : "c_other_e",
    date: localDateIso(now), time: localTimeHm(now), timestampEpochMs: now.getTime(),
    subcat: "", note: `Pelunasan ${d.type === "receivable" ? "piutang" : "utang"} (${d.person})`, tags: ["#pelunasan"]
  });
  saveState(); renderAll(); toast("Dilunasi & saldo diperbarui ✓");
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById("page-" + tab).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeSingleModal(id) { document.getElementById(id).classList.remove("open"); }
function closeModals() { document.querySelectorAll(".modal-backdrop").forEach(m => m.classList.remove("open")); }

window.dompetkuHandleBack = function () {
  const openModals = Array.from(document.querySelectorAll(".modal-backdrop.open"));
  if (openModals.length) { openModals[openModals.length - 1].classList.remove("open"); return true; }
  if (currentTab !== "dashboard") { switchTab("dashboard"); return true; }
  return false;
};

function applyTheme() {
  document.body.classList.toggle("dark", !!state.settings.dark);
  document.getElementById("btnTheme").textContent = state.settings.dark ? "☀️" : "🌙";
  if (window.AndroidBridge && window.AndroidBridge.setStatusBarDark) window.AndroidBridge.setStatusBarDark(!!state.settings.dark);
}

function togglePinSetup() {
  if (state.settings.pin) {
    if (confirm("Nonaktifkan kunci PIN?")) { state.settings.pin = ""; saveState(); renderSettings(); toast("PIN dinonaktifkan"); }
    return;
  }
  const p = prompt("Masukkan 4 digit angka PIN baru:");
  if (p && /^\d{4}$/.test(p)) { state.settings.pin = p; saveState(); renderSettings(); toast("PIN 4 digit diaktifkan ✓"); }
  else if (p !== null) toast("PIN harus tepat 4 angka");
}

function initPinLock() {
  if (!state.settings.pin) return;
  document.getElementById("pinOverlay").classList.add("show");
  document.getElementById("pinPad").innerHTML = ["1","2","3","4","5","6","7","8","9","","0","⌫"].map(k =>
    k ? `<button type="button" class="pin-key" onclick="pressPin('${k}')">${k}</button>` : `<div></div>`
  ).join("");
}

function pressPin(k) {
  if (k === "⌫") pinBuffer = pinBuffer.slice(0, -1);
  else if (pinBuffer.length < 4) pinBuffer += k;
  document.querySelectorAll("#pinDots .pin-dot").forEach((d, i) => d.classList.toggle("filled", i < pinBuffer.length));
  if (pinBuffer.length === 4) {
    if (pinBuffer === state.settings.pin) { document.getElementById("pinOverlay").classList.remove("show"); pinBuffer = ""; }
    else { toast("PIN salah, coba lagi"); pinBuffer = ""; document.querySelectorAll("#pinDots .pin-dot").forEach(d => d.classList.remove("filled")); }
  }
}

function loadDemoData(ask = false) {
  if (ask && !confirm("Ganti data saat ini dengan data demo?")) return;
  state = createDemoState(); saveState(); applyTheme(); renderAll(); toast("Data demo dimuat");
}

function clearAllData() {
  if (!confirm("Hapus semua transaksi dan mulai dari saldo 0?")) return;
  state.transactions = []; state.debts = []; state.recurring = [];
  state.pockets.forEach(p => { p.initialBalance = 0; });
  saveState(); renderAll(); toast("Semua data direset ke nol");
}

function initEvents() {
  document.getElementById("btnTheme").onclick = () => { state.settings.dark = !state.settings.dark; saveState(); applyTheme(); };
  document.getElementById("btnQuickNotif").onclick = () => {
    const msg = "Jangan lupa catat transaksi hari ini di DompetKu agar anggaran tetap akurat!";
    if (window.AndroidBridge && window.AndroidBridge.showNotification) {
      window.AndroidBridge.showNotification("Pengingat DompetKu", msg); toast("Notifikasi pengingat dikirim ✓");
    } else toast("🔔 " + msg);
  };

  document.querySelectorAll("#periodBar .chip").forEach(btn => {
    btn.onclick = () => {
      currentPeriod = btn.dataset.period; periodStepOffset = 0;
      document.querySelectorAll("#periodBar .chip").forEach(b => b.classList.toggle("active", b === btn));
      document.getElementById("customRangeBox").classList.toggle("show", currentPeriod === "custom");
      renderAll();
    };
  });
  document.getElementById("btnPrevPeriod").onclick = () => { periodStepOffset--; renderAll(); };
  document.getElementById("btnNextPeriod").onclick = () => { periodStepOffset++; renderAll(); };
  document.getElementById("btnResetToday").onclick = () => { periodStepOffset = 0; renderAll(); };
  document.getElementById("customStart").onchange = renderAll;
  document.getElementById("customEnd").onchange = renderAll;

  document.querySelectorAll("#dashChartTabs .chip").forEach(btn => {
    btn.onclick = () => {
      dashChartType = btn.dataset.chart;
      document.querySelectorAll("#dashChartTabs .chip").forEach(b => b.classList.toggle("active", b === btn));
      const pair = resolveRangePair(currentPeriod, periodStepOffset);
      renderChartInto(document.getElementById("dashChartBox"), dashChartType, getTransactionsInRange(pair.current), pair.current);
    };
  });

  document.querySelectorAll("#txTypeTabs .type-tab, #btnTypeInvest").forEach(btn => {
    btn.onclick = () => { selectedTxType = btn.dataset.type; applyTxTypeThemeAndFields(null, null); saveFormDraft(); };
  });

  attachLiveIdrInput(document.getElementById("txAmount"), () => selectedTxType === "adjustment", () => { clearTxErrors(); saveFormDraft(); });
  attachLiveIdrInput(document.getElementById("budgetOverallInput"), false);
  attachLiveIdrInput(document.getElementById("pInit"), true);
  attachLiveIdrInput(document.getElementById("rAmount"), false);
  attachLiveIdrInput(document.getElementById("dAmount"), false);

  document.getElementById("txCategory").onchange = (e) => { populateSubcategoryDropdown(e.target.value, null); saveFormDraft(); };
  ["txDate", "txTime", "txSubcategory", "txPocket", "txToPocket", "txInvDir", "txNote", "txTags"].forEach(id => {
    document.getElementById(id).addEventListener("change", saveFormDraft);
  });

  document.querySelectorAll("#budgetTfTabs .chip").forEach(btn => {
    btn.onclick = () => { budgetModalTf = btn.dataset.btf; renderBudgetModalFields(); };
  });

  document.getElementById("txSearch").oninput = () => renderTransactions(resolveRangePair().current);
  document.getElementById("txTypeFilter").onchange = () => renderTransactions(resolveRangePair().current);
  document.getElementById("setReminderTime").onchange = e => { state.settings.reminderTime = e.target.value; saveState(); toast("Jam pengingat disimpan"); };
  document.querySelectorAll(".modal-backdrop").forEach(m => { m.addEventListener("click", e => { if (e.target === m) m.classList.remove("open"); }); });
}

if (window.AndroidBridge && window.AndroidBridge.getBootstrapConfigJson) {
  try { bootstrapCfg = JSON.parse(window.AndroidBridge.getBootstrapConfigJson()); } catch (_) {}
}
loadState();
applyTheme();
initPinLock();
initEvents();
document.getElementById("customStart").value = localDateIso(new Date(Date.now() - 30 * 86400000));
document.getElementById("customEnd").value = localDateIso();
renderAll();
try { if (sessionStorage.getItem(DRAFT_KEY)) openTxModal(null, true); } catch (_) {}
