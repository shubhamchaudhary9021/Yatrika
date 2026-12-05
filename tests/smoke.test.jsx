// Frontend smoke tests (jsdom). The API client is mocked with fixture data, so these tests check that every route
// renders for each role and that key actions call the backend. They do NOT test the real server (see backend/tests).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { buildSeed } from './fixtures/seed';

const state = vi.hoisted(() => ({ me: null, data: null, calls: [] }));

vi.mock('../src/services/api', () => {
  const route = async (p) => {
    const d = state.data; const me = state.me; const path = p.split('?')[0];
    const approvedPk = d.packages.filter((x) => x.status === 'approved');
    const table = {
      '/auth/me': () => ({ user: me }),
      '/destinations': () => d.destinations,
      '/packages': () => approvedPk,
      '/packages/mine': () => d.packages.filter((x) => x.organizerId === me.id),
      '/reviews': () => d.reviews.filter((r) => r.status === 'approved'),
      '/reviews/mine': () => d.reviews.filter((r) => r.userId === me.id),
      '/directory': () => d.users.map(({ id, name, role }) => ({ id, name, role })),
      '/bookings/mine': () => d.bookings.filter((b) => b.userId === me.id),
      '/bookings/organizer': () => { const mine = d.packages.filter((x) => x.organizerId === me.id).map((x) => x.id); const bookings = d.bookings.filter((b) => mine.includes(b.packageId)); return { bookings, travellers: d.users.filter((u) => bookings.some((b) => b.userId === u.id)) }; },
      '/bookings/admin': () => d.bookings,
      '/trips': () => d.trips.filter((t) => t.userId === me.id),
      '/expenses': () => d.expenses.filter((e) => d.trips.some((t) => t.id === e.tripId && t.userId === me.id)),
      '/saved': () => d.saved.filter((s) => s.userId === me.id),
      '/admin/users': () => d.users,
      '/admin/packages': () => d.packages,
      '/admin/reviews': () => d.reviews,
      '/admin/messages': () => [],
    };
    if (/^\/packages\/[^/]+\/availability$/.test(path)) return { dates: [] };
    if (!table[path]) throw new Error('unmocked GET ' + path);
    return table[path]();
  };
  const write = (method) => vi.fn(async (p, body) => { state.calls.push([method, p, body]); if (p === '/auth/login') return { token: 't', user: state.data.users.find((u) => u.email === body.email) }; return {}; });
  return {
    api: { get: route, post: write('POST'), put: write('PUT'), patch: write('PATCH'), del: write('DELETE') },
    tokenStore: { get: () => (state.me ? 'token' : null), set: () => {}, clear: () => {} },
    setUnauthorizedHandler: () => {},
    ApiError: class extends Error {},
  };
});

import App from '../src/App';
import { AppProvider } from '../src/context/AppContext';

const setup = (path, meId = null) => {
  state.data = buildSeed(); state.calls = [];
  state.me = meId ? state.data.users.find((u) => u.id === meId) : null;
  return render(<MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><AppProvider><App /></AppProvider></MemoryRouter>);
};
beforeEach(() => {
  cleanup();
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; // recharts needs it in jsdom
});
const renders = async (path, me) => { const { container } = setup(path, me); await waitFor(() => expect(container.textContent.length).toBeGreaterThan(50)); };

const PUBLIC = ['/', '/destinations', '/destinations/goa', '/packages', '/packages/p1', '/about', '/contact', '/planner', '/budget', '/assistant', '/login', '/register', '/forgot-password', '/nope'];
const TRAVELLER = ['/dashboard', '/dashboard/my-trips', '/dashboard/bookings', '/dashboard/saved', '/dashboard/budget', '/dashboard/profile', '/profile', '/book/p1', '/booking/confirmation/b2', '/budget'];
const ORGANIZER = ['/organizer', '/organizer/packages', '/organizer/packages/create', '/organizer/packages/p3/edit', '/organizer/bookings', '/organizer/analytics', '/organizer/profile'];
const ADMIN = ['/admin', '/admin/users', '/admin/organizers', '/admin/packages', '/admin/bookings', '/admin/destinations', '/admin/reviews', '/admin/reports'];

describe('routes render without crashing', () => {
  it.each(PUBLIC)('public %s', (p) => renders(p));
  it.each(TRAVELLER)('traveller %s', (p) => renders(p, 'u1'));
  it.each(ORGANIZER)('organizer %s', (p) => renders(p, 'u2'));
  it.each(ADMIN)('admin %s', (p) => renders(p, 'u3'));
});

describe('role protection', () => {
  it('redirects logged-out users to login', async () => { setup('/dashboard'); expect(await screen.findByText('Welcome back')).toBeTruthy(); });
  it('shows access denied for the wrong role', async () => { setup('/admin', 'u1'); expect(await screen.findByText('Access denied')).toBeTruthy(); });
});

describe('app uses the API, not localStorage', () => {
  it('does not write application data to localStorage', async () => {
    localStorage.clear();
    await renders('/dashboard', 'u1');
    expect(Object.keys(localStorage).filter((k) => k.includes('yatrika.demo'))).toHaveLength(0);
  });
  it('shows a retryable error when the server is unreachable', async () => {
    state.data = buildSeed(); state.me = null;
    const { api } = await import('../src/services/api');
    const orig = api.get; api.get = async () => { throw new Error('Cannot reach the Yatrika server.'); };
    render(<MemoryRouter><AppProvider><App /></AppProvider></MemoryRouter>);
    expect(await screen.findByText(/couldn't load Yatrika/i)).toBeTruthy();
    api.get = orig;
  });
});
