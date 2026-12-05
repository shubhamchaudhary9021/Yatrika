import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryPie, SimpleBar } from '../components/charts';
import { ConfirmButton, DataTable, Empty, Field, Modal, PageHeader, StatCard } from '../components/ui';
import { fmtDate, inr, todayISO, uid } from '../lib/utils';

export const CATS = ['Accommodation', 'Transportation', 'Food', 'Activities', 'Shopping', 'Other'];

function ExpenseModal({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial || { title: '', category: 'Food', amount: '', date: todayISO() });
  const [errs, setErrs] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim()) er.title = 'Describe the expense';
    if (!(Number(f.amount) > 0)) er.amount = 'Enter an amount greater than 0';
    if (!f.date) er.date = 'Choose a date';
    setErrs(er);
    if (!Object.keys(er).length) onSave({ ...f, amount: Number(f.amount) });
  };
  return (
    <Modal title={initial ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Description" error={errs.title}><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Category"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="Amount (₹)" error={errs.amount}><input type="number" min="0" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field></div>
        <Field label="Date" error={errs.date}><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary">Save</button></div>
      </form>
    </Modal>
  );
}

export default function BudgetManager({ standalone = false }) {
  const { db, user, act, toast } = useApp();
  const trips = user ? db.trips.filter((t) => t.userId === user.id) : [];
  const [tripId, setTripId] = useState('');
  const [modal, setModal] = useState(null);
  const [budgetDraft, setBudgetDraft] = useState('');

  if (!user || user.role !== 'traveller') {
    return <div className={standalone ? 'container-x py-14' : ''}><PageHeader title="Budget manager" sub="Track planned vs actual spending for each trip." /><Empty title="Log in as a traveller to manage budgets" sub="Budgets are saved per trip in your account." action={<Link to="/login" state={{ from: '/budget' }} className="btn-primary">Log in</Link>} /></div>;
  }
  const trip = trips.find((t) => t.id === tripId) || trips[0];
  const wrap = (c) => <div className={standalone ? 'container-x py-10' : ''}>{c}</div>;
  if (!trip) return wrap(<><PageHeader title="Budget manager" /><Empty title="Create a trip first" sub="Budgets are tracked per trip." action={<Link to="/planner" className="btn-primary">Plan a trip</Link>} /></>);

  const exps = db.expenses.filter((e) => e.tripId === trip.id).sort((a, b) => b.date.localeCompare(a.date));
  const spent = exps.reduce((a, e) => a + e.amount, 0);
  const remaining = trip.budget - spent;
  const byCat = CATS.map((c) => ({ name: c, value: exps.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) }));
  const saveExp = async (v) => {
    const ok = await act.saveExpense({ category: v.category, title: v.title, amount: Number(v.amount), date: v.date, tripId: trip.id }, modal === 'new' ? undefined : modal.id);
    if (ok) setModal(null);
  };
  const saveBudget = async () => {
    const v = Number(budgetDraft);
    if (!(v > 0)) return toast('Enter a budget greater than 0', 'error');
    if (await act.saveTrip({ budget: v }, trip.id, 'Planned budget updated')) setBudgetDraft('');
  };
  return wrap(
    <>
      <PageHeader title="Budget manager" sub="Planned vs actual spending per trip." action={<button className="btn-primary" onClick={() => setModal('new')}><Plus size={16} /> Add expense</button>} />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Field label="Trip"><select className="input" value={trip.id} onChange={(e) => setTripId(e.target.value)}>{trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></Field>
        <Field label="Planned budget (₹)"><div className="flex gap-2"><input type="number" className="input w-36" placeholder={String(trip.budget)} value={budgetDraft} onChange={(e) => setBudgetDraft(e.target.value)} /><button className="btn-outline" onClick={saveBudget}>Update</button></div></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Planned budget" value={inr(trip.budget)} />
        <StatCard label="Actual spending" value={inr(spent)} hint={`${Math.round((spent / trip.budget) * 100)}% of budget used`} />
        <StatCard label={remaining >= 0 ? 'Remaining' : 'Over budget by'} value={inr(Math.abs(remaining))} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-4"><h2 className="mb-2 font-semibold">Spending by category</h2><CategoryPie data={byCat} /></div>
        <div className="card p-4"><h2 className="mb-2 font-semibold">Category totals (₹)</h2><SimpleBar data={byCat} /></div>
      </div>
      <h2 className="mb-3 mt-8 text-xl font-semibold">Expense history</h2>
      <DataTable rows={exps} empty="No expenses yet. Add your first one." columns={[
        { label: 'Date', render: (e) => fmtDate(e.date) }, { label: 'Description', key: 'title' }, { label: 'Category', key: 'category' },
        { label: 'Amount', render: (e) => <b>{inr(e.amount)}</b> },
        { label: 'Actions', render: (e) => <div className="flex gap-2"><button className="btn-outline btn-sm" aria-label="Edit expense" onClick={() => setModal(e)}><Pencil size={14} /></button><ConfirmButton message={`Delete "${e.title}"?`} onConfirm={() => act.deleteExpense(e.id)}><Trash2 size={14} /></ConfirmButton></div> },
      ]} />
      {modal && <ExpenseModal initial={modal === 'new' ? null : modal} onSave={saveExp} onClose={() => setModal(null)} />}
    </>
  );
}
export const BudgetPage = () => <BudgetManager standalone />;
