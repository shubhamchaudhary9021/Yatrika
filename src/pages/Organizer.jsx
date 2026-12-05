import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IndianRupee, Package, Inbox, Clock, Pencil, Trash2, Plus, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SimpleBar, SimpleLine } from '../components/charts';
import { Badge, ConfirmButton, DataTable, Empty, Field, Modal, PageHeader, StatCard } from '../components/ui';
import { fmtDate, groupByMonth, inr, uid } from '../lib/utils';

const TYPES = ['Adventure', 'Family', 'Honeymoon', 'Weekend', 'Cultural', 'Beach'];
const useMine = () => {
  const { db, user } = useApp();
  const packages = db.packages.filter((p) => p.organizerId === user.id);
  const ids = packages.map((p) => p.id);
  return { packages, bookings: db.bookings.filter((b) => ids.includes(b.packageId)) };
};

export function OrganizerOverview() {
  const { user, byId } = useApp();
  const { packages, bookings } = useMine();
  const revenue = bookings.filter((b) => ['confirmed', 'completed'].includes(b.status)).reduce((a, b) => a + b.total, 0);
  const pending = bookings.filter((b) => b.status === 'pending');
  return (
    <>
      <PageHeader title={`Hello, ${user.name}`} sub="Your organizer dashboard" action={<Link to="/organizer/packages/create" className="btn-primary"><Plus size={16} /> Create package</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} label="My packages" value={packages.length} hint={`${packages.filter((p) => p.status === 'approved').length} live`} />
        <StatCard icon={Inbox} label="Total bookings" value={bookings.length} />
        <StatCard icon={Clock} label="Pending requests" value={pending.length} />
        <StatCard icon={IndianRupee} label="Earnings" value={inr(revenue)} hint="Confirmed + completed" />
      </div>
      <h2 className="mb-3 mt-8 text-xl font-semibold">Latest booking requests</h2>
      <DataTable pageSize={5} rows={bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))} empty="No bookings yet." columns={[
        { label: 'Ref', key: 'ref' }, { label: 'Package', render: (b) => byId('packages', b.packageId).title }, { label: 'Date', render: (b) => fmtDate(b.travelDate) }, { label: 'Total', render: (b) => inr(b.total) }, { label: 'Status', render: (b) => <Badge s={b.status} /> },
      ]} />
    </>
  );
}

export function OrganizerPackages() {
  const { db, act, toast, byId } = useApp();
  const { packages } = useMine();
  const [seatModal, setSeatModal] = useState(null);
  const [seats, setSeats] = useState('');
  return (
    <>
      <PageHeader title="My packages" sub="Packages need admin approval before travellers can see them." action={<Link to="/organizer/packages/create" className="btn-primary"><Plus size={16} /> Create package</Link>} />
      <DataTable rows={packages} empty="You have not created any packages yet." columns={[
        { label: 'Package', render: (p) => <Link to={`/packages/${p.id}`} className="font-semibold hover:underline">{p.title}</Link> },
        { label: 'Destination', render: (p) => byId('destinations', p.destId).name }, { label: 'Days', key: 'days' }, { label: 'Price', render: (p) => inr(p.price) },
        { label: 'Seats / date', render: (p) => <button className="underline" onClick={() => { setSeatModal(p); setSeats(String(p.seats)); }}>{p.seats}</button> },
        { label: 'Status', render: (p) => <Badge s={p.status} /> },
        { label: 'Actions', render: (p) => <div className="flex gap-2"><Link className="btn-outline btn-sm" to={`/organizer/packages/${p.id}/edit`} aria-label="Edit package"><Pencil size={14} /></Link><ConfirmButton message={`Delete "${p.title}"? Packages with bookings cannot be deleted.`} onConfirm={() => act.deletePackage(p.id)}><Trash2 size={14} /></ConfirmButton></div> },
      ]} />
      {seatModal && (
        <Modal title="Manage availability" onClose={() => setSeatModal(null)}>
          <Field label={`Seats per departure for "${seatModal.title}"`}><input type="number" min="0" className="input" value={seats} onChange={(e) => setSeats(e.target.value)} /></Field>
          <div className="mt-4 flex justify-end gap-2"><button className="btn-outline" onClick={() => setSeatModal(null)}>Cancel</button><button className="btn-primary" onClick={() => { const v = Number(seats); if (!Number.isInteger(v) || v < 0 || v > 200) return toast('Enter a whole number from 0 to 200', 'error'); act.setSeats(seatModal.id, v).then((ok) => { if (ok) setSeatModal(null); }); }}>Save</button></div>
        </Modal>
      )}
    </>
  );
}

