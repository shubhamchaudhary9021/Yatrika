import { ArrowUp, ArrowDown, Trash2, Plus } from 'lucide-react';
import { useState } from 'react';
import { inr } from '../lib/utils';

const SLOTS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];

function Slot({ label, items, onChange }) {
  const [draft, setDraft] = useState('');
  const move = (i, d) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const add = () => { if (!draft.trim()) return; onChange([...items, draft.trim()]); setDraft(''); };
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-navy/50">{label}</p>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            <input className="input py-1.5" aria-label={`${label} activity ${i + 1}`} value={it} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <button type="button" className="rounded p-1.5 hover:bg-sand disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
            <button type="button" className="rounded p-1.5 hover:bg-sand disabled:opacity-30" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
            <button type="button" className="rounded p-1.5 text-red-600 hover:bg-red-50" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove activity"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex gap-1">
        <input className="input py-1.5" placeholder="Add custom activity" aria-label={`Add ${label} activity`} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" className="btn-outline btn-sm" onClick={add}><Plus size={14} /> Add</button>
      </div>
    </div>
  );
}

export default function ItineraryEditor({ days, onChange }) {
  const upd = (i, patch) => onChange(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  return (
    <div className="space-y-4">
      {days.map((d, i) => (
        <section key={d.day} className="card p-4">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-bold text-white">{d.day}</span>
            <input className="input max-w-xs py-1.5 font-semibold" aria-label={`Day ${d.day} title`} value={d.title} onChange={(e) => upd(i, { title: e.target.value })} />
            <label className="ml-auto flex items-center gap-2 text-sm">Est. spend/person <input type="number" min="0" className="input w-28 py-1.5" value={d.spend} onChange={(e) => upd(i, { spend: Math.max(0, Number(e.target.value) || 0) })} /></label>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {SLOTS.map(([k, l]) => <Slot key={k} label={l} items={d[k]} onChange={(arr) => upd(i, { [k]: arr })} />)}
          </div>
        </section>
      ))}
      <p className="text-right text-sm text-navy/70">Estimated total per person: <b>{inr(days.reduce((a, d) => a + d.spend, 0))}</b></p>
    </div>
  );
}
