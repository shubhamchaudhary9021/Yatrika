import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Empty, Field, Img } from '../components/ui';
import { departures, emailOk, fmtDate, inr, phoneOk, todayISO, uid } from '../lib/utils';

const STEPS = ['Date & travellers', 'Traveller details', 'Review & price', 'Confirm'];
const GST = 0.05;

export default function Booking() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, byId, db, act, toast, seatsLeft, loadAvailability } = useApp();
  const p = byId('packages', id);
  const dates = useMemo(() => departures(6), []);
  const [step, setStep] = useState(0);
  const [date, setDate] = useState('');
  const [n, setN] = useState(2);
  const [lead, setLead] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [others, setOthers] = useState(['']); // one entry per additional traveller (default 2 travellers)
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (p) loadAvailability(p.id); }, [id, !!p]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return <Navigate to="/login" state={{ from: `/book/${id}` }} replace />;
  if (user.role !== 'traveller') return <div className="container-x py-16"><Empty title="Only traveller accounts can book" sub="Log in with a traveller account to book this package." /></div>;
  if (!p || p.status !== 'approved') return <div className="container-x py-16"><Empty title="Package unavailable" action={<Link to="/packages" className="btn-primary">Browse packages</Link>} /></div>;
  const d = byId('destinations', p.destId);
  const left = date ? (seatsLeft(p, date) ?? 0) : 0;
  const base = p.price * n;
  const tax = Math.round(base * GST);
  const total = base + tax;

  const changeN = (v) => { const x = Math.max(1, Math.min(10, v)); setN(x); setOthers((o) => Array.from({ length: x - 1 }, (_, i) => o[i] || '')); };
  const validate = (s) => {
    const e = {};
    if (s === 0) {
      if (!date) e.date = 'Choose a departure date';
      else if (date <= todayISO()) e.date = 'Date must be in the future';
      else if (n > left) e.n = left === 0 ? 'This departure is sold out' : `Only ${left} seat${left > 1 ? 's' : ''} left on this date`;
    }
    if (s === 1) {
      if (lead.name.trim().length < 2) e.name = 'Enter the lead traveller name';
      if (!emailOk(lead.email)) e.email = 'Enter a valid email';
      if (!phoneOk(lead.phone)) e.phone = 'Enter a 10-digit Indian mobile number';
      others.forEach((o, i) => { if (o.trim().length < 2) e['o' + i] = 'Enter traveller name'; });
    }
    setErrs(e);
    return !Object.keys(e).length;
  };
  const next = () => { if (validate(step)) setStep(step + 1); };
  const confirm = async () => {
    if (!validate(0)) { setStep(0); return; }
    setBusy(true);
    // The server recomputes the price and re-checks capacity; nothing here is trusted.
    const b = await act.createBooking({ packageId: p.id, travelDate: date, travellers: n, lead: { name: lead.name.trim(), email: lead.email.trim(), phone: lead.phone.replace(/[\s-]/g, '') }, others: others.map((o) => o.trim()) });
    setBusy(false);
    if (b) nav(`/booking/confirmation/${b.id}`, { replace: true });
  };

  return (
    <div className="container-x max-w-5xl py-10">
      <Link to={`/packages/${p.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-dark"><ArrowLeft size={14} /> Back to package</Link>
      <h1 className="mt-2 text-3xl font-semibold">Book: {p.title}</h1>
      <ol className="mt-5 grid grid-cols-4 gap-2 text-xs sm:text-sm" aria-label="Booking steps">
        {STEPS.map((s, i) => <li key={s} className={`rounded-xl px-2 py-2 text-center font-medium ${i === step ? 'bg-brand text-white' : i < step ? 'bg-brand-light text-brand-dark' : 'bg-sand text-navy/60'}`}>{i + 1}. {s}</li>)}
      </ol>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card p-6">
          {step === 0 && (
            <div className="space-y-4">
              <Field label="Departure date" error={errs.date}>
                <select className="input" value={date} onChange={(e) => setDate(e.target.value)}><option value="">Select a date</option>{dates.map((dt) => <option key={dt} value={dt}>{fmtDate(dt)} ({seatsLeft(p, dt) ?? '…'} seats left)</option>)}</select>
              </Field>
              <Field label="Number of travellers" error={errs.n}>
                <div className="flex items-center gap-3"><button type="button" className="btn-outline btn-sm" onClick={() => changeN(n - 1)} aria-label="Decrease">−</button><span className="w-8 text-center text-lg font-semibold">{n}</span><button type="button" className="btn-outline btn-sm" onClick={() => changeN(n + 1)} aria-label="Increase">+</button></div>
              </Field>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Lead traveller</h2>
              <Field label="Full name" error={errs.name}><input className="input" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} /></Field>
              <Field label="Email" error={errs.email}><input className="input" type="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} /></Field>
              <Field label="Mobile number" error={errs.phone} hint="10 digits, e.g. 9876543210"><input className="input" inputMode="numeric" value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} /></Field>
              {others.map((o, i) => <Field key={i} label={`Traveller ${i + 2} name`} error={errs['o' + i]}><input className="input" value={o} onChange={(e) => setOthers(others.map((x, j) => (j === i ? e.target.value : x)))} /></Field>)}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-3 text-sm">
              <h2 className="text-xl font-semibold">Review your booking</h2>
              {[['Package', p.title], ['Destination', `${d.name}, ${d.country}`], ['Travel date', fmtDate(date)], ['Travellers', n], ['Lead traveller', `${lead.name} · ${lead.email} · ${lead.phone}`], ...others.map((o, i) => [`Traveller ${i + 2}`, o])].map(([k, v]) => <p key={k} className="flex justify-between gap-4 border-b border-navy/10 pb-2"><span className="text-navy/60">{k}</span><span className="text-right font-medium">{v}</span></p>)}
              <p className="flex justify-between"><span>{inr(p.price)} × {n} travellers</span><span>{inr(base)}</span></p>
              <p className="flex justify-between"><span>GST (5%)</span><span>{inr(tax)}</span></p>
              <p className="flex justify-between text-lg font-semibold"><span>Total</span><span>{inr(total)}</span></p>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Confirm booking</h2>
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><b>Simulated payment only.</b> No card details are collected and no real money is charged. Your booking will be created with status <b>Pending</b> until the organizer confirms it.</p>
              <p className="text-sm">Total payable (simulated): <b>{inr(total)}</b></p>
            </div>
          )}
          <div className="mt-6 flex justify-between">
            <button className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</button>
            {step < 3 ? <button className="btn-primary" onClick={next}>Continue <ArrowRight size={16} /></button> : <button className="btn-primary" onClick={confirm} disabled={busy}><CheckCircle2 size={16} /> {busy ? 'Booking…' : 'Confirm booking'}</button>}
          </div>
        </div>
        <aside className="card h-fit overflow-hidden">
          <Img src={p.image} seed={d.id + '-pkg'} alt={p.title} w={500} h={300} className="h-36 w-full" />
          <div className="space-y-1 p-4 text-sm"><p className="font-semibold">{p.title}</p><p className="text-navy/60">{p.days} days · {d.name}</p><p className="pt-2 text-lg font-semibold">{inr(total)}</p><p className="text-xs text-navy/60">{n} traveller{n > 1 && 's'}, incl. 5% GST</p></div>
        </aside>
      </div>
    </div>
  );
}

export function BookingConfirmation() {
  const { id } = useParams();
  const { db, byId, user } = useApp();
  const b = byId('bookings', id);
  if (!b || (user && b.userId !== user.id && user.role === 'traveller')) return <div className="container-x py-16"><Empty title="Booking not found" action={<Link to="/packages" className="btn-primary">Browse packages</Link>} /></div>;
  const p = byId('packages', b.packageId);
  const d = byId('destinations', p.destId);
  const rows = [['Booking ID', b.ref], ['Package', p.title], ['Destination', d.name], ['Travel date', fmtDate(b.travelDate)], ['Travellers', b.travellers], ['Total price', inr(b.total)], ['Booking status', b.status], ['Payment status', b.payment]];
  return (
    <div className="container-x max-w-2xl py-14">
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={52} />
        <h1 className="mt-3 text-3xl font-semibold">Booking request received</h1>
        <p className="mt-1 text-navy/70">Keep your booking reference handy: <b>{b.ref}</b></p>
        <div className="mt-6 divide-y divide-navy/10 rounded-2xl border border-navy/10 text-left text-sm">{rows.map(([k, v]) => <p key={k} className="flex justify-between gap-4 px-4 py-2.5"><span className="text-navy/60">{k}</span><span className="font-medium capitalize">{v}</span></p>)}</div>
        <div className="mt-6 flex justify-center gap-3"><Link to="/dashboard/bookings" className="btn-primary">View my bookings</Link><Link to="/packages" className="btn-outline">Explore more</Link></div>
      </div>
    </div>
  );
}