export function PackageForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const { db, user, act, toast } = useApp();
  const existing = id ? db.packages.find((p) => p.id === id) : null;
  const [f, setF] = useState(existing ? { ...existing, includes: existing.includes.join('\n'), excludes: existing.excludes.join('\n') } : { title: '', destId: db.destinations[0]?.id || '', days: 4, price: '', seats: 10, types: ['Family'], includes: 'Accommodation\nDaily breakfast\nTransfers', excludes: 'Flights\nPersonal expenses', image: '' });
  const [errs, setErrs] = useState({});
  const [saving, setSaving] = useState(false);
  if (id && (!existing || existing.organizerId !== user.id)) return <Empty title="Package not found or not yours" sub="Organizers can only edit their own packages." action={<Link to="/organizer/packages" className="btn-primary">Back to packages</Link>} />;
  const upload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErrs({ ...errs, image: 'Please choose an image file' });
    if (file.size > 250 * 1024) return setErrs({ ...errs, image: 'Image must be under 250 KB' });
    const r = new FileReader();
    r.onload = () => { setF((x) => ({ ...x, image: r.result })); setErrs({ ...errs, image: '' }); };
    r.readAsDataURL(file);
  };
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.title.trim().length < 5) er.title = 'Title must be at least 5 characters';
    if (!(Number(f.price) >= 1000)) er.price = 'Price must be at least ₹1,000';
    if (!(Number(f.days) >= 1 && Number(f.days) <= 30)) er.days = 'Duration must be 1–30 days';
    if (!(Number(f.seats) >= 1)) er.seats = 'Seats must be at least 1';
    if (!f.types.length) er.types = 'Choose at least one travel type';
    const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!lines(f.includes).length) er.includes = 'List at least one inclusion';
    setErrs(er);
    if (Object.keys(er).length) return;
    const body = { ...f, title: f.title.trim(), days: Number(f.days), price: Number(f.price), seats: Number(f.seats), includes: lines(f.includes), excludes: lines(f.excludes) };
    setSaving(true);
    const ok = await act.savePackage(body, existing ? id : undefined);
    setSaving(false);
    if (ok) nav('/organizer/packages');
  };
  return (
    <>
      <PageHeader title={existing ? 'Edit package' : 'Create package'} sub="New and edited packages go to the admin for approval." />
      <form onSubmit={submit} noValidate className="card grid gap-4 p-6 md:grid-cols-2">
        <div className="md:col-span-2"><Field label="Title" error={errs.title}><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
        <Field label="Destination"><select className="input" value={f.destId} onChange={(e) => setF({ ...f, destId: e.target.value })}>{db.destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Price per person (₹)" error={errs.price}><input type="number" className="input" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
        <Field label="Duration (days)" error={errs.days}><input type="number" className="input" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></Field>
        <Field label="Seats per departure" error={errs.seats}><input type="number" className="input" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} /></Field>
        <div className="md:col-span-2"><p className="mb-1 text-sm font-medium">Travel types</p><div className="flex flex-wrap gap-2">{TYPES.map((t) => <button type="button" key={t} aria-pressed={f.types.includes(t)} onClick={() => setF({ ...f, types: f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t] })} className={`chip ${f.types.includes(t) ? 'chip-on' : ''}`}>{t}</button>)}</div>{errs.types && <p className="mt-1 text-xs text-red-600">{errs.types}</p>}</div>
        <Field label="Included (one per line)" error={errs.includes}><textarea rows={5} className="input" value={f.includes} onChange={(e) => setF({ ...f, includes: e.target.value })} /></Field>
        <Field label="Not included (one per line)"><textarea rows={5} className="input" value={f.excludes} onChange={(e) => setF({ ...f, excludes: e.target.value })} /></Field>
        <div className="md:col-span-2"><Field label="Package image (optional, under 250 KB)" error={errs.image}><input type="file" accept="image/*" onChange={upload} className="input" /></Field>{f.image && <img src={f.image} alt="Preview" className="mt-2 h-24 rounded-xl object-cover" />}</div>
        <div className="flex gap-2 md:col-span-2"><button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : existing ? 'Save changes' : 'Create package'}</button><Link to="/organizer/packages" className="btn-outline">Cancel</Link></div>
      </form>
    </>
  );
}

