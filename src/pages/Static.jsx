import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, Heart, Globe2, Mail, Phone, MapPin } from 'lucide-react';
import { Field, Img } from '../components/ui';
import { useApp } from '../context/AppContext';
import { emailOk, todayISO, uid } from '../lib/utils';

export function About() {
  const team = [['Aarav Rao', 'Founder & Product'], ['Sana Kapoor', 'Head of Partnerships'], ['Ishaan Verma', 'Engineering Lead'], ['Tara Menon', 'Customer Experience']];
  const services = ['Destination discovery', 'Curated travel packages', 'Trip & itinerary planner', 'Budget & expense tracking', 'Organizer tools & analytics'];
  return (
    <div>
      <section className="bg-sand/60 py-16"><div className="container-x max-w-3xl"><p className="text-sm font-semibold uppercase tracking-wide text-brand-dark">About Yatrika</p><h1 className="mt-2 text-5xl font-semibold">Travel planning that feels effortless.</h1><p className="mt-4 text-lg text-navy/80">Yatrika (यात्रिका) means a woman traveller in Sanskrit. We built it so every traveller can discover, plan, budget and book in one calm place.</p></div></section>
      <section className="container-x grid gap-6 py-14 md:grid-cols-3">
        {[[Target, 'Our mission', 'Make well-planned travel simple and affordable for everyone.'], [Heart, 'Our purpose', 'Connect travellers with trustworthy organizers and give both great tools.'], [Globe2, 'Our reach', 'From Himalayan roads to Greek islands, 20 destinations and growing.']].map(([I, t, d]) => <div key={t} className="card p-6"><I className="text-brand" /><h2 className="mt-3 text-xl font-semibold">{t}</h2><p className="mt-1 text-navy/70">{d}</p></div>)}
      </section>
      <section className="container-x pb-14"><h2 className="text-3xl font-semibold">What we offer</h2><div className="mt-4 flex flex-wrap gap-2">{services.map((s) => <span key={s} className="chip">{s}</span>)}</div></section>
      <section className="container-x pb-16"><h2 className="text-3xl font-semibold">Meet the team</h2><p className="text-sm text-navy/60">Fictional demo team for this student project.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{team.map(([n, r]) => <div key={n} className="card overflow-hidden"><Img seed={'team-' + n} alt={n} w={400} h={300} className="h-40 w-full" /><div className="p-4"><p className="font-semibold">{n}</p><p className="text-sm text-navy/60">{r}</p></div></div>)}</div></section>
    </div>
  );
}

export function Contact() {
  const { act } = useApp();
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [errs, setErrs] = useState({});
  const [done, setDone] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Please enter your name';
    if (!emailOk(f.email)) er.email = 'Enter a valid email';
    if (!f.subject.trim()) er.subject = 'Add a subject';
    if (f.message.trim().length < 15) er.message = 'Message should be at least 15 characters';
    setErrs(er);
    if (Object.keys(er).length) return;
    const ok = await act.sendContact({ name: f.name.trim(), email: f.email.trim(), subject: f.subject.trim(), message: f.message.trim() });
    if (ok) { setF({ name: '', email: '', subject: '', message: '' }); setDone(true); }
  };
  return (
    <div className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_380px]">
      <div>
        <h1 className="text-4xl font-semibold">Contact us</h1><p className="mt-1 text-navy/70">Questions about a trip or partnership? Send us a note.</p>
        {done && <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900" role="status">Thanks! Your message has been received.</p>}
        <form onSubmit={submit} noValidate className="card mt-6 space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Name" error={errs.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Email" error={errs.email}><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field></div>
          <Field label="Subject" error={errs.subject}><input className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
          <Field label="Message" error={errs.message}><textarea rows={5} className="input" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
          <button className="btn-primary">Send message</button>
        </form>
      </div>
      <aside className="card h-fit space-y-4 p-6 text-sm"><h2 className="text-xl font-semibold">Reach us</h2>
        <p className="flex items-center gap-2"><Mail size={16} className="text-brand" /> hello@yatrika.demo</p><p className="flex items-center gap-2"><Phone size={16} className="text-brand" /> +91 98765 00000</p><p className="flex items-center gap-2"><MapPin size={16} className="text-brand" /> Gurugram, Haryana, India</p>
        <p className="text-xs text-navy/60">Demo contact details for a student project.</p></aside>
    </div>
  );
}

export function NotFound() {
  return <div className="container-x py-28 text-center"><p className="font-display text-7xl font-semibold text-brand">404</p><h1 className="mt-2 text-3xl font-semibold">This route went off the map</h1><p className="mt-2 text-navy/70">The page you are looking for does not exist.</p><Link to="/" className="btn-primary mt-6">Back to home</Link></div>;
}
