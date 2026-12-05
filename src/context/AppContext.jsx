import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../services/api';
import { uid, iso, addDays } from '../lib/utils';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const EMPTY = { users: [], destinations: [], packages: [], reviews: [], bookings: [], trips: [], expenses: [], saved: [], messages: [], availability: {} };
const ALL = ['destinations', 'packages', 'reviews', 'users', 'bookings', 'trips', 'expenses', 'saved', 'messages'];
const mergeById = (a, b) => { const m = new Map(a.map((x) => [x.id, x])); b.forEach((x) => m.set(x.id, { ...m.get(x.id), ...x })); return [...m.values()]; };

/** Every collection the UI reads is fetched from the API; what you get depends on your role. */
const makeLoaders = (extraUsers) => ({
  destinations: async () => ({ destinations: await api.get('/destinations') }),
  packages: async (me) => {
    if (me?.role === 'admin') return { packages: await api.get('/admin/packages') };
    const pub = await api.get('/packages');
    if (me?.role === 'organizer') { const mine = await api.get('/packages/mine'); return { packages: mergeById(pub, mine) }; }
    return { packages: pub };
  },
  reviews: async (me) => {
    if (me?.role === 'admin') return { reviews: await api.get('/admin/reviews') };
    const pub = await api.get('/reviews');
    return { reviews: me?.role === 'traveller' ? mergeById(pub, await api.get('/reviews/mine')) : pub };
  },
  users: async (me) => {
    if (me?.role === 'admin') return { users: await api.get('/admin/users') };
    const dir = await api.get('/directory');
    return { users: mergeById(mergeById(dir, extraUsers.current), me ? [me] : []) };
  },
  bookings: async (me) => {
    if (!me) return { bookings: [] };
    if (me.role === 'admin') return { bookings: await api.get('/bookings/admin') };
    if (me.role === 'organizer') { const r = await api.get('/bookings/organizer'); extraUsers.current = r.travellers; return { bookings: r.bookings, _users: r.travellers }; }
    return { bookings: await api.get('/bookings/mine') };
  },
  trips: async (me) => ({ trips: me ? await api.get('/trips') : [] }),
  expenses: async (me) => ({ expenses: me ? await api.get('/expenses') : [] }),
  saved: async (me) => ({ saved: me ? await api.get('/saved') : [] }),
  messages: async (me) => ({ messages: me?.role === 'admin' ? await api.get('/admin/messages') : [] }),
});

