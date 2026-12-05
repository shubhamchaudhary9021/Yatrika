import { useEffect, useState } from 'react';
import { Star, X, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn } from '../lib/utils';

export const pic = (seed, w = 800, h = 600) => `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`;

export function Img({ seed, src, alt, w = 800, h = 600, className = '' }) {
  const [bad, setBad] = useState(false);
  if (bad) {
    return <div role="img" aria-label={alt} className={cn('flex items-center justify-center bg-gradient-to-br from-brand to-navy p-3 text-center text-sm font-medium text-white/90', className)}>{alt}</div>;
  }
  return <img loading="lazy" src={src || pic(seed, w, h)} alt={alt} onError={() => setBad(true)} className={cn('object-cover', className)} />;
}

export function Stars({ value = 0, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-navy/20'} />)}
    </span>
  );
}
export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button type="button" key={i} onClick={() => onChange(i)} aria-label={`${i} star`}>
          <Star size={26} className={i <= value ? 'fill-amber-400 text-amber-400' : 'text-navy/25'} />
        </button>
      ))}
    </div>
  );
}

const tones = {
  approved: 'bg-emerald-100 text-emerald-800', confirmed: 'bg-emerald-100 text-emerald-800', active: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-sky-100 text-sky-800', pending: 'bg-amber-100 text-amber-800', rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-200 text-gray-700', suspended: 'bg-red-100 text-red-700', hidden: 'bg-gray-200 text-gray-700',
};
export const Badge = ({ s, children }) => (
  <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize', tones[s] || 'bg-sand text-navy')}>{children || s}</span>
);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-navy/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn('my-8 w-full rounded-2xl bg-white p-6 shadow-2xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-sand"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmButton({ onConfirm, message = 'Are you sure? This cannot be undone.', children, className = 'btn-danger btn-sm', title = 'Please confirm' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>{children}</button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)}>
          <p className="text-sm text-navy/80">{message}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-outline btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-danger btn-sm" onClick={() => { setOpen(false); onConfirm(); }}>Confirm</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-navy/60">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{error}</span>}
    </label>
  );
}

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy/60">{label}</p>
        {Icon && <span className="rounded-xl bg-brand-light p-2 text-brand-dark"><Icon size={18} /></span>}
      </div>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-navy/60">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, sub, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-navy/70">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title = 'Nothing here yet', sub, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <Inbox className="text-navy/30" size={36} />
      <p className="mt-3 font-semibold">{title}</p>
      {sub && <p className="mt-1 max-w-sm text-sm text-navy/60">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 p-3 text-sm">
      <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={14} /> Prev</button>
      <span>Page {page} of {pages}</span>
      <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <ChevronRight size={14} /></button>
    </div>
  );
}

export function DataTable({ columns, rows, pageSize = 8, empty = 'No records found' }) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const p = Math.min(page, pages);
  const slice = rows.slice((p - 1) * pageSize, p * pageSize);
  if (!rows.length) return <Empty title={empty} />;
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-sand/70 text-xs uppercase tracking-wide text-navy/70">
            <tr>{columns.map((c) => <th key={c.label} className="px-4 py-3 font-semibold">{c.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {slice.map((r, i) => (
              <tr key={r.id || i} className="hover:bg-ivory">
                {columns.map((c) => <td key={c.label} className="px-4 py-3 align-middle">{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={p} pages={pages} onChange={setPage} />
    </div>
  );
}
