import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Bot, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildItinerary, inr } from '../lib/utils';

const SUGGEST = ['Suggest a honeymoon destination', 'Best place under ₹30,000 for 4 days', 'When is the best time to visit Bali?', 'Plan 3 days in Jaipur', 'Adventure packages for a weekend'];

export default function Assistant() {
  const { db } = useApp();
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'Hi! I am the Yatrika demo assistant. Ask about destinations, budgets, best seasons or sample itineraries.' }]);
  const [text, setText] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth' }); }, [msgs]);

  const reply = (q) => {
    const s = q.toLowerCase();
    const dest = db.destinations.find((d) => s.includes(d.name.toLowerCase().split(' ')[0].replace('–', '')) || s.includes(d.id));
    const pk = (f) => db.packages.filter((p) => p.status === 'approved' && f(p));
    const links = (arr) => arr.slice(0, 3).map((p) => ({ to: `/packages/${p.id}`, label: `${p.title} · ${inr(p.price)}` }));
    const days = Number((s.match(/(\d+)\s*(day|days|d)\b/) || [])[1]) || 0;
    const money = (() => { const m = s.replace(/,/g, '').match(/(?:₹|rs\.?\s*|under|below|within)\s*(\d{4,7})/); return m ? Number(m[1]) : 0; })();
    if (/itinerar|plan\b|plan /.test(s) && dest) {
      const it = buildItinerary(dest, days || 3);
      return { text: `Sample ${it.length}-day outline for ${dest.name} (demo generator):\n` + it.map((d) => `Day ${d.day}: ${d.title}`).join('\n'), links: [{ to: `/planner?dest=${dest.id}`, label: 'Open in the trip planner' }] };
    }
    if (/best time|when|season/.test(s) && dest) return { text: `The best time to visit ${dest.name} is ${dest.best}.`, links: [{ to: `/destinations/${dest.id}`, label: `${dest.name} details` }] };
    if (money) {
      const d = days || 4;
      const fit = db.destinations.filter((x) => x.perDay * d <= money).sort((a, b) => b.rating - a.rating);
      return fit.length ? { text: `For ${d} days under ${inr(money)} per person (excluding flights), these fit: ${fit.slice(0, 4).map((x) => `${x.name} (~${inr(x.perDay * d)})`).join(', ')}.`, links: fit.slice(0, 3).map((x) => ({ to: `/destinations/${x.id}`, label: x.name })) } : { text: `${inr(money)} is tight for ${d} days at our destinations. Try fewer days or a higher budget.` };
    }
    if (/honeymoon|romantic|couple/.test(s)) return { text: 'Top honeymoon picks: Kerala, Udaipur, Bali and Santorini. Here are packages:', links: links(pk((p) => p.types.includes('Honeymoon'))) };
    if (/adventure|trek|raft/.test(s)) return { text: 'Adventure favourites: Ladakh, Manali and Rishikesh.', links: links(pk((p) => p.types.includes('Adventure'))) };
    if (/weekend/.test(s)) return { text: 'Great weekend escapes:', links: links(pk((p) => p.types.includes('Weekend'))) };
    if (/family|kids/.test(s)) return { text: 'Family-friendly packages:', links: links(pk((p) => p.types.includes('Family'))) };
    if (/beach/.test(s)) return { text: 'Beach lovers should look at Goa, Andaman, Bali and the Maldives.', links: links(pk((p) => p.types.includes('Beach'))) };
    if (dest) return { text: `${dest.name}: ${dest.desc} Best time: ${dest.best}. Roughly ${inr(dest.perDay)} per person per day.`, links: [{ to: `/destinations/${dest.id}`, label: 'See destination' }, ...links(pk((p) => p.destId === dest.id))] };
    return { text: "I can help with honeymoons, adventure, weekend or family ideas, budgets (try 'under ₹30,000 for 4 days'), best seasons and sample itineraries. Try one of the suggestions below." };
  };
  const send = (q) => {
    const v = (q ?? text).trim();
    if (!v) return;
    setMsgs((m) => [...m, { from: 'me', text: v }, { from: 'bot', ...reply(v) }]);
    setText('');
  };
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="text-4xl font-semibold">Smart travel assistant</h1>
      <p className="mt-1 flex items-start gap-2 text-sm text-navy/70"><Info size={16} className="mt-0.5 shrink-0 text-brand" /> Demo mode: answers come from local rules and our own destination data. No external AI is connected.</p>
      <div className="card mt-6 flex h-[60vh] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}>
              <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm ${m.from === 'me' ? 'bg-navy text-white' : 'bg-sand'}`}>
                {m.from === 'bot' && <Bot size={14} className="mb-1 text-brand" />}{m.text}
                {m.links && <div className="mt-2 flex flex-col gap-1">{m.links.map((l) => <Link key={l.to} to={l.to} className="font-semibold text-brand-dark underline">{l.label}</Link>)}</div>}
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="border-t border-navy/10 p-3">
          <div className="mb-2 flex flex-wrap gap-2">{SUGGEST.map((s) => <button key={s} className="chip py-1 text-xs" onClick={() => send(s)}>{s}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2"><input className="input" aria-label="Ask the assistant" placeholder="Ask about a destination or budget" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-primary" aria-label="Send"><Send size={16} /></button></form>
        </div>
      </div>
    </div>
  );
}
