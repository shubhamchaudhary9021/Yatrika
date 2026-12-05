import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CalendarCheck, CheckCircle2, Ticket, Pencil, Trash2, Plus, Route } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryPie } from '../components/charts';
import { Badge, ConfirmButton, DataTable, Empty, Field, Img, Modal, PageHeader, StatCard } from '../components/ui';
import { CATS } from './Budget';
import ItineraryEditor from '../components/ItineraryEditor';
import { buildItinerary, fmtDate, inr, todayISO, tripLength, uid } from '../lib/utils';
import { DestinationCard, PackageCard } from '../components/Cards';

export function TravellerOverview() {
  const { db, user, byId } = useApp();
  const trips = db.trips.filter((t) => t.userId === user.id);
  const bookings = db.bookings.filter((b) => b.userId === user.id);
  const today = todayISO();
  const upcoming = trips.filter((t) => t.end >= today).sort((a, b) => a.start.localeCompare(b.start));
  const tripIds = trips.map((t) => t.id);
  const exps = db.expenses.filter((e) => tripIds.includes(e.tripId));
  const byCat = CATS.map((c) => ({ name: c, value: exps.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) }));
  const activity = [
    ...bookings.map((b) => ({ d: b.createdAt, t: `Booked ${byId('packages', b.packageId)?.title} (${b.status})` })),
    ...exps.map((e) => ({ d: e.date, t: `Logged expense: ${e.title} ${inr(e.amount)}` })),
  ].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} sub="Here is a snapshot of your travel life." action={<Link to="/planner" className="btn-primary">Plan a new trip</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Briefcase} label="Total trips" value={trips.length} />
        <StatCard icon={CalendarCheck} label="Upcoming trips" value={upcoming.length} />
        <StatCard icon={CheckCircle2} label="Completed trips" value={trips.filter((t) => t.end < today).length} />
        <StatCard icon={Ticket} label="Active bookings" value={bookings.filter((b) => ['pending', 'confirmed'].includes(b.status)).length} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-4"><h2 className="mb-2 font-semibold">Spending overview</h2><CategoryPie data={byCat} /></div>
        <div className="card p-4"><h2 className="mb-3 font-semibold">Recent activity</h2>{activity.length ? <ul className="space-y-3 text-sm">{activity.map((a, i) => <li key={i} className="flex justify-between gap-3"><span>{a.t}</span><span className="shrink-0 text-navy/50">{fmtDate(a.d)}</span></li>)}</ul> : <p className="text-sm text-navy/60">No activity yet.</p>}</div>
      </div>
      <h2 className="mb-3 mt-8 text-xl font-semibold">Upcoming journeys</h2>
      {upcoming.length ? <div className="grid gap-4 md:grid-cols-2">{upcoming.map((t) => { const d = byId('destinations', t.destId); return <div key={t.id} className="card flex overflow-hidden"><Img seed={d.id} alt={d.name} w={300} h={300} className="h-full w-32 shrink-0" /><div className="p-4"><p className="font-semibold">{t.title}</p><p className="text-sm text-navy/60">{d.name} · {fmtDate(t.start)} to {fmtDate(t.end)}</p><Link to="/dashboard/my-trips" className="mt-2 inline-block text-sm font-semibold text-brand-dark">Open itinerary</Link></div></div>; })}</div> : <Empty title="No upcoming trips" action={<Link to="/planner" className="btn-primary">Plan a trip</Link>} />}
    </>
  );
}

