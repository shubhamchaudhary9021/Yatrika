import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, LayoutDashboard, LogOut, RotateCcw, Compass, Plane, Users, UserCog, ShieldAlert, Mail, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmButton, Badge } from './ui';
import { cn } from '../lib/utils';

export const Logo = ({ light }) => (
  <Link to="/" className="flex items-center gap-2" aria-label="Yatrika home">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-brand"><Compass size={20} /></span>
    <span className={cn('font-display text-2xl font-semibold tracking-tight', light ? 'text-white' : 'text-navy')}>Yatrika</span>
  </Link>
);

const NAV = [['Destinations', '/destinations'], ['Packages', '/packages'], ['Planner', '/planner'], ['Budget', '/budget'], ['Assistant', '/assistant'], ['About', '/about'], ['Contact', '/contact']];
export const HOME_OF = { traveller: '/dashboard', organizer: '/organizer', admin: '/admin' };

function UserMenu() {
  const { user, logout } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full border border-navy/15 bg-white py-1.5 pl-1.5 pr-3 text-sm font-medium" aria-haspopup="menu" aria-expanded={open}>
        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-white">{user.name[0]}</span>
        <span className="hidden max-w-[110px] truncate sm:block">{user.name}</span><ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-navy/10 bg-white p-2 text-sm shadow-xl" role="menu" onClick={() => setOpen(false)}>
          <div className="px-3 py-2"><p className="font-semibold">{user.name}</p><p className="text-xs capitalize text-navy/60">{user.role}</p></div>
          <Link role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-sand" to={HOME_OF[user.role]}><LayoutDashboard size={16} /> My dashboard</Link>
          <Link role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-sand" to="/profile"><UserCog size={16} /> Profile</Link>
          <button role="menuitem" onClick={async () => { await logout(); nav('/'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-red-600 hover:bg-red-50"><LogOut size={16} /> Log out</button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { user } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-ivory/90 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map(([l, to]) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn('rounded-full px-3 py-1.5 text-sm font-medium hover:bg-sand', isActive && 'bg-sand text-brand-dark')}>{l}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {user ? <UserMenu /> : (
            <>
              <Link to="/login" className="btn-outline btn-sm hidden sm:inline-flex">Log in</Link>
              <Link to="/register" className="btn-primary btn-sm">Sign up</Link>
            </>
          )}
          <button className="rounded-full p-2 hover:bg-sand lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-navy/10 bg-ivory p-3 lg:hidden" aria-label="Mobile">
          {NAV.map(([l, to]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium hover:bg-sand">{l}</NavLink>)}
          {!user && <NavLink to="/login" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium hover:bg-sand">Log in</NavLink>}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 bg-navy text-white/80">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2"><Logo light /><p className="mt-4 max-w-sm text-sm">Yatrika helps travellers discover destinations, plan trips, manage budgets and book trusted travel packages, all in one place.</p></div>
        <div><h4 className="mb-3 font-semibold text-white">Explore</h4><ul className="space-y-2 text-sm">{NAV.slice(0, 5).map(([l, to]) => <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>)}</ul></div>
        <div><h4 className="mb-3 font-semibold text-white">Company</h4><ul className="space-y-2 text-sm"><li><Link className="hover:text-white" to="/about">About us</Link></li><li><Link className="hover:text-white" to="/contact">Contact</Link></li><li className="flex items-center gap-2"><Mail size={14} /> hello@yatrika.demo</li><li className="flex items-center gap-2"><MapPin size={14} /> Gurugram, India</li></ul></div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} Yatrika. Student capstone project: payments are simulated and no real money is charged.</div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to content</a>
      <Navbar />
      <main id="main" key={pathname} className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

export function AccessDenied({ role }) {
  const { user } = useApp();
  const nav = useNavigate();
  return (
    <div className="container-x py-24 text-center">
      <ShieldAlert className="mx-auto text-red-500" size={44} />
      <h1 className="mt-4 text-3xl font-semibold">Access denied</h1>
      <p className="mx-auto mt-2 max-w-md text-navy/70">This area is for <b>{role}</b> accounts. You are signed in as <b>{user?.role}</b>. The server also enforces this on every protected API route.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to={HOME_OF[user?.role] || '/login'} className="btn-primary">Go to my dashboard</Link>
        <Link to="/" className="btn-outline">Go home</Link>
      </div>
    </div>
  );
}

export function RequireRole({ role, children }) {
  const { user } = useApp();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (role && user.role !== role) return <AccessDenied role={role} />;
  return children;
}

const SIDE = {
  traveller: [['Overview', '/dashboard'], ['My trips', '/dashboard/my-trips'], ['Bookings', '/dashboard/bookings'], ['Saved', '/dashboard/saved'], ['Budget', '/dashboard/budget'], ['Profile', '/dashboard/profile']],
  organizer: [['Overview', '/organizer'], ['Packages', '/organizer/packages'], ['Create package', '/organizer/packages/create'], ['Bookings', '/organizer/bookings'], ['Analytics', '/organizer/analytics'], ['Profile', '/organizer/profile']],
  admin: [['Overview', '/admin'], ['Users', '/admin/users'], ['Organizers', '/admin/organizers'], ['Packages', '/admin/packages'], ['Bookings', '/admin/bookings'], ['Destinations', '/admin/destinations'], ['Reviews', '/admin/reviews'], ['Reports', '/admin/reports']],
};

export function DashLayout({ role }) {
  const { user } = useApp();
  const links = SIDE[role];
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-x flex flex-1 flex-col gap-6 py-6 lg:flex-row">
        <aside className="lg:w-56 lg:shrink-0">
          <div className="mb-3 flex items-center justify-between lg:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy/50">{role} workspace</p>
          </div>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label={`${role} navigation`}>
            {links.map(([l, to]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => cn('whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-sand', isActive && 'bg-navy text-white hover:bg-navy')}>{l}</NavLink>
            ))}
          </nav>
          {user?.role === 'organizer' && user.status === 'pending' && <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Your organizer account awaits admin approval. <Badge s="pending" /></div>}
        </aside>
        <section className="min-w-0 flex-1"><Outlet /></section>
      </div>
    </div>
  );
}
