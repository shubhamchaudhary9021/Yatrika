import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Heart, Clock, MapPin, Check, X as XIcon, Users, Mail, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PackageCard } from '../components/Cards';
import { Img, Empty, Stars, StarInput, Field, Badge } from '../components/ui';
import { departures, fmtDate, inr, buildItinerary } from '../lib/utils';

const SCOPES = ['All', 'Domestic', 'International', 'Adventure', 'Family', 'Honeymoon', 'Weekend'];

export function PackageList() {
  const { db, byId, pkgRating } = useApp();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ q: sp.get('q') || '', scope: sp.get('scope') || 'All', max: Number(sp.get('budget')) || 250000, days: '', dest: '', rating: '', sort: 'popular' });
  const [shown, setShown] = useState(9);
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setShown(9); };
  const list = useMemo(() => {
    const dur = { '1': (d) => d <= 3, '2': (d) => d >= 4 && d <= 5, '3': (d) => d >= 6 && d <= 7, '4': (d) => d >= 8 };
    const r = db.packages.filter((p) => p.status === 'approved').filter((p) => {
      const d = byId('destinations', p.destId);
      const q = f.q.toLowerCase();
      return (!q || (p.title + d.name + d.country).toLowerCase().includes(q))
        && p.price <= f.max
        && (!f.days || dur[f.days](p.days))
        && (!f.dest || p.destId === f.dest)
        && (!f.rating || pkgRating(p).avg >= Number(f.rating))
        && (f.scope === 'All' || (f.scope === 'Domestic' ? d.domestic : f.scope === 'International' ? !d.domestic : p.types.includes(f.scope)));
    });
    const s = { popular: (a, b) => pkgRating(b).avg - pkgRating(a).avg, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, days: (a, b) => a.days - b.days };
    return r.sort(s[f.sort]);
  }, [db, f, byId, pkgRating]);
  const dests = [...new Set(db.packages.filter((p) => p.status === 'approved').map((p) => p.destId))].map((id) => byId('destinations', id));
  const types = ['Adventure', 'Family', 'Honeymoon', 'Weekend', 'Cultural', 'Beach'];
  return (
    <div className="container-x py-10">
      <h1 className="text-4xl font-semibold">Travel packages</h1>
      <p className="mt-1 text-navy/70">Domestic and international journeys from verified organizers.</p>
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Package type">
        {SCOPES.map((s) => <button key={s} role="tab" aria-selected={f.scope === s} onClick={() => set('scope', s)} className={`chip ${f.scope === s ? 'chip-on' : ''}`}>{s}</button>)}
      </div>
      <div className="card mt-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input className="input lg:col-span-2" placeholder="Search packages or places" aria-label="Search" value={f.q} onChange={(e) => set('q', e.target.value)} />
        <select className="input" aria-label="Destination" value={f.dest} onChange={(e) => set('dest', e.target.value)}><option value="">All destinations</option>{dests.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select className="input" aria-label="Duration" value={f.days} onChange={(e) => set('days', e.target.value)}><option value="">Any duration</option><option value="1">Up to 3 days</option><option value="2">4–5 days</option><option value="3">6–7 days</option><option value="4">8+ days</option></select>
        <select className="input" aria-label="Minimum rating" value={f.rating} onChange={(e) => set('rating', e.target.value)}><option value="">Any rating</option><option value="4">4.0 and above</option><option value="4.5">4.5 and above</option></select>
        <select className="input" aria-label="Sort" value={f.sort} onChange={(e) => set('sort', e.target.value)}><option value="popular">Top rated</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="days">Shortest first</option></select>
        <label className="sm:col-span-2 lg:col-span-3 text-sm">Max price: <b>{inr(f.max)}</b><input type="range" min="10000" max="250000" step="5000" value={f.max} onChange={(e) => set('max', Number(e.target.value))} className="mt-1 w-full accent-brand" aria-label="Maximum price" /></label>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3"><span className="text-sm">Travel type:</span>{types.map((t) => <button key={t} onClick={() => set('scope', f.scope === t ? 'All' : t)} className={`chip py-1 text-xs ${f.scope === t ? 'chip-on' : ''}`}>{t}</button>)}</div>
      </div>
      <p className="mt-4 text-sm text-navy/60">{list.length} package{list.length !== 1 && 's'} found</p>
      {list.length ? (
        <>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0, shown).map((p) => <PackageCard key={p.id} p={p} />)}</div>
          {shown < list.length && <div className="mt-8 text-center"><button className="btn-outline" onClick={() => setShown(shown + 9)}>Load more</button></div>}
        </>
      ) : <div className="mt-4"><Empty title="No packages match" sub="Try raising the maximum price or clearing filters." action={<button className="btn-outline" onClick={() => setF({ q: '', scope: 'All', max: 250000, days: '', dest: '', rating: '', sort: 'popular' })}>Reset filters</button>} /></div>}
    </div>
  );
}

