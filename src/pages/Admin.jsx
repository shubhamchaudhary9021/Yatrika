import { useState } from 'react';
import { Users, Package, Ticket, IndianRupee, Plane, Download, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryPie, SimpleBar } from '../components/charts';
import { Badge, ConfirmButton, DataTable, Field, Modal, PageHeader, StatCard, Stars } from '../components/ui';
import { downloadCSV, fmtDate, groupByMonth, inr } from '../lib/utils';

const paidStatuses = ['confirmed', 'completed'];

export function AdminOverview() {
  const { db } = useApp();
  const revenue = db.bookings.filter((b) => paidStatuses.includes(b.status)).reduce((a, b) => a + b.total, 0);
  const statusData = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => ({ name: s, value: db.bookings.filter((b) => b.status === s).length }));
  const rev = groupByMonth(db.bookings.filter((b) => paidStatuses.includes(b.status)), 'createdAt', (b) => b.total).map((x) => ({ month: x.month, revenue: x.value }));
  const pendingTasks = [[db.packages.filter((p) => p.status === 'pending').length, 'packages awaiting approval'], [db.users.filter((u) => u.role === 'organizer' && u.status === 'pending').length, 'organizers awaiting approval'], [db.reviews.filter((r) => r.status === 'pending').length, 'reviews to moderate']];
  return (
    <>
      <PageHeader title="Platform overview" sub="Live statistics from the database." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Users} label="Registered users" value={db.users.filter((u) => u.role === 'traveller').length} />
        <StatCard icon={Plane} label="Organizers" value={db.users.filter((u) => u.role === 'organizer').length} />
        <StatCard icon={Package} label="Packages" value={db.packages.length} />
        <StatCard icon={Ticket} label="Bookings" value={db.bookings.length} />
        <StatCard icon={IndianRupee} label="Platform revenue" value={inr(revenue)} />
      </div>
      <div className="mt-4 flex flex-wrap gap-3">{pendingTasks.map(([n, t]) => <span key={t} className={`chip ${n ? 'border-amber-400 bg-amber-50' : ''}`}><b>{n}</b> {t}</span>)}</div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-4"><h2 className="mb-2 font-semibold">Bookings by status</h2><CategoryPie data={statusData} /></div>
        <div className="card p-4"><h2 className="mb-2 font-semibold">Revenue by month (₹)</h2><SimpleBar data={rev} xKey="month" yKey="revenue" /></div>
      </div>
    </>
  );
}

