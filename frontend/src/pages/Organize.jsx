import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../lib/api';

// Generic manager used for both Folders and Tags (Phase 5 API).
export default function Organize({ kind }) {
  const isFolder = kind === 'folders';
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get(`/${kind}`)
      .then((res) => {
        if (alive) setItems(res.data.data || []);
      })
      .catch((err) => {
        if (alive) setError(apiErrorMessage(err, 'Load failed.'));
      });
    return () => {
      alive = false;
    };
  }, [kind]);

  const reset = () => {
    setName('');
    setDescription('');
    setEditing(null);
  };

  // Event-handler reloading (setState here is fine — only sync setState
  // inside effect bodies is flagged).
  const load = async () => {
    try {
      const res = await api.get(`/${kind}`);
      setItems(res.data.data || []);
    } catch (err) {
      setError(apiErrorMessage(err, 'Load failed.'));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = isFolder ? { name, description: description || null } : { name };
      if (editing) {
        await api.put(`/${kind}/${editing.id}`, payload);
      } else {
        await api.post(`/${kind}`, payload);
      }
      reset();
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Save failed.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? Notes are kept.`)) return;
    try {
      await api.delete(`/${kind}/${item.id}`);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Delete failed.'));
    }
  };

  return (
    <>
      <header className="mb-6">
        <h1 className="page-title capitalize">{kind}</h1>
        <p className="mt-1 muted">
          {isFolder
            ? 'Group related notes. Deleting a folder keeps its notes.'
            : 'Label notes across folders. Deleting a tag keeps its notes.'}
        </p>
      </header>

      {error && <p className="alert-error mb-4">{error}</p>}

      <form onSubmit={submit} className="card-pad mb-4">
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isFolder ? 'Folder name' : 'Tag name'}
            required
            className="input min-w-40 flex-1"
          />
          {isFolder && (
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              className="input min-w-40 flex-1"
            />
          )}
          <button disabled={busy} className="btn-primary">
            {editing ? 'Save' : '+ Add'}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="btn-secondary">
              Cancel
            </button>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="text-3xl" aria-hidden="true">{isFolder ? '\u25a4' : '#'}</p>
          <p className="mt-2 text-sm text-ink-2">No {kind} yet.</p>
          <p className="mt-1 text-xs text-ink-3">Add your first one above.</p>
        </div>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-[6px] border border-line bg-surface">
          {items.map((item) => (
            <div
              key={item.id}
              className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-plane"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-2 truncate font-medium text-ink">
                  {isFolder ? item.name : `#${item.name}`}
                  <span className="chip-neutral">{item.notes_count ?? 0} notes</span>
                </p>
                {isFolder && item.description && (
                  <p className="mt-0.5 truncate text-sm text-ink-2">{item.description}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-1 md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:focus-within:opacity-100">
                <button
                  onClick={() => {
                    setEditing(item);
                    setName(item.name);
                    setDescription(item.description || '');
                  }}
                  className="btn-ghost px-2 py-1 text-xs"
                >
                  Edit
                </button>
                <button
                  onClick={() => remove(item)}
                  className="btn-ghost px-2 py-1 text-xs hover:bg-danger-wash hover:text-danger"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
