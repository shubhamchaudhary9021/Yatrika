import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Calendar, Users, Wallet, ShieldCheck, Tag, Headphones, Sparkles, ArrowRight, Quote } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DestinationCard, PackageCard } from '../components/Cards';
import { Img } from '../components/ui';
import { emailOk } from '../lib/utils';

function Hero() {
  const { db } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ q: '', date: '', n: '2', budget: '' });
  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (f.q.trim()) p.set('q', f.q.trim());
    if (f.budget) p.set('budget', f.budget);
    nav(`/packages?${p.toString()}`);
  };
  return (
    <section className="relative isolate overflow-hidden bg-navy text-white">
      <Img seed="yatrika-hero" alt="Mountain landscape at sunrise" w={1600} h={900} className="absolute inset-0 -z-10 h-full w-full opacity-45" />
      <div className="container-x py-20 sm:py-28">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm backdrop-blur"><Sparkles size={14} /> Plan. Book. Go.</p>
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight sm:text-6xl">Your Next Journey Starts Here.</h1>
        <p className="mt-5 max-w-xl text-lg text-white/80">Discover destinations, build day-by-day itineraries, track your budget and book trusted travel packages.</p>
        <form onSubmit={submit} className="mt-10 grid gap-3 rounded-3xl bg-white p-4 text-navy shadow-2xl sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.8fr_1fr_auto]" role="search" aria-label="Search packages">
          <label className="flex items-center gap-2 rounded-xl border border-navy/15 px-3"><MapPin size={18} className="text-brand" /><input list="dest-list" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Where to?" aria-label="Destination" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
          <datalist id="dest-list">{db.destinations.map((d) => <option key={d.id} value={d.name} />)}</datalist>
          <label className="flex items-center gap-2 rounded-xl border border-navy/15 px-3"><Calendar size={18} className="text-brand" /><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Travel date" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
          <label className="flex items-center gap-2 rounded-xl border border-navy/15 px-3"><Users size={18} className="text-brand" /><select value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} aria-label="Travellers" className="w-full bg-transparent py-3 text-sm outline-none">{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} traveller{n > 1 ? 's' : ''}</option>)}</select></label>
          <label className="flex items-center gap-2 rounded-xl border border-navy/15 px-3"><Wallet size={18} className="text-brand" /><select value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} aria-label="Budget" className="w-full bg-transparent py-3 text-sm outline-none"><option value="">Any budget</option><option value="20000">Up to ₹20,000</option><option value="50000">Up to ₹50,000</option><option value="100000">Up to ₹1,00,000</option></select></label>
          <button className="btn-primary px-7"><Search size={18} /> Search</button>
        </form>
      </div>
    </section>
  );
}

const WHY = [[ShieldCheck, 'Verified organizers', 'Every organizer and package is reviewed by our admin team before it goes live.'], [Tag, 'Transparent pricing', 'See per-person prices, taxes and inclusions before you book.'], [Sparkles, 'Smart planning tools', 'Itinerary builder, budget tracker and travel assistant in one place.'], [Headphones, 'Human support', 'Reach our team any time through the contact page.']];
const STEPS = ['Discover a destination', 'Pick a package or plan your own trip', 'Book with a simulated payment', 'Travel, track expenses and review'];
const TESTI = [['Priya K.', 'Planning the Kerala trip took minutes, and the budget tracker kept us honest.'], ['Arjun S.', 'Loved comparing packages side by side. The itinerary view is excellent.'], ['Neha & Sameer', 'Our honeymoon booking was smooth and the organizer replied fast.']];