function Reviews({ pkg }) {
  const { db, act, user, pkgRating } = useApp();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const shown = db.reviews.filter((r) => r.packageId === pkg.id && (r.status === 'approved' || r.userId === user?.id) && r.status !== 'hidden');
  const { avg, count } = pkgRating(pkg);
  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setErr('Please choose a star rating');
    if (text.trim().length < 10) return setErr('Write at least 10 characters');
    const ok = await act.submitReview({ packageId: pkg.id, rating, comment: text.trim() });
    if (ok) { setRating(0); setText(''); setErr(''); }
  };
  return (
    <section>
      <div className="flex items-center gap-3"><h2 className="text-2xl font-semibold">Reviews</h2><Stars value={avg} /><span className="text-sm text-navy/60">{avg} ({count} approved)</span></div>
      <div className="mt-4 space-y-3">
        {shown.length ? shown.map((r) => {
          const u = db.users.find((x) => x.id === r.userId);
          return <div key={r.id} className="card p-4"><div className="flex items-center justify-between"><p className="font-semibold">{u?.name || 'Traveller'}</p>{r.status === 'pending' && <Badge s="pending">Pending moderation</Badge>}</div><Stars value={r.rating} /><p className="mt-1 text-sm text-navy/80">{r.comment}</p><p className="mt-1 text-xs text-navy/50">{fmtDate(r.date)}</p></div>;
        }) : <Empty title="No reviews yet" sub="Be the first to review this package." />}
      </div>
      {user?.role === 'traveller' ? (
        <form onSubmit={submit} className="card mt-5 space-y-3 p-5" noValidate>
          <h3 className="font-semibold">Write a review</h3>
          <p className="text-xs text-navy/60">Open to travellers who have completed a trip on this package. Reviews appear after moderation.</p>
          <StarInput value={rating} onChange={setRating} />
          <textarea className="input" rows={3} placeholder="Share your experience" aria-label="Your review" value={text} onChange={(e) => setText(e.target.value)} />
          {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
          <button className="btn-primary btn-sm">Submit review</button>
        </form>
      ) : !user && <p className="mt-4 text-sm"><Link className="font-semibold text-brand-dark" to="/login">Log in</Link> as a traveller to write a review.</p>}
    </section>
  );
}

