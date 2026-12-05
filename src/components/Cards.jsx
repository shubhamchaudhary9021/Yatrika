import { Link } from 'react-router-dom';
import { Heart, Clock, MapPin } from 'lucide-react';
import { Img, Stars } from './ui';
import { useApp } from '../context/AppContext';
import { inr } from '../lib/utils';

export function DestinationCard({ d }) {
  const { isSaved, toggleSaved } = useApp();
  const saved = isSaved('destination', d.id);
  return (
    <article className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <Link to={`/destinations/${d.id}`}><Img seed={d.id} alt={d.name} w={700} h={500} className="h-52 w-full transition duration-500 group-hover:scale-105" /></Link>
        <button onClick={() => toggleSaved('destination', d.id)} aria-label={saved ? 'Remove from saved' : 'Save destination'} className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow">
          <Heart size={18} className={saved ? 'fill-red-500 text-red-500' : 'text-navy'} />
        </button>
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">{d.category}</span>
      </div>
      <div className="p-4">
        <Link to={`/destinations/${d.id}`} className="text-lg font-semibold hover:text-brand-dark">{d.name}</Link>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-navy/60"><MapPin size={14} /> {d.country}</p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1"><Stars value={d.rating} /> {d.rating}</span>
          <span className="font-medium">~{inr(d.perDay)}<span className="text-navy/60">/day</span></span>
        </div>
      </div>
    </article>
  );
}

export function PackageCard({ p }) {
  const { byId, pkgRating, isSaved, toggleSaved } = useApp();
  const dest = byId('destinations', p.destId);
  const { avg, count } = pkgRating(p);
  const saved = isSaved('package', p.id);
  return (
    <article className="group card flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <Link to={`/packages/${p.id}`}><Img src={p.image} seed={p.destId + '-pkg'} alt={p.title} w={700} h={480} className="h-48 w-full transition duration-500 group-hover:scale-105" /></Link>
        <button onClick={() => toggleSaved('package', p.id)} aria-label={saved ? 'Remove from saved' : 'Save package'} className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow">
          <Heart size={18} className={saved ? 'fill-red-500 text-red-500' : 'text-navy'} />
        </button>
        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1">
          {p.types.slice(0, 2).map((t) => <span key={t} className="rounded-full bg-navy/80 px-2.5 py-0.5 text-xs font-medium text-white">{t}</span>)}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/packages/${p.id}`} className="text-lg font-semibold leading-snug hover:text-brand-dark">{p.title}</Link>
        <p className="mt-1 flex items-center gap-3 text-sm text-navy/60"><span className="flex items-center gap-1"><MapPin size={14} />{dest?.name}</span><span className="flex items-center gap-1"><Clock size={14} />{p.days} days</span></p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div><p className="text-xs text-navy/60">From</p><p className="text-xl font-semibold">{inr(p.price)}<span className="text-xs font-normal text-navy/60"> /person</span></p></div>
          <div className="text-right text-sm"><Stars value={avg} /><p className="text-xs text-navy/60">{avg}{count ? ` (${count})` : ''}</p></div>
        </div>
      </div>
    </article>
  );
}
