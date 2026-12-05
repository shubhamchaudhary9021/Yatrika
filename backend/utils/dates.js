const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayISO = () => iso(new Date());
const addDaysISO = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

/** Upcoming departures: the 7th and 21st of the next months. Mirrors the frontend's departures() helper. */
function departures(count = 8) {
  const out = [];
  const t = new Date();
  for (let i = 1; out.length < count; i++) {
    out.push(iso(new Date(t.getFullYear(), t.getMonth() + Math.ceil(i / 2), i % 2 ? 7 : 21)));
  }
  return out;
}

module.exports = { iso, todayISO, addDaysISO, departures };