export function PackageDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { db, byId, user, seatsLeft, loadAvailability, isSaved, toggleSaved, pkgRating } = useApp();
  const p = byId('packages', id);
  useEffect(() => { if (p) loadAvailability(p.id); }, [id, !!p]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || (p.status !== 'approved' && user?.id !== p.organizerId && user?.role !== 'admin')) return <div className="container-x py-20"><Empty title="Package not found" action={<Link to="/packages" className="btn-primary">Browse packages</Link>} /></div>;
  const d = byId('destinations', p.destId);
  const org = byId('users', p.organizerId);
  const saved = isSaved('package', p.id);
  const itin = buildItinerary(d, p.days);
  const { avg } = pkgRating(p);
  const dates = departures(6);
  return (
    <div className="container-x py-10">
      {p.status !== 'approved' && <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">This package is <b>{p.status}</b> and not visible to travellers yet.</div>}
      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <Img src={p.image} seed={d.id + '-pkg'} alt={p.title} w={1000} h={640} className="h-72 w-full rounded-3xl md:h-96" />
        <div className="hidden grid-rows-2 gap-3 md:grid">{[1, 2].map((i) => <Img key={i} seed={`${d.id}-pkg-${i}`} alt={`${p.title} photo ${i}`} w={500} h={300} className="h-full w-full rounded-3xl" />)}</div>
      </div>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-10">
          <header>
            <div className="flex flex-wrap gap-2">{p.types.map((t) => <span key={t} className="chip py-0.5 text-xs">{t}</span>)}</div>
            <h1 className="mt-3 text-4xl font-semibold">{p.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-4 text-navy/70"><Link to={`/destinations/${d.id}`} className="flex items-center gap-1 hover:text-brand-dark"><MapPin size={16} />{d.name}, {d.country}</Link><span className="flex items-center gap-1"><Clock size={16} />{p.days} days / {p.days - 1} nights</span><span className="flex items-center gap-1"><Stars value={avg} /> {avg}</span></p>
            <p className="mt-4 text-navy/80">A {p.days}-day {p.types[0].toLowerCase()} journey through {d.name}. {d.desc}</p>
          </header>
          <section className="grid gap-6 md:grid-cols-2">
            <div className="card p-5"><h2 className="mb-3 text-xl font-semibold">Included</h2><ul className="space-y-2 text-sm">{p.includes.map((i) => <li key={i} className="flex gap-2"><Check size={16} className="mt-0.5 text-emerald-600" />{i}</li>)}</ul></div>
            <div className="card p-5"><h2 className="mb-3 text-xl font-semibold">Not included</h2><ul className="space-y-2 text-sm">{p.excludes.map((i) => <li key={i} className="flex gap-2"><XIcon size={16} className="mt-0.5 text-red-500" />{i}</li>)}</ul></div>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Daily itinerary</h2>
            <ol className="mt-4 space-y-3 border-l-2 border-brand/30 pl-5">
              {itin.map((day) => (
                <li key={day.day} className="relative"><span className="absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full bg-brand text-xs font-bold text-white">{day.day}</span>
                  <p className="font-semibold">{day.title}</p><p className="text-sm text-navy/70">{[...day.morning, ...day.afternoon, ...day.evening].join(' · ')}</p></li>
              ))}
            </ol>
          </section>
          <section className="card flex items-center gap-4 p-5">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-navy text-xl font-bold text-white">{org?.name[0]}</span>
            <div className="text-sm"><p className="text-xs uppercase tracking-wide text-navy/50">Organizer</p><p className="text-lg font-semibold">{org?.name}</p><p className="flex flex-wrap gap-x-4 text-navy/70"><span className="flex items-center gap-1"><Mail size={14} />{org?.email}</span><span className="flex items-center gap-1"><Phone size={14} />{org?.phone}</span></p></div>
          </section>
          <Reviews pkg={p} />
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <p className="text-sm text-navy/60">Starting from</p>
            <p className="text-3xl font-semibold">{inr(p.price)}<span className="text-sm font-normal text-navy/60"> /person</span></p>
            <h3 className="mt-4 text-sm font-semibold">Availability</h3>
            <ul className="mt-2 space-y-1.5 text-sm">{dates.map((dt) => { const left = seatsLeft(p, dt); return <li key={dt} className="flex justify-between"><span>{fmtDate(dt)}</span><span className={left === null ? 'text-navy/50' : left === 0 ? 'font-semibold text-red-600' : left <= 3 ? 'font-semibold text-amber-600' : 'text-emerald-700'}>{left === null ? 'Checking…' : left === 0 ? 'Sold out' : `${left} seats left`}</span></li>; })}</ul>
            <button disabled={p.status !== 'approved'} onClick={() => (user ? nav(`/book/${p.id}`) : nav('/login', { state: { from: `/book/${p.id}` } }))} className="btn-primary mt-5 w-full"><Users size={16} /> Book this package</button>
            <button onClick={() => toggleSaved('package', p.id)} className="btn-outline mt-2 w-full"><Heart size={16} className={saved ? 'fill-red-500 text-red-500' : ''} /> {saved ? 'Saved' : 'Save package'}</button>
            <p className="mt-3 text-xs text-navy/60">Demo booking: payment is simulated and no money is charged.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
