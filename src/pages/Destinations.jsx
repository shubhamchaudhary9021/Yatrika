import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, Heart, MapPin, CalendarDays, Wallet, Lightbulb, Compass } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DestinationCard, PackageCard } from '../components/Cards';
import { Img, Empty, Stars } from '../components/ui';
import { inr } from '../lib/utils';

const tier = (d) => (d.perDay <= 4000 ? 'Budget' : d.perDay <= 10000 ? 'Mid-range' : 'Premium');

export function DestinationList() {
  const { db } = useApp();
  const [f, setF] = useState({ q: '', country: '', cat: '', budget: '', sort: 'popular' });
  const [shown, setShown] = useState(9);
  const countries = [...new Set(db.destinations.map((d) => d.country))].sort();
  const cats = [...new Set(db.destinations.map((d) => d.category))].sort();
  const list = useMemo(() => {
    let r = db.destinations.filter((d) => (!f.q || (d.name + d.country).toLowerCase().includes(f.q.toLowerCase())) && (!f.country || d.country === f.country) && (!f.cat || d.category === f.cat) && (!f.budget || tier(d) === f.budget));
    const sorters = { popular: (a, b) => b.rating - a.rating, low: (a, b) => a.perDay - b.perDay, high: (a, b) => b.perDay - a.perDay, name: (a, b) => a.name.localeCompare(b.name) };
    return r.sort(sorters[f.sort]);
  }, [db.destinations, f]);
  const up = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setShown(9); };
  return (
    <div className="container-x py-10">
      <h1 className="text-4xl font-semibold">Destinations</h1>
      <p className="mt-1 text-navy/70">{db.destinations.length} places to explore, across India and the world.</p>
      <div className="card mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative sm:col-span-2 lg:col-span-1"><Search size={16} className="absolute left-3 top-3.5 text-navy/40" /><input className="input pl-9" placeholder="Search destinations" aria-label="Search destinations" value={f.q} onChange={up('q')} /></label>
        <select className="input" aria-label="Country" value={f.country} onChange={up('country')}><option value="">All countries</option>{countries.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" aria-label="Category" value={f.cat} onChange={up('cat')}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" aria-label="Budget" value={f.budget} onChange={up('budget')}><option value="">Any budget</option><option>Budget</option><option>Mid-range</option><option>Premium</option></select>
        <select className="input" aria-label="Sort" value={f.sort} onChange={up('sort')}><option value="popular">Top rated</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name A–Z</option></select>
      </div>
      <p className="mt-4 text-sm text-navy/60">{list.length} result{list.length !== 1 && 's'}</p>
      {list.length ? (
        <>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0, shown).map((d) => <DestinationCard key={d.id} d={d} />)}</div>
          {shown < list.length && <div className="mt-8 text-center"><button className="btn-outline" onClick={() => setShown(shown + 9)}>Load more</button></div>}
        </>
      ) : <div className="mt-4"><Empty title="No destinations match your filters" sub="Try clearing a filter or searching a different name." action={<button className="btn-outline" onClick={() => setF({ q: '', country: '', cat: '', budget: '', sort: 'popular' })}>Clear filters</button>} /></div>}
    </div>
  );
}

export function DestinationDetail() {
  const { id } = useParams();
  const { db, isSaved, toggleSaved } = useApp();
  const d = db.destinations.find((x) => x.id === id);
  if (!d) return <div className="container-x py-20"><Empty title="Destination not found" action={<Link to="/destinations" className="btn-primary">Browse destinations</Link>} /></div>;
  const related = db.packages.filter((p) => p.destId === d.id && p.status === 'approved');
  const saved = isSaved('destination', d.id);
  return (
    <div>
      <div className="relative h-[46vh] min-h-[320px] bg-navy">
        <Img seed={d.id} alt={d.name} w={1600} h={800} className="h-full w-full opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent" />
        <div className="container-x absolute inset-x-0 bottom-8 text-white">
          <p className="text-sm text-white/80">{d.category} · {d.country}</p>
          <h1 className="text-5xl font-semibold">{d.name}</h1>
          <p className="mt-2 flex items-center gap-2"><Stars value={d.rating} /> {d.rating}</p>
        </div>
      </div>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <section><h2 className="text-2xl font-semibold">Overview</h2><p className="mt-2 text-navy/80">{d.desc}</p></section>
          <section><h2 className="text-2xl font-semibold">Gallery</h2><div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">{[1, 2, 3, 4].map((i) => <Img key={i} seed={`${d.id}-g${i}`} alt={`${d.name} photo ${i}`} w={500} h={400} className="h-32 w-full rounded-2xl sm:h-40" />)}</div></section>
          <section className="grid gap-6 md:grid-cols-2">
            <div><h2 className="text-2xl font-semibold">Popular attractions</h2><ul className="mt-3 space-y-2">{d.attractions.map((a) => <li key={a} className="flex items-center gap-2"><MapPin size={16} className="text-brand" />{a}</li>)}</ul></div>
            <div><h2 className="text-2xl font-semibold">Recommended activities</h2><ul className="mt-3 space-y-2">{d.activities.map((a) => <li key={a} className="flex items-center gap-2"><Compass size={16} className="text-brand" />{a}</li>)}</ul></div>
          </section>
          <section><h2 className="text-2xl font-semibold">Travel tips</h2><ul className="mt-3 space-y-2">{d.tips.map((t) => <li key={t} className="flex items-start gap-2"><Lightbulb size={16} className="mt-1 text-amber-500" />{t}</li>)}</ul></section>
          <section>
            <h2 className="text-2xl font-semibold">Related packages</h2>
            {related.length ? <div className="mt-4 grid gap-5 sm:grid-cols-2">{related.map((p) => <PackageCard key={p.id} p={p} />)}</div> : <div className="mt-3"><Empty title="No packages for this destination yet" sub="Use the trip planner to build your own itinerary." action={<Link to={`/planner?dest=${d.id}`} className="btn-primary">Plan a trip</Link>} /></div>}
          </section>
        </div>
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="card space-y-3 p-5 text-sm">
            <p className="flex items-center gap-2"><CalendarDays size={16} className="text-brand" /><span><b>Best time:</b> {d.best}</span></p>
            <p className="flex items-center gap-2"><Wallet size={16} className="text-brand" /><span><b>Estimated budget:</b> ~{inr(d.perDay)} per person / day ({tier(d)})</span></p>
            <p className="text-navy/60">A 5-day trip for 2 is roughly {inr(d.perDay * 5 * 2)} excluding flights.</p>
            <button onClick={() => toggleSaved('destination', d.id)} className="btn-outline w-full"><Heart size={16} className={saved ? 'fill-red-500 text-red-500' : ''} /> {saved ? 'Saved' : 'Save destination'}</button>
            <Link to={`/planner?dest=${d.id}`} className="btn-primary w-full">Plan a trip here</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