export function AppProvider({ children }) {
  const [db, setDb] = useState(EMPTY);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [toasts, setToasts] = useState([]);
  const userRef = useRef(null);
  const extraUsers = useRef([]);
  userRef.current = user;

  const toast = useCallback((msg, type = 'success') => {
    const id = uid('t');
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 5000 : 3200);
  }, []);

  const reload = useCallback(async (keys = ALL, me = userRef.current) => {
    const loaders = makeLoaders(extraUsers);
    const parts = await Promise.all(keys.map((k) => loaders[k](me)));
    setDb((d) => {
      const next = { ...d };
      parts.forEach(({ _users, ...rest }) => { Object.assign(next, rest); if (_users) next.users = mergeById(next.users, _users); });
      return next;
    });
  }, []);

  const boot = useCallback(async () => {
    setLoadError('');
    try {
      let me = null;
      if (tokenStore.get()) {
        try { me = (await api.get('/auth/me')).user; } catch (e) { if (e.status === 401 || e.status === 403) tokenStore.clear(); else throw e; }
      }
      setUser(me); userRef.current = me;
      await reload(ALL, me);
      setReady(true);
    } catch (e) { setLoadError(e.message); }
  }, [reload]);

  useEffect(() => { boot(); }, [boot]);

  // Expired / revoked JWT: drop the session everywhere; RequireRole then sends the user to /login.
  const clearSession = useCallback(() => {
    tokenStore.clear(); setUser(null); userRef.current = null; extraUsers.current = [];
    setDb((d) => ({ ...d, bookings: [], trips: [], expenses: [], saved: [], messages: [] }));
  }, []);
  useEffect(() => {
    setUnauthorizedHandler(() => { if (!userRef.current) return; clearSession(); reload(['packages', 'reviews', 'users'], null).catch(() => {}); toast('Your session has expired. Please log in again.', 'error'); });
  }, [clearSession, reload, toast]);

  const afterAuth = async (res) => {
    tokenStore.set(res.token); setUser(res.user); userRef.current = res.user; extraUsers.current = [];
    await reload(ALL, res.user);
    return res.user;
  };
  // login/register throw an Error with the server's message; the forms show it.
  const login = async (email, password) => afterAuth(await api.post('/auth/login', { email, password }));
  const register = async (f) => afterAuth(await api.post('/auth/register', { name: f.name.trim(), email: f.email.trim(), password: f.password, role: f.role, phone: (f.phone || '').trim() || undefined }));
  const logout = async () => { try { await api.post('/auth/logout'); } catch (e) { /* already logged out */ } clearSession(); reload(['packages', 'reviews', 'users'], null).catch(() => {}); };

  /** Runs an API action. On failure shows the server's message and returns false; on success reloads the given collections. */
  const run = useCallback(async (fn, okMsg, keys = []) => {
    try {
      const r = await fn();
      if (keys.length) await reload(keys);
      if (okMsg) toast(okMsg);
      return r === undefined ? true : r;
    } catch (e) { toast(e.message, 'error'); return false; }
  }, [reload, toast]);

  const act = {
    updateProfile: (f) => run(async () => { const r = await api.patch('/auth/profile', f); setUser(r.user); userRef.current = r.user; setDb((d) => ({ ...d, users: mergeById(d.users, [r.user]) })); return r.user; }, 'Profile updated'),
    sendContact: (f, msg) => run(() => api.post('/contact', f), msg || 'Message sent. We will get back to you soon.'),
    // bookings
    createBooking: (body) => run(async () => { const b = await api.post('/bookings', body); await reload(['bookings']); loadAvailability(body.packageId); return b; }, 'Booking request created'),
    setBookingStatus: (id, status, msg) => run(() => api.patch(`/bookings/${id}/status`, { status }), msg || `Booking ${status}`, ['bookings']),
    // packages
    savePackage: (body, id) => run(() => (id ? api.put(`/packages/${id}`, body) : api.post('/packages', body)), id ? 'Package updated and sent for re-approval' : 'Package created and sent for admin approval', ['packages']),
    deletePackage: (id) => run(() => api.del(`/packages/${id}`), 'Package deleted', ['packages']),
    setSeats: (id, seats) => run(() => api.patch(`/packages/${id}/seats`, { seats }), 'Availability updated', ['packages']),
    setPackageStatus: (id, status) => run(() => api.patch(`/packages/${id}/status`, { status }), `Package ${status}`, ['packages']),
    // trips + expenses
    saveTrip: (body, id, msg) => run(() => (id ? api.patch(`/trips/${id}`, body) : api.post('/trips', body)), msg || (id ? 'Trip updated' : 'Trip created'), ['trips']),
    deleteTrip: (id) => run(() => api.del(`/trips/${id}`), 'Trip deleted', ['trips', 'expenses']),
    saveItinerary: async (id, itinerary) => { // optimistic local edit, then persisted in MongoDB
      setDb((d) => ({ ...d, trips: d.trips.map((t) => (t.id === id ? { ...t, itinerary } : t)) }));
      try { await api.patch(`/trips/${id}`, { itinerary }); } catch (e) { toast(`Could not save itinerary: ${e.message}`, 'error'); reload(['trips']).catch(() => {}); }
    },
    saveExpense: (body, id) => run(() => (id ? api.put(`/expenses/${id}`, body) : api.post('/expenses', body)), id ? 'Expense updated' : 'Expense added', ['expenses']),
    deleteExpense: (id) => run(() => api.del(`/expenses/${id}`), 'Expense deleted', ['expenses']),
    // reviews
    submitReview: (body) => run(() => api.post('/reviews', body), 'Review submitted. It will appear after admin moderation.', ['reviews']),
    moderateReview: (id, status) => run(() => api.patch(`/admin/reviews/${id}`, { status }), `Review ${status}`, ['reviews']),
    deleteReview: (id) => run(() => api.del(`/reviews/${id}`), 'Review deleted', ['reviews']),
    // admin
    setUserStatus: (id, status, msg) => run(() => api.patch(`/admin/users/${id}/status`, { status }), msg, ['users']),
    deleteUser: (id) => run(() => api.del(`/admin/users/${id}`), 'User deleted', ['users']),
    saveDestination: (body, id) => run(() => (id ? api.put(`/destinations/${id}`, body) : api.post('/destinations', body)), id ? 'Destination updated' : 'Destination added', ['destinations']),
    deleteDestination: (id) => run(() => api.del(`/destinations/${id}`), 'Destination deleted', ['destinations']),
  };

  // seats per departure date come from the server (it is the only one that sees every traveller's bookings)
  const loadAvailability = useCallback(async (pkgId) => {
    try {
      const r = await api.get(`/packages/${pkgId}/availability`);
      const map = Object.fromEntries(r.dates.map((x) => [x.date, x.seatsLeft]));
      setDb((d) => ({ ...d, availability: { ...d.availability, [pkgId]: map } }));
    } catch (e) { toast(`Could not load availability: ${e.message}`, 'error'); }
  }, [toast]);
  const seatsLeft = (pkg, date) => db.availability[pkg.id]?.[date] ?? null;

  const isSaved = (type, refId) => !!user && db.saved.some((s) => s.type === type && s.refId === refId);
  const toggleSaved = async (type, refId) => {
    if (!user) { toast('Please log in to save items', 'error'); return false; }
    const on = isSaved(type, refId);
    const ok = await run(() => (on ? api.del(`/saved/${type}/${refId}`) : api.post('/saved', { type, refId })), on ? 'Removed from saved' : 'Saved to your favourites', ['saved']);
    return !!ok;
  };

  const pkgRating = (pkg) => {
    const rs = db.reviews.filter((r) => r.packageId === pkg.id && r.status === 'approved');
    if (!rs.length) return { avg: pkg.baseRating, count: 0 };
    return { avg: Math.round((rs.reduce((a, r) => a + r.rating, 0) / rs.length) * 10) / 10, count: rs.length };
  };
  const canCancel = (b) => ['pending', 'confirmed'].includes(b.status) && b.travelDate >= iso(addDays(new Date(), 7));
  const byId = (list, id) => db[list].find((x) => x.id === id);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory p-6 text-center" role="status" aria-live="polite">
        {loadError ? (
          <div className="max-w-sm">
            <h1 className="text-2xl font-semibold">We couldn't load Yatrika</h1>
            <p className="mt-2 text-sm text-navy/70">{loadError}</p>
            <p className="mt-1 text-xs text-navy/50">If the server was idle it may take up to a minute to wake up.</p>
            <button className="btn-primary mt-4" onClick={boot}>Try again</button>
          </div>
        ) : (
          <div><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand/30 border-t-brand" /><p className="mt-4 text-sm text-navy/70">Loading Yatrika…</p></div>
        )}
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ db, user, toast, login, register, logout, act, loadAvailability, isSaved, toggleSaved, pkgRating, seatsLeft, canCancel, byId, reload }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.type === 'error' ? 'bg-red-600' : 'bg-navy'}`}>{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