export function OrganizerBookings() {
  const { act, byId, db } = useApp();
  const { bookings } = useMine();
  const [view, setView] = useState(null);
  const setStatus = (b, status) => act.setBookingStatus(b.id, status);
  const customers = [...new Map(bookings.map((b) => [b.userId, db.users.find((u) => u.id === b.userId)])).values()].filter(Boolean);
  return (
    <>
      <PageHeader title="Booking requests" sub="Accept or reject pending requests." />
      <DataTable rows={bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))} empty="No booking requests yet." columns={[
        { label: 'Ref', key: 'ref' }, { label: 'Package', render: (b) => byId('packages', b.packageId).title },
        { label: 'Traveller', render: (b) => <button className="underline" onClick={() => setView(b)}>{db.users.find((u) => u.id === b.userId)?.name}</button> },
        { label: 'Date', render: (b) => fmtDate(b.travelDate) }, { label: 'Pax', key: 'travellers' }, { label: 'Total', render: (b) => inr(b.total) }, { label: 'Status', render: (b) => <Badge s={b.status} /> },
        { label: 'Actions', render: (b) => b.status === 'pending' ? <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => setStatus(b, 'confirmed')}><Check size={14} /> Accept</button><ConfirmButton title="Reject booking" message={`Reject booking ${b.ref}?`} onConfirm={() => setStatus(b, 'rejected')}><X size={14} /> Reject</ConfirmButton></div> : b.status === 'confirmed' ? <button className="btn-outline btn-sm" onClick={() => setStatus(b, 'completed')}>Mark completed</button> : <span className="text-navy/40">—</span> },
      ]} />
      <h2 className="mb-3 mt-8 text-xl font-semibold">My customers</h2>
      <DataTable rows={customers} pageSize={5} empty="No customers yet." columns={[{ label: 'Name', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Phone', key: 'phone' }, { label: 'City', key: 'city' }, { label: 'Bookings', render: (u) => bookings.filter((b) => b.userId === u.id).length }]} />
      {view && <Modal title="Traveller details" onClose={() => setView(null)}><dl className="space-y-2 text-sm">{[['Booking', view.ref], ['Lead traveller', view.lead?.name], ['Email', view.lead?.email], ['Phone', view.lead?.phone], ['Other travellers', (view.others || []).join(', ') || '—'], ['Travellers', view.travellers]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-navy/10 pb-2"><dt className="text-navy/60">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></Modal>}
    </>
  );
}

export function OrganizerAnalytics() {
  const { byId } = useApp();
  const { bookings } = useMine();
  const paid = bookings.filter((b) => ['confirmed', 'completed'].includes(b.status));
  const rev = groupByMonth(paid, 'createdAt', (b) => b.total).map((x) => ({ month: x.month, revenue: x.value }));
  const trend = groupByMonth(bookings, 'createdAt', () => 1).map((x) => ({ month: x.month, count: x.count }));
  const perf = Object.values(bookings.reduce((a, b) => { const t = byId('packages', b.packageId).title; a[t] = a[t] || { name: t.length > 16 ? t.slice(0, 15) + '…' : t, bookings: 0 }; a[t].bookings += 1; return a; }, {}));
  return (
    <>
      <PageHeader title="Analytics" sub="Revenue, booking trends and package performance (last 6 months)." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4"><h2 className="mb-2 font-semibold">Revenue (₹)</h2><SimpleBar data={rev} xKey="month" yKey="revenue" /></div>
        <div className="card p-4"><h2 className="mb-2 font-semibold">Booking trend</h2><SimpleLine data={trend} /></div>
        <div className="card p-4 lg:col-span-2"><h2 className="mb-2 font-semibold">Package performance (bookings)</h2>{perf.length ? <SimpleBar data={perf} yKey="bookings" color="#0B1F3A" /> : <p className="py-8 text-center text-sm text-navy/60">No bookings yet.</p>}</div>
      </div>
    </>
  );
}
