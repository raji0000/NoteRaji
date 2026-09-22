import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

// Sidebar is grouped the way Notion groups things: the workspace-level
// views first, then the user's own organising structures.
// NOTE: Analytics is no longer a page — it lives on the Dashboard.
const GROUPS = [
  {
    label: null,
    links: [
      { to: '/dashboard', label: 'Dashboard', icon: '◧' },
      { to: '/search', label: 'Search', icon: '⌕' },
    ],
  },
  {
    label: 'Notes',
    links: [
      { to: '/notes', label: 'All notes', icon: '✦' },
      { to: '/favorites', label: 'Favorites', icon: '★' },
      { to: '/archive', label: 'Archive', icon: '◌' },
    ],
  },
  {
    label: 'Organize',
    links: [
      { to: '/folders', label: 'Folders', icon: '▤' },
      { to: '/tags', label: 'Tags', icon: '#' },
    ],
  },
];

const ACCOUNT = { to: '/profile', label: 'Profile', icon: '◎' };
const ADMIN_LINK = { to: '/admin', label: 'Admin', icon: '⚙' };

const navClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;

function NavItem({ link, onNavigate }) {
  return (
    <NavLink to={link.to} className={navClass} onClick={onNavigate}>
      <span aria-hidden="true" className="w-4 text-center text-[13px] text-ink-3">
        {link.icon}
      </span>
      {link.label}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const accountLinks = user?.is_admin ? [ACCOUNT, ADMIN_LINK] : [ACCOUNT];
  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Workspace header */}
      <Link
        to="/dashboard"
        onClick={() => setMobileOpen(false)}
        className="mx-2 mt-2 flex items-center gap-2 rounded-[5px] px-2 py-1.5 transition-colors hover:bg-[var(--color-hover)]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-accent text-[13px] font-bold text-white">
          N
        </span>
        <span className="truncate text-sm font-semibold text-ink">NoteRaji</span>
      </Link>

      <div className="mx-2 mt-2">
        <Link
          to="/notes/new"
          onClick={() => setMobileOpen(false)}
          className="btn-primary w-full"
        >
          <span aria-hidden="true">+</span> New note
        </Link>
      </div>

      <nav className="mt-4 flex-1 space-y-4 overflow-y-auto px-2 pb-4">
        {GROUPS.map((group, i) => (
          <div key={group.label ?? i} className="space-y-0.5">
            {group.label && (
              <p className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
                {group.label}
              </p>
            )}
            {group.links.map((l) => (
              <NavItem key={l.to} link={l} onNavigate={() => setMobileOpen(false)} />
            ))}
          </div>
        ))}

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
            Account
          </p>
          {accountLinks.map((l) => (
            <NavItem key={l.to} link={l} onNavigate={() => setMobileOpen(false)} />
          ))}
        </div>
      </nav>

      {/* User footer */}
      <div className="border-t border-line p-2">
        <div className="mb-2 px-1">
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2 rounded-[5px] px-2 py-1.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-semibold text-ink-2">
            {initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{user?.name}</span>
            <span className="block truncate text-xs text-ink-3">{user?.email}</span>
          </span>
        </div>
        <button onClick={onLogout} className="btn-ghost mt-1 w-full justify-start">
          <span aria-hidden="true">→</span> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-surface px-3 py-2 md:hidden">
        <button
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          className="btn-ghost px-2"
        >
          ☰
        </button>
        <Link to="/dashboard" className="text-sm font-semibold text-ink">
          NoteRaji
        </Link>
        <Link to="/notes/new" className="btn-primary ml-auto">
          + New
        </Link>
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-plane md:block">
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <>
            <button
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/20 md:hidden"
            />
            <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-line bg-plane md:hidden">
              {sidebar}
            </aside>
          </>
        )}

        {/* Page content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-5xl px-5 py-8 md:px-12 md:py-12">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