function TripModal({ initial, onSave, onClose }) {
  const { db } = useApp();
  const [f, setF] = useState(initial || { title: '', destId: db.destinations[0]?.id || '', start: todayISO(), end: todayISO(), travellers: 2, budget: 50000, type: 'Couple', accommodation: 'Standard' });
  const [errs, setErrs] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.title.trim().length < 3) er.title = 'Give your trip a name (3+ characters)';
    if (!f.start) er.start = 'Choose a start date';
    if (!f.end || f.end < f.start) er.end = 'End date must be on or after the start date';
    if (!(Number(f.budget) > 0)) er.budget = 'Enter a budget greater than 0';
    if (!(Number(f.travellers) >= 1)) er.travellers = 'At least 1 traveller';
    setErrs(er);
    if (!Object.keys(er).length) onSave({ ...f, budget: Number(f.budget), travellers: Number(f.travellers) });
  };
  return (
    <Modal title={initial ? 'Edit trip' : 'Create trip'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Trip name" error={errs.title}><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Destination"><select className="input" value={f.destId} onChange={(e) => setF({ ...f, destId: e.target.value })}>{db.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Start" error={errs.start}><input type="date" className="input" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field><Field label="End" error={errs.end}><input type="date" className="input" min={f.start} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Travellers" error={errs.travellers}><input type="number" min="1" className="input" value={f.travellers} onChange={(e) => setF({ ...f, travellers: e.target.value })} /></Field><Field label="Budget (₹)" error={errs.budget}><input type="number" className="input" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Field></div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary">Save trip</button></div>
      </form>
    </Modal>
  );
}

export function MyTrips() {
  const { db, user, act, byId } = useApp();
  const [modal, setModal] = useState(null);
  const [open, setOpen] = useState(null);
  const trips = db.trips.filter((t) => t.userId === user.id);
  const opened = open && db.trips.find((t) => t.id === open);
  const save = async (v) => {
    let ok;
    if (modal === 'new') {
      const d = byId('destinations', v.destId);
      ok = await act.saveTrip({ ...v, itinerary: buildItinerary(d, Math.min(14, tripLength(v.start, v.end))) });
    } else ok = await act.saveTrip(v, modal.id);
    if (ok) setModal(null);
  };
  return (
    <>
      <PageHeader title="My trips" sub="Create, edit and open your itineraries." action={<button className="btn-primary" onClick={() => setModal('new')}><Plus size={16} /> New trip</button>} />
      {trips.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {trips.map((t) => { const d = byId('destinations', t.destId); const past = t.end < todayISO(); return (
            <article key={t.id} className="card overflow-hidden">
              <Img seed={d.id} alt={d.name} w={700} h={300} className="h-32 w-full" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2"><h2 className="text-lg font-semibold">{t.title}</h2><Badge s={past ? 'completed' : 'pending'}>{past ? 'Completed' : 'Upcoming'}</Badge></div>
                <p className="text-sm text-navy/60">{d.name} · {fmtDate(t.start)} to {fmtDate(t.end)} · {t.travellers} traveller{t.travellers > 1 && 's'}</p>
                <p className="mt-1 text-sm">Budget: <b>{inr(t.budget)}</b></p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-dark btn-sm" onClick={() => setOpen(t.id)}><Route size={14} /> Itinerary</button>
                  <button className="btn-outline btn-sm" onClick={() => setModal(t)}><Pencil size={14} /> Edit</button>
                  <ConfirmButton message={`Delete "${t.title}" and its expenses?`} onConfirm={() => act.deleteTrip(t.id)}><Trash2 size={14} /> Delete</ConfirmButton>
                </div>
              </div>
            </article>); })}
        </div>
      ) : <Empty title="No trips yet" sub="Create a trip or generate one in the planner." action={<Link to="/planner" className="btn-primary">Open planner</Link>} />}
      {modal && <TripModal initial={modal === 'new' ? null : modal} onSave={save} onClose={() => setModal(null)} />}
      {opened && (
        <Modal wide title={`${opened.title}: itinerary`} onClose={() => setOpen(null)}>
          <ItineraryEditor days={opened.itinerary} onChange={(days) => act.saveItinerary(opened.id, days)} />
          <p className="mt-3 text-xs text-navy/60">Changes are saved automatically to your account.</p>
        </Modal>
      )}
    </>
  );
}

export function TravellerBookings() {
  const { db, user, act, byId, canCancel } = useApp();
  const rows = db.bookings.filter((b) => b.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <PageHeader title="My bookings" sub="Cancellation is allowed up to 7 days before departure." />
      <DataTable rows={rows} empty="You have no bookings yet." columns={[
        { label: 'Reference', render: (b) => <Link className="font-semibold text-brand-dark" to={`/booking/confirmation/${b.id}`}>{b.ref}</Link> },
        { label: 'Package', render: (b) => { const p = byId('packages', b.packageId); return <Link to={`/packages/${p.id}`} className="hover:underline">{p.title}</Link>; } },
        { label: 'Travel date', render: (b) => fmtDate(b.travelDate) }, { label: 'Travellers', key: 'travellers' }, { label: 'Total', render: (b) => inr(b.total) },
        { label: 'Status', render: (b) => <Badge s={b.status} /> }, { label: 'Payment', render: (b) => <span className="text-xs text-navy/60">{b.payment}</span> },
        { label: 'Actions', render: (b) => canCancel(b) ? <ConfirmButton title="Cancel booking" message={`Cancel booking ${b.ref}?`} onConfirm={() => act.setBookingStatus(b.id, 'cancelled', 'Booking cancelled')}>Cancel</ConfirmButton> : b.status === 'completed' ? <Link to={`/packages/${b.packageId}`} className="btn-outline btn-sm">Review</Link> : <span className="text-xs text-navy/40">—</span> },
      ]} />
    </>
  );
}

export function Saved() {
  const { db, user, byId } = useApp();
  const mine = db.saved.filter((s) => s.userId === user.id);
  const dests = mine.filter((s) => s.type === 'destination').map((s) => byId('destinations', s.refId)).filter(Boolean);
  const pkgs = mine.filter((s) => s.type === 'package').map((s) => byId('packages', s.refId)).filter(Boolean);
  return (
    <>
      <PageHeader title="Saved" sub="Use the heart icon on any card to remove it from here." />
      <h2 className="mb-3 text-xl font-semibold">Destinations</h2>
      {dests.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{dests.map((d) => <DestinationCard key={d.id} d={d} />)}</div> : <Empty title="No saved destinations" action={<Link to="/destinations" className="btn-primary">Explore destinations</Link>} />}
      <h2 className="mb-3 mt-8 text-xl font-semibold">Packages</h2>
      {pkgs.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{pkgs.map((p) => <PackageCard key={p.id} p={p} />)}</div> : <Empty title="No saved packages" action={<Link to="/packages" className="btn-primary">Browse packages</Link>} />}
    </>
  );
}
