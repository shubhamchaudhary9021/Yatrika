export const cn = (...a) => a.filter(Boolean).join(' ');
export const inr = (n) => '₹' + Math.round(Number(n || 0)).toLocaleString('en-IN');
export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 8);
export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayISO = () => iso(new Date());
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const fmtDate = (d) =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const diffDays = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
export const tripLength = (s, e) => Math.max(1, diffDays(s, e) + 1);
export const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
export const phoneOk = (v) => /^[6-9]\d{9}$/.test((v || '').replace(/\s|-/g, ''));

/** Upcoming departure dates (7th and 21st of the next months). */
export function departures(count = 6) {
  const out = [];
  const t = new Date();
  for (let i = 1; out.length < count; i++) {
    out.push(iso(new Date(t.getFullYear(), t.getMonth() + Math.ceil(i / 2), i % 2 ? 7 : 21)));
  }
  return out;
}

const PREF_LINES = {
  Culture: 'Visit a local museum or heritage site',
  Food: 'Join a local food trail',
  Adventure: 'Try an adventure activity',
  Relaxation: 'Spa session or slow café time',
  Nightlife: 'Evening at a lively local spot',
};

/** Rule-based DEMO itinerary generator (not an AI service). */
export function buildItinerary(dest, days, opts = {}) {
  const A = dest.attractions, X = dest.activities;
  const mult = opts.mult || 1;
  const prefs = opts.prefs || [];
  return Array.from({ length: days }, (_, i) => {
    const last = i === days - 1 && days > 1;
    const afternoon = [X[i % X.length]];
    if (prefs[i % Math.max(prefs.length, 1)] && i > 0) afternoon.push(PREF_LINES[prefs[i % prefs.length]]);
    return {
      day: i + 1,
      title: i === 0 ? 'Arrival & settle in' : last ? 'Last memories & departure' : `Explore ${A[(i - 1) % A.length]}`,
      morning: [i === 0 ? `Arrive in ${dest.name}, hotel check-in` : `Visit ${A[i % A.length]}`],
      afternoon,
      evening: [last ? 'Souvenir shopping & departure' : `Dinner at a well-reviewed local restaurant`],
      spend: Math.round(dest.perDay * mult),
    };
  });
}

export function groupByMonth(rows, dateKey, valueFn, months = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: iso(d).slice(0, 7), month: d.toLocaleString('en-IN', { month: 'short' }), value: 0, count: 0 });
  }
  rows.forEach((r) => {
    const b = buckets.find((x) => x.key === (r[dateKey] || '').slice(0, 7));
    if (b) { b.value += valueFn(r); b.count += 1; }
  });
  return buckets;
}

export function downloadCSV(name, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