export function AdminUsers() {
  const { db, act, user: me } = useApp();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const rows = db.users.filter((u) => u.role !== 'organizer' && (!role || u.role === role) && (!q || (u.name + u.email).toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHeader title="Users" sub="Travellers and administrators" />
      <div className="mb-4 flex flex-wrap gap-3"><input className="input max-w-xs" placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} /><select className="input max-w-[180px]" aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="traveller">Travellers</option><option value="admin">Admins</option></select></div>
      <DataTable rows={rows} columns={[
        { label: 'Name', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Role', key: 'role' }, { label: 'City', render: (u) => u.city || '—' }, { label: 'Joined', render: (u) => fmtDate(u.joined) }, { label: 'Status', render: (u) => <Badge s={u.status} /> },
        { label: 'Actions', render: (u) => u.id === me.id ? <span className="text-xs text-navy/40">You</span> : <div className="flex gap-2"><button className="btn-outline btn-sm" onClick={() => act.setUserStatus(u.id, u.status === 'suspended' ? 'active' : 'suspended', u.status === 'suspended' ? 'User reactivated' : 'User suspended')}>{u.status === 'suspended' ? 'Activate' : 'Suspend'}</button><ConfirmButton message={`Permanently delete ${u.name}?`} onConfirm={() => act.deleteUser(u.id)}><Trash2 size={14} /></ConfirmButton></div> },
      ]} />
    </>
  );
}

export function AdminOrganizers() {
  const { db, act } = useApp();
  const rows = db.users.filter((u) => u.role === 'organizer');
  const setS = (u, status) => act.setUserStatus(u.id, status, `Organizer ${status}`);
  return (
    <>
      <PageHeader title="Organizers" sub="Approve new organizers before they can publish." />
      <DataTable rows={rows} columns={[
        { label: 'Organizer', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'City', render: (u) => u.city || '—' }, { label: 'Packages', render: (u) => db.packages.filter((p) => p.organizerId === u.id).length }, { label: 'Status', render: (u) => <Badge s={u.status} /> },
        { label: 'Actions', render: (u) => <div className="flex gap-2">{u.status !== 'active' && <button className="btn-primary btn-sm" onClick={() => setS(u, 'active')}><Check size={14} /> Approve</button>}{u.status !== 'suspended' && <ConfirmButton title="Suspend organizer" message={`Suspend ${u.name}?`} onConfirm={() => setS(u, 'suspended')}><X size={14} /> Suspend</ConfirmButton>}</div> },
      ]} />
    </>
  );
}

export function AdminPackages() {
  const { db, act, byId } = useApp();
  const setS = (p, status) => act.setPackageStatus(p.id, status);
  return (
    <>
      <PageHeader title="Packages" sub="Approve or reject organizer packages." />
      <DataTable rows={db.packages.slice().sort((a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1))} columns={[
        { label: 'Package', key: 'title' }, { label: 'Organizer', render: (p) => byId('users', p.organizerId)?.name }, { label: 'Destination', render: (p) => byId('destinations', p.destId)?.name }, { label: 'Price', render: (p) => inr(p.price) }, { label: 'Status', render: (p) => <Badge s={p.status} /> },
        { label: 'Actions', render: (p) => <div className="flex gap-2">{p.status !== 'approved' && <button className="btn-primary btn-sm" onClick={() => setS(p, 'approved')}>Approve</button>}{p.status !== 'rejected' && <ConfirmButton title="Reject package" message={`Reject "${p.title}"?`} onConfirm={() => setS(p, 'rejected')}>Reject</ConfirmButton>}</div> },
      ]} />
    </>
  );
}

export function AdminBookings() {
  const { db, act, byId } = useApp();
  const [st, setSt] = useState('');
  const rows = db.bookings.filter((b) => !st || b.status === st).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <PageHeader title="All bookings" action={<select className="input w-44" aria-label="Filter status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => <option key={s}>{s}</option>)}</select>} />
      <DataTable rows={rows} columns={[
        { label: 'Ref', key: 'ref' }, { label: 'Traveller', render: (b) => byId('users', b.userId)?.name }, { label: 'Package', render: (b) => byId('packages', b.packageId)?.title }, { label: 'Date', render: (b) => fmtDate(b.travelDate) }, { label: 'Total', render: (b) => inr(b.total) }, { label: 'Status', render: (b) => <Badge s={b.status} /> },
        { label: 'Change status', render: (b) => <select className="input py-1 text-xs" aria-label={`Status for ${b.ref}`} value={b.status} onChange={(e) => act.setBookingStatus(b.id, e.target.value, 'Booking status updated')}>{['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map((s) => <option key={s}>{s}</option>)}</select> },
      ]} />
    </>
  );
}

function DestModal({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial ? { ...initial, attractions: initial.attractions.join(', '), activities: initial.activities.join(', '), tips: initial.tips.join(' | ') } : { name: '', country: 'India', category: 'Beach', perDay: '', best: '', rating: 4.5, desc: '', attractions: '', activities: '', tips: '' });
  const [errs, setErrs] = useState({});
  const list = (s, sep) => s.split(sep).map((x) => x.trim()).filter(Boolean);
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Name is required';
    if (!f.country.trim()) er.country = 'Country is required';
    if (!(Number(f.perDay) > 0)) er.perDay = 'Enter a daily budget';
    if (f.desc.trim().length < 20) er.desc = 'Description needs 20+ characters';
    if (list(f.attractions, ',').length < 1) er.attractions = 'Add at least one attraction';
    setErrs(er);
    if (Object.keys(er).length) return;
    const attractions = list(f.attractions, ','), activities = list(f.activities, ',');
    onSave({ ...f, name: f.name.trim(), country: f.country.trim(), perDay: Number(f.perDay), rating: Number(f.rating), attractions, activities: activities.length ? activities : attractions, tips: list(f.tips, '|'), domestic: f.country.trim().toLowerCase() === 'india' });
  };
  return (
    <Modal wide title={initial ? 'Edit destination' : 'Add destination'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
        <Field label="Name" error={errs.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Country" error={errs.country}><input className="input" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
        <Field label="Category"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{['Beach', 'Heritage', 'Adventure', 'Nature', 'City', 'Romance', 'Culture', 'Spiritual'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Budget per person/day (₹)" error={errs.perDay}><input type="number" className="input" value={f.perDay} onChange={(e) => setF({ ...f, perDay: e.target.value })} /></Field>
        <Field label="Best time to visit"><input className="input" value={f.best} onChange={(e) => setF({ ...f, best: e.target.value })} /></Field>
        <Field label="Rating (1–5)"><input type="number" step="0.1" min="1" max="5" className="input" value={f.rating} onChange={(e) => setF({ ...f, rating: e.target.value })} /></Field>
        <div className="md:col-span-2"><Field label="Description" error={errs.desc}><textarea rows={2} className="input" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></Field></div>
        <Field label="Attractions (comma separated)" error={errs.attractions}><input className="input" value={f.attractions} onChange={(e) => setF({ ...f, attractions: e.target.value })} /></Field>
        <Field label="Activities (comma separated)"><input className="input" value={f.activities} onChange={(e) => setF({ ...f, activities: e.target.value })} /></Field>
        <div className="md:col-span-2"><Field label="Tips (separate with |)"><input className="input" value={f.tips} onChange={(e) => setF({ ...f, tips: e.target.value })} /></Field></div>
        <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary">Save destination</button></div>
      </form>
    </Modal>
  );
}

export function AdminDestinations() {
  const { db, act } = useApp();
  const [modal, setModal] = useState(null);
  const save = async (v) => {
    const ok = await act.saveDestination(v, modal === 'new' ? undefined : modal.id);
    if (ok) setModal(null);
  };
  const inUse = (d) => db.packages.some((p) => p.destId === d.id);
  return (
    <>
      <PageHeader title="Destinations" sub={`${db.destinations.length} destinations`} action={<button className="btn-primary" onClick={() => setModal('new')}><Plus size={16} /> Add destination</button>} />
      <DataTable pageSize={10} rows={db.destinations} columns={[
        { label: 'Name', key: 'name' }, { label: 'Country', key: 'country' }, { label: 'Category', key: 'category' }, { label: '₹/day', render: (d) => inr(d.perDay) }, { label: 'Rating', render: (d) => <Stars value={d.rating} /> },
        { label: 'Actions', render: (d) => <div className="flex gap-2"><button className="btn-outline btn-sm" aria-label={`Edit ${d.name}`} onClick={() => setModal(d)}><Pencil size={14} /></button>{inUse(d) ? <span className="self-center text-xs text-navy/50">In use</span> : <ConfirmButton message={`Delete ${d.name}?`} onConfirm={() => act.deleteDestination(d.id)}><Trash2 size={14} /></ConfirmButton>}</div> },
      ]} />
      {modal && <DestModal initial={modal === 'new' ? null : modal} onSave={save} onClose={() => setModal(null)} />}
    </>
  );
}

export function AdminReviews() {
  const { db, act, byId } = useApp();
  const setS = (r, status) => act.moderateReview(r.id, status);
  return (
    <>
      <PageHeader title="Review moderation" sub="Approve, hide or delete traveller reviews." />
      <DataTable rows={db.reviews.slice().sort((a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1))} columns={[
        { label: 'Package', render: (r) => byId('packages', r.packageId)?.title }, { label: 'Traveller', render: (r) => byId('users', r.userId)?.name }, { label: 'Rating', render: (r) => <Stars value={r.rating} /> }, { label: 'Comment', render: (r) => <span className="line-clamp-2 max-w-xs">{r.comment}</span> }, { label: 'Status', render: (r) => <Badge s={r.status} /> },
        { label: 'Actions', render: (r) => <div className="flex gap-2">{r.status !== 'approved' && <button className="btn-primary btn-sm" onClick={() => setS(r, 'approved')}>Approve</button>}{r.status !== 'hidden' && <button className="btn-outline btn-sm" onClick={() => setS(r, 'hidden')}>Hide</button>}<ConfirmButton message="Delete this review permanently?" onConfirm={() => act.deleteReview(r.id)}><Trash2 size={14} /></ConfirmButton></div> },
      ]} />
    </>
  );
}

export function AdminReports() {
  const { db, byId } = useApp();
  const paid = db.bookings.filter((b) => paidStatuses.includes(b.status));
  const byDest = Object.values(paid.reduce((a, b) => { const n = byId('destinations', byId('packages', b.packageId).destId).name; a[n] = a[n] || { name: n, revenue: 0 }; a[n].revenue += b.total; return a; }, {})).sort((a, b) => b.revenue - a.revenue);
  const cancelled = db.bookings.filter((b) => b.status === 'cancelled').length;
  const csv = () => downloadCSV('yatrika-bookings.csv', db.bookings.map((b) => ({ reference: b.ref, traveller: byId('users', b.userId)?.name, package: byId('packages', b.packageId)?.title, travel_date: b.travelDate, travellers: b.travellers, total_inr: b.total, status: b.status })));
  const activity = [...db.bookings.map((b) => ({ d: b.createdAt, t: `Booking ${b.ref} (${b.status})` })), ...db.reviews.map((r) => ({ d: r.date, t: `Review on ${byId('packages', r.packageId)?.title} (${r.status})` })), ...db.users.map((u) => ({ d: u.joined, t: `${u.name} joined as ${u.role}` }))].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 8);
  return (
    <>
      <PageHeader title="Reports" sub="Revenue and platform activity" action={<button className="btn-dark" onClick={csv}><Download size={16} /> Export bookings CSV</button>} />
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Gross revenue" value={inr(paid.reduce((a, b) => a + b.total, 0))} /><StatCard label="Average booking value" value={inr(paid.length ? paid.reduce((a, b) => a + b.total, 0) / paid.length : 0)} /><StatCard label="Cancellation rate" value={`${db.bookings.length ? Math.round((cancelled / db.bookings.length) * 100) : 0}%`} /></div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-4"><h2 className="mb-2 font-semibold">Revenue by destination (₹)</h2>{byDest.length ? <SimpleBar data={byDest} yKey="revenue" /> : <p className="py-8 text-center text-sm text-navy/60">No revenue yet.</p>}</div>
        <div className="card p-4"><h2 className="mb-3 font-semibold">Recent platform activity</h2><ul className="space-y-2 text-sm">{activity.map((a, i) => <li key={i} className="flex justify-between gap-3"><span>{a.t}</span><span className="shrink-0 text-navy/50">{fmtDate(a.d)}</span></li>)}</ul></div>
      </div>
    </>
  );
}
