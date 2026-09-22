import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import { Login, Register } from './pages/Auth';
import Landing from './pages/Landing';
import { NotFound } from './pages/Placeholder';

// Route-level code splitting: everything behind the authenticated shell
// is lazy-loaded so the public Landing/Login/Register bundle stays small.
// The Dashboard carries the recharts weight now that analytics lives
// there, which is exactly why it must not sit in the entry chunk.
const Admin = lazy(() => import('./pages/Admin'));
const Favorites = lazy(() => import('./pages/Collections').then((m) => ({ default: m.Favorites })));
const Archive = lazy(() => import('./pages/Collections').then((m) => ({ default: m.Archive })));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Notes = lazy(() => import('./pages/Notes'));
const NoteDetails = lazy(() => import('./pages/NoteDetails'));
const NoteForm = lazy(() => import('./pages/NoteForm'));
const Organize = lazy(() => import('./pages/Organize'));
const Profile = lazy(() => import('./pages/Profile'));
const Search = lazy(() => import('./pages/Search'));

function PageFallback() {
  return <p className="p-8 text-center text-sm text-ink-3">Loading…</p>;
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <p className="p-8 text-center text-sm text-ink-3">Loading…</p>;
  }
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <p className="p-8 text-center text-sm text-ink-3">Loading…</p>;
  }
  return user ? <Navigate to="/dashboard" replace /> : children;
}

// Optional admin gate: non-admins hitting /admin go to dashboard.
function AdminOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <p className="p-8 text-center text-sm text-ink-3">Loading…</p>;
  }
  return user?.is_admin ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

      {/* Protected app shell */}
      <Route
        path="/"
        element={
          <Protected>
            <Suspense fallback={<PageFallback />}>
              <Layout />
            </Suspense>
          </Protected>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="notes" element={<Notes />} />
        <Route path="notes/new" element={<NoteForm />} />
        <Route path="notes/:id" element={<NoteDetails />} />
        <Route path="notes/:id/edit" element={<NoteForm />} />
        <Route path="search" element={<Search />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="archive" element={<Archive />} />
        <Route path="folders" element={<Organize kind="folders" />} />
        <Route path="tags" element={<Organize kind="tags" />} />
        {/* Analytics merged into the Dashboard — keep old links working */}
        <Route path="analytics" element={<Navigate to="/dashboard" replace />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin" element={<AdminOnly><Admin /></AdminOnly>} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
