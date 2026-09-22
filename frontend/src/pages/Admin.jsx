import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../lib/api';

// Optional Admin panel (spec §User Roles): system stats + user management.
// Route-guarded in App.jsx — non-admins never see the link or the page.
export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [s, u] = await Promise.all([api.get('/admin/stats'), api.get('/admin/users')]);
      setStats(s.data);
      setUsers(u.data.data || []);
      setError('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load admin data.'));
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await load();
      } catch {
        if (!cancelled) {
          setError('Could not load admin data.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const removeUser = async (u) => {
    if (!window.confirm(`Delete user "${u.name}" (${u.email}) and ALL their notes?`)) return;
    try {
      await api.delete(`/admin/users/${u.id}`);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Delete failed.'));
    }
  };

  return (
    <>
      <header className="mb-6">
        <h1 className="page-title">Admin</h1>
        <p className="mt-1 muted">System-wide statistics and user management.</p>
      </header>

      {error && <p className="alert-error mb-4">{error}</p>}

      {stats && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['Users', stats.users],
              ['Notes', stats.notes],
              ['Archived', stats.notes_archived],
              ['Favorited', stats.notes_favorited],
            ].map(([label, value]) => (
              <div key={label} className="card p-4">
                <p className="stat-value text-2xl font-semibold text-ink">{value}</p>
                <p className="mt-0.5 text-xs text-ink-2">{label}</p>
              </div>
            ))}
          </div>

          <section className="card-pad mb-4">
            <h2 className="section-title mb-3">Top users by notes</h2>
            {(stats.notes_per_user || []).length === 0 ? (
              <p className="py-4 text-sm text-ink-3">No users yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {stats.notes_per_user.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0 truncate text-sm text-ink">
                      {u.name} <span className="text-ink-3">({u.email})</span>
                    </span>
                    <span className="tabular shrink-0 text-sm font-semibold text-ink">
                      {u.notes_count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="card-pad">
        <h2 className="section-title mb-3">All users</h2>
        {users.length === 0 ? (
          <p className="py-4 text-sm text-ink-3">No users.</p>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((u) => (
              <li key={u.id} className="group flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-ink">{u.name}</span>
                    {u.is_admin && <span className="chip-accent">admin</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-3">
                    {u.email} · {u.notes_count} notes
                  </span>
                </span>
                <button
                  onClick={() => removeUser(u)}
                  className="btn-ghost shrink-0 px-2 py-1 text-xs hover:bg-danger-wash hover:text-danger"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
