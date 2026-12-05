import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Info, Wand2, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ItineraryEditor from '../components/ItineraryEditor';
import { Field } from '../components/ui';
import { buildItinerary, inr, todayISO, tripLength, uid, addDays, iso } from '../lib/utils';

const PREFS = ['Culture', 'Food', 'Adventure', 'Relaxation', 'Nightlife'];
const ACC = { Budget: 0.7, Standard: 1, Luxury: 1.8 };

export default function Planner() {
  const { db, user, act, toast } = useApp();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const start0 = iso(addDays(new Date(), 30));
  const [f, setF] = useState({ title: '', dest: sp.get('dest') || db.destinations[0]?.id || '', start: start0, end: iso(addDays(new Date(start0 + 'T00:00:00'), 3)), n: 2, prefs: ['Food'], minB: 20000, maxB: 60000, type: 'Couple', acc: 'Standard' });
  const [days, setDays] = useState(null);
  const [errs, setErrs] = useState({});
  const dest = db.destinations.find((d) => d.id === f.dest);

  const generate = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.start || f.start < todayISO()) er.start = 'Start date must be today or later';
    if (!f.end || f.end < f.start) er.end = 'End date must be after the start date';
    else if (tripLength(f.start, f.end) > 14) er.end = 'Plans are limited to 14 days';
    if (f.n < 1 || f.n > 20) er.n = 'Travellers must be between 1 and 20';
    if (Number(f.maxB) < Number(f.minB)) er.maxB = 'Maximum must be at least the minimum';
    setErrs(er);
    if (Object.keys(er).length) return;
    setDays(buildItinerary(dest, tripLength(f.start, f.end), { mult: ACC[f.acc], prefs: f.prefs }));
  };
  const total = days ? days.reduce((a, d) => a + d.spend, 0) * f.n : 0;
  const save = async () => {
    if (!user || user.role !== 'traveller') return toast('Log in as a traveller to save itineraries', 'error');
    const trip = await act.saveTrip({ title: f.title.trim() || `${dest.name} trip`, destId: dest.id, start: f.start, end: f.end, travellers: f.n, budget: Number(f.maxB), type: f.type, accommodation: f.acc, itinerary: days }, undefined, 'Itinerary saved to My Trips');
    if (trip) nav('/dashboard/my-trips');
  };
  const togglePref = (p) => setF({ ...f, prefs: f.prefs.includes(p) ? f.prefs.filter((x) => x !== p) : [...f.prefs, p] });

  return (
    <div className="container-x py-10">
      <h1 className="text-4xl font-semibold">Trip planner</h1>
      <p className="mt-1 flex items-start gap-2 text-sm text-navy/70"><Info size={16} className="mt-0.5 shrink-0 text-brand" /> This is a <b>demo itinerary generator</b> that uses simple rules and our destination data. It is not an external AI service.</p>
      <form onSubmit={generate} noValidate className="card mt-6 grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Trip name (optional)"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={`${dest.name} trip`} /></Field>
        <Field label="Destination"><select className="input" value={f.dest} onChange={(e) => setF({ ...f, dest: e.target.value })}>{db.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}, {d.country}</option>)}</select></Field>
        <Field label="Start date" error={errs.start}><input type="date" min={todayISO()} className="input" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
        <Field label="End date" error={errs.end}><input type="date" min={f.start} className="input" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
        <Field label="Travellers" error={errs.n}><input type="number" min="1" max="20" className="input" value={f.n} onChange={(e) => setF({ ...f, n: Number(e.target.value) })} /></Field>
        <Field label="Budget range (₹ total)" error={errs.maxB}><div className="flex gap-2"><input type="number" aria-label="Minimum budget" className="input" value={f.minB} onChange={(e) => setF({ ...f, minB: e.target.value })} /><input type="number" aria-label="Maximum budget" className="input" value={f.maxB} onChange={(e) => setF({ ...f, maxB: e.target.value })} /></div></Field>
        <Field label="Trip type"><select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{['Solo', 'Couple', 'Family', 'Friends', 'Business'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Accommodation"><select className="input" value={f.acc} onChange={(e) => setF({ ...f, acc: e.target.value })}>{Object.keys(ACC).map((t) => <option key={t}>{t}</option>)}</select></Field>
        <div className="md:col-span-2 lg:col-span-4"><p className="mb-1 text-sm font-medium">Travel preferences</p><div className="flex flex-wrap gap-2">{PREFS.map((p) => <button type="button" key={p} aria-pressed={f.prefs.includes(p)} onClick={() => togglePref(p)} className={`chip ${f.prefs.includes(p) ? 'chip-on' : ''}`}>{p}</button>)}</div></div>
        <div className="md:col-span-2 lg:col-span-4"><button className="btn-primary"><Wand2 size={16} /> Generate sample itinerary</button></div>
      </form>

      {days && (
        <section className="mt-8" aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-2xl font-semibold">{f.title || `${dest.name} trip`}: {days.length} days</h2><p className="text-sm text-navy/70">Estimated total for {f.n} traveller{f.n > 1 && 's'}: <b>{inr(total)}</b> {total > Number(f.maxB) ? <span className="font-semibold text-red-600">(over your {inr(f.maxB)} budget)</span> : <span className="text-emerald-700">(within budget)</span>}</p></div>
            <button className="btn-dark" onClick={save}><Save size={16} /> Save itinerary</button>
          </div>
          <ItineraryEditor days={days} onChange={setDays} />
          {!user && <p className="mt-3 text-sm"><Link to="/login" state={{ from: '/planner' }} className="font-semibold text-brand-dark">Log in</Link> as a traveller to save this itinerary.</p>}
        </section>
      )}
    </div>
  );
}
