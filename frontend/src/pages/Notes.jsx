import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiErrorMessage } from '../lib/api';
import NoteList from '../components/NoteList';

// Props let Favorites/Archive reuse this whole page with preset filters.
export default function Notes({ favorite, archived, title = 'Notes', showCreate = true }) {
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [tags, setTags] = useState([]);
  const [folderId, setFolderId] = useState('');
  const [tagId, setTagId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // All state updates happen in promise callbacks (never synchronously in
  // the effect body) to satisfy react-hooks/set-state-in-effect.
  useEffect(() => {
    let alive = true;
    const params = {};
    if (archived !== undefined) params.archived = archived;
    if (favorite) params.favorite = 1;
    if (folderId) params.folder_id = folderId;
    if (tagId) params.tag_id = tagId;
    Promise.all([
      api.get('/notes', { params }),
      api.get('/folders'),
      api.get('/tags'),
    ])
      .then(([nRes, fRes, tRes]) => {
        if (!alive) return;
        setNotes(nRes.data.data || []);
        setFolders(fRes.data.data || []);
        setTags(tRes.data.data || []);
        setError('');
      })
      .catch((err) => {
        if (alive) setError(apiErrorMessage(err, 'Could not load notes.'));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [archived, favorite, folderId, tagId]);

  const reload = async () => {
    setLoading(true);
    try {
      const params = {};
      if (archived !== undefined) params.archived = archived;
      if (favorite) params.favorite = 1;
      if (folderId) params.folder_id = folderId;
      if (tagId) params.tag_id = tagId;
      const res = await api.get('/notes', { params });
      setNotes(res.data.data || []);
      setError('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load notes.'));
    } finally {
      setLoading(false);
    }
  };

  const mutate = async (fn) => {
    try {
      await fn();
      await reload();
    } catch (err) {
      setError(apiErrorMessage(err, 'Action failed.'));
    }
  };

  const onToggleFavorite = (n) =>
    mutate(() => api.post(`/notes/${n.id}/${n.is_favorite ? 'unfavorite' : 'favorite'}`));
  const onArchive = (n) => mutate(() => api.post(`/notes/${n.id}/archive`));
  const onRestore = (n) => mutate(() => api.post(`/notes/${n.id}/restore`));
  const onDelete = (n) => {
    if (window.confirm(`Delete "${n.title}"?`)) mutate(() => api.delete(`/notes/${n.id}`));
  };

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="mt-1 muted">
            {loading ? 'Loading…' : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`}
          </p>
        </div>
        {showCreate && (
          <Link to="/notes/new" className="btn-primary">
            + New note
          </Link>
        )}
      </header>

      {/* One filter row above everything it scopes */}
      <div className="mb-4 flex flex-wrap gap-2">
        <select
          value={folderId}
          onChange={(e) => setFolderId(e.target.value)}
          className="select w-auto"
          aria-label="Filter by folder"
        >
          <option value="">All folders</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <select
          value={tagId}
          onChange={(e) => setTagId(e.target.value)}
          className="select w-auto"
          aria-label="Filter by tag"
        >
          <option value="">All tags</option>
          {tags.map((t) => (
            <option key={t.id} value={t.id}>#{t.name}</option>
          ))}
        </select>
        {(folderId || tagId) && (
          <button
            onClick={() => {
              setFolderId('');
              setTagId('');
            }}
            className="btn-ghost"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && <p className="alert-error mb-4">{error}</p>}

      {/* Hold the previous render at reduced opacity instead of a skeleton
          flash, so filtering never jumps the layout. */}
      <div className={loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
        <NoteList
          notes={notes}
          onToggleFavorite={onToggleFavorite}
          onArchive={onArchive}
          onRestore={onRestore}
          onDelete={onDelete}
          emptyText="No notes here yet."
        />
      </div>
    </>
  );
}