export default function Home() {
  const { db, act } = useApp();
  const [mail, setMail] = useState('');
  const [err, setErr] = useState('');
  const dests = db.destinations;
  const featured = (dests.some((d) => d.featured) ? dests.filter((d) => d.featured) : dests.slice().sort((a, b) => b.rating - a.rating)).slice(0, 5);
  const packages = db.packages.filter((p) => p.status === 'approved').slice().sort((a, b) => b.baseRating - a.baseRating).slice(0, 3);
  const trending = dests.slice().sort((a, b) => b.rating - a.rating).slice(0, 8);
  const sub = async (e) => { e.preventDefault(); if (!emailOk(mail)) return setErr('Enter a valid email address'); setErr(''); if (await act.sendContact({ name: 'Newsletter subscriber', email: mail.trim(), subject: 'Newsletter subscription', message: 'Please add this email address to the Yatrika newsletter.' }, 'Thanks for subscribing!')) setMail(''); };
  return (
    <>
      <Hero />
      <section className="container-x py-16">
        <div className="mb-8 flex items-end justify-between"><div><h2 className="text-3xl font-semibold">Featured destinations</h2><p className="mt-1 text-navy/70">Hand-picked places travellers love.</p></div><Link to="/destinations" className="hidden items-center gap-1 text-sm font-semibold text-brand-dark sm:flex">View all <ArrowRight size={16} /></Link></div>
        <div className="grid auto-rows-[200px] gap-4 md:grid-cols-4">
          {featured.map((d, i) => (
            <Link key={d.id} to={`/destinations/${d.id}`} className={`group relative overflow-hidden rounded-3xl ${i === 0 ? 'md:col-span-2 md:row-span-2' : ''} ${i === 3 ? 'md:col-span-2' : ''}`}>
              <Img seed={d.id} alt={d.name} w={900} h={700} className="h-full w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-transparent" />
              <div className="absolute bottom-4 left-4 text-white"><p className="font-display text-2xl font-semibold">{d.name}</p><p className="text-sm text-white/80">{d.country} · {d.category}</p></div>
            </Link>
          ))}
        </div>
      </section>
      <section className="bg-sand/60 py-16">
        <div className="container-x">
          <div className="mb-8 flex items-end justify-between"><div><h2 className="text-3xl font-semibold">Popular travel packages</h2><p className="mt-1 text-navy/70">Top-rated journeys, ready to book.</p></div><Link to="/packages" className="hidden items-center gap-1 text-sm font-semibold text-brand-dark sm:flex">All packages <ArrowRight size={16} /></Link></div>
          <div className="grid gap-6 md:grid-cols-3">{packages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
        </div>
      </section>
      <section className="container-x py-16">
        <h2 className="text-3xl font-semibold">Trending destinations</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{trending.slice(0, 4).map((d) => <DestinationCard key={d.id} d={d} />)}</div>
        <div className="mt-6 flex flex-wrap gap-2">{trending.slice(4).map((d) => <Link key={d.id} to={`/destinations/${d.id}`} className="chip">{d.name} · {d.rating}</Link>)}</div>
      </section>
      <section className="bg-navy py-16 text-white">
        <div className="container-x">
          <h2 className="text-3xl font-semibold">Why choose Yatrika?</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{WHY.map(([I, t, d]) => <div key={t}><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/20 text-brand"><I size={22} /></span><h3 className="mt-4 text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-white/70">{d}</p></div>)}</div>
        </div>
      </section>
      <section className="container-x py-16">
        <h2 className="text-3xl font-semibold">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">{STEPS.map((s, i) => <li key={s} className="card p-5"><span className="font-display text-4xl text-brand">0{i + 1}</span><p className="mt-2 font-medium">{s}</p></li>)}</ol>
      </section>
      <section className="container-x pb-16">
        <div className="grid items-center gap-8 rounded-3xl bg-brand-light p-8 md:grid-cols-2 md:p-12">
          <div><p className="text-sm font-semibold uppercase tracking-wide text-brand-dark">Smart itinerary</p><h2 className="mt-2 text-3xl font-semibold">Get a day-by-day plan in seconds</h2><p className="mt-3 text-navy/80">Choose a destination, dates and preferences. Our demo itinerary generator builds morning, afternoon and evening plans you can edit, reorder and save. (It uses simple rules, not an external AI service.)</p><Link to="/planner" className="btn-dark mt-6">Try the planner <ArrowRight size={16} /></Link></div>
          <div className="card p-5 text-sm"><p className="font-semibold">Day 2 · Explore Fort Aguada</p><ul className="mt-2 space-y-1 text-navy/80"><li><b>Morning:</b> Visit Fort Aguada</li><li><b>Afternoon:</b> Water sports</li><li><b>Evening:</b> Dinner at a well-reviewed local restaurant</li></ul><p className="mt-3 text-xs text-navy/60">Sample preview</p></div>
        </div>
      </section>
      <section className="bg-sand/60 py-16">
        <div className="container-x"><h2 className="text-3xl font-semibold">Travellers say</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">{TESTI.map(([n, t]) => <figure key={n} className="card p-6"><Quote className="text-brand" size={24} /><blockquote className="mt-3 text-navy/80">{t}</blockquote><figcaption className="mt-4 text-sm font-semibold">{n}</figcaption></figure>)}</div>
        </div>
      </section>
      <section className="container-x py-16">
        <div className="rounded-3xl bg-navy p-8 text-white md:flex md:items-center md:justify-between md:p-12">
          <div><h2 className="text-3xl font-semibold">Get travel inspiration</h2><p className="mt-2 text-white/70">Monthly deals and destination ideas. No spam.</p></div>
          <form onSubmit={sub} className="mt-6 md:mt-0 md:w-[420px]" noValidate>
            <div className="flex gap-2"><input value={mail} onChange={(e) => setMail(e.target.value)} placeholder="you@example.com" aria-label="Email address" className="input text-navy" /><button className="btn-primary shrink-0">Subscribe</button></div>
            {err && <p className="mt-2 text-sm text-red-300" role="alert">{err}</p>}
          </form>
        </div>
      </section>
    </>
  );
}
