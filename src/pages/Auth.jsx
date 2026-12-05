import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HOME_OF } from '../components/Layouts';
import { Field, PageHeader } from '../components/ui';
import { emailOk, phoneOk } from '../lib/utils';
import { api, tokenStore } from '../services/api';

const Notice = () => (
  <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><Info size={16} className="shrink-0" /><span><b>Secure sign-in.</b> Your password is verified by the Yatrika server and your session expires automatically.</span></p>
);
function Password({ label = 'Password', value, onChange, error }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} error={error}>
      <div className="relative"><input type={show ? 'text' : 'password'} className="input pr-10" value={value} onChange={onChange} autoComplete="off" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-navy/50">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
    </Field>
  );
}
const Shell = ({ title, sub, children }) => <div className="container-x grid min-h-[70vh] place-items-center py-12"><div className="w-full max-w-md"><h1 className="text-3xl font-semibold">{title}</h1><p className="mb-5 mt-1 text-sm text-navy/70">{sub}</p><div className="card space-y-4 p-6">{children}</div></div></div>;

export function Login() {
  const { login, toast } = useApp();
  const nav = useNavigate();
  const from = useLocation().state?.from;
  const [f, setF] = useState({ email: '', password: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const go = (u) => nav(from || HOME_OF[u.role], { replace: true });
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!emailOk(f.email)) er.email = 'Enter a valid email address';
    if (!f.password) er.password = 'Enter your password';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { const u = await login(f.email.trim(), f.password); toast(`Welcome back, ${u.name}`); go(u); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <Shell title="Welcome back" sub="Log in to manage trips, bookings and packages.">
      <Notice />
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" error={errs.email}><input type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" /></Field>
        <Password value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errs.password} />
        <div className="flex justify-between text-sm"><Link to="/forgot-password" className="text-brand-dark">Forgot password?</Link><Link to="/register" className="font-semibold text-brand-dark">Create account</Link></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const { register, toast } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', role: 'traveller', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter your full name';
    if (!emailOk(f.email)) er.email = 'Enter a valid email address';
    if (f.phone && !phoneOk(f.phone)) er.phone = 'Enter a 10-digit mobile number';
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.password)) er.password = 'Use 8+ characters with letters and numbers';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await register(f);
      toast(u.role === 'organizer' ? 'Account created. Admin approval is pending.' : 'Account created. Welcome to Yatrika!');
      nav(HOME_OF[u.role], { replace: true });
    } catch (err) {
      if (err.status === 409) setErrs({ email: err.message }); else toast(err.message, 'error');
    } finally { setBusy(false); }
  };
  return (
    <Shell title="Create your account" sub="Join as a traveller or a travel organizer.">
      <Notice />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">{['traveller', 'organizer'].map((r) => <button type="button" key={r} role="radio" aria-checked={f.role === r} onClick={() => setF({ ...f, role: r })} className={`chip capitalize ${f.role === r ? 'chip-on' : ''}`}>{r}</button>)}</div>
        <Field label={f.role === 'organizer' ? 'Company / organizer name' : 'Full name'} error={errs.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email" error={errs.email}><input type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Mobile (optional)" error={errs.phone}><input className="input" inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Password value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errs.password} />
        <Password label="Confirm password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errs.confirm} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-brand-dark">Log in</Link></p>
      </form>
    </Shell>
  );
}

export function Forgot() {
  return (
    <Shell title="Reset your password" sub="Password reset by email is not enabled yet.">
      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900" role="note">
        This deployment does not send emails, so we cannot mail you a reset link. If you can still log in, change your password from <b>Profile → Change password</b>. Otherwise please <Link to="/contact" className="font-semibold underline">contact us</Link> and an administrator will help you.
      </p>
      <Link to="/login" className="block text-center text-sm font-semibold text-brand-dark">Back to login</Link>
    </Shell>
  );
}

function ChangePassword() {
  const { toast } = useApp();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.newPassword)) return setErr('Use 8+ characters with letters and numbers');
    if (f.newPassword !== f.confirm) return setErr('Passwords do not match');
    setErr(''); setBusy(true);
    try {
      const r = await api.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      tokenStore.set(r.token); // old tokens are revoked by the server; keep this session alive with the new one
      setF({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Password changed');
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="card mt-6 space-y-4 p-6">
      <h2 className="text-lg font-semibold">Change password</h2>
      <Password label="Current password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
      <Password label="New password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
      <Password label="Confirm new password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={err} />
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}

export function ProfilePage() {
  const { user, act } = useApp();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', city: user.city || '', bio: user.bio || '' });
  const [errs, setErrs] = useState({});
  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Name is required';
    if (f.phone && !phoneOk(f.phone)) er.phone = 'Enter a 10-digit mobile number';
    setErrs(er);
    if (Object.keys(er).length) return;
    await act.updateProfile({ name: f.name.trim(), phone: f.phone.trim(), city: f.city.trim(), bio: f.bio.trim() });
  };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Profile" sub={`Signed in as ${user.role}`} />
      <form onSubmit={save} noValidate className="card space-y-4 p-6">
        <Field label="Email" hint="Email cannot be changed."><input className="input bg-sand/50" value={user.email} disabled /></Field>
        <Field label="Name" error={errs.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Mobile" error={errs.phone}><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field><Field label="City"><input className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field></div>
        <Field label="About you"><textarea rows={3} className="input" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
        <button className="btn-primary">Save changes</button>
      </form>
      <ChangePassword />
    </div>
  );
}
