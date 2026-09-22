import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../lib/api';

// Create: /notes/new — Edit: /notes/:id/edit
export default function NoteForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [folderId, setFolderId] = useState('');
  const [tagIds, setTagIds] = useState([]);
  const [folders, setFolders] = useState([]);
  const [tags, setTags] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Phase 12: duplicate warning (user decides — never auto-block).
  const [dupes, setDupes] = useState([]);
  const [dupChecked, setDupChecked] = useState(false);
  const [checkingDupes, setCheckingDupes] = useState(false);
  // Phase 13: keyword tag suggestions (edit mode — note must exist).
  const [suggested, setSuggested] = useState([]);

  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/folders'), api.get('/tags')])
      .then(([f, t]) => {
        if (!alive) return;
        setFolders(f.data.data || []);
        setTags(t.data.data || []);
      })
      .catch(() => alive && setError('Could not load folders/tags.'));
    if (editing) {
      api
        .get(`/notes/${id}`)
        .then((res) => {
          if (!alive) return;
          const n = res.data.note;
          setTitle(n.title);
          setContent(n.content);
          setFolderId(n.folder_id || '');
          setTagIds((n.tags || []).map((t) => t.id));
        })
        .catch(() => alive && setError('Note not found.'));
    }
    return () => {
      alive = false;
    };
  }, [id, editing]);

  const toggleTag = (tid) =>
    setTagIds((prev) => (prev.includes(tid) ? prev.filter((t) => t !== tid) : [...prev, tid]));

  const checkDupes = async () => {
    if (!title.trim() || !content.trim()) return [];
    setCheckingDupes(true);
    try {
      const res = await api.post('/notes/check-duplicate', {
        title,
        content,
        ...(editing ? { exclude_id: Number(id) } : {}),
      });
      const matches = res.data.matches || [];
      setDupes(matches);
      setDupChecked(true);
      return matches;
    } catch {
      return [];
    } finally {
      setCheckingDupes(false);
    }
  };

  const loadSuggestions = async () => {
    if (!editing) return;
    try {
      const res = await api.get(`/notes/${id}/keywords`);
      setSuggested(res.data.keywords || []);
    } catch {
      setSuggested([]);
    }
  };

  const createTagFromTerm = async (term) => {
    try {
      const res = await api.post('/tags', { name: term });
      const newTag = res.data.tag || res.data.data;
      setTags((prev) => [...prev, newTag]);
      setTagIds((prev) => [...prev, newTag.id]);
      setSuggested((prev) => prev.filter((s) => s.term !== term));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create tag.'));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    // First submit: duplicate check. If matches found, show warning and
    // require a second click ("Continue anyway") — never auto-delete.
    if (!dupChecked) {
      const matches = await checkDupes();
      if (matches.length > 0) return;
    }
    setBusy(true);
    try {
      const payload = {
        title,
        content,
        folder_id: folderId || null,
        tag_ids: tagIds,
      };
      const res = editing
        ? await api.put(`/notes/${id}`, payload)
        : await api.post('/notes', payload);
      navigate(`/notes/${res.data.note.id}`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Save failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex items-center justify-between gap-3">
        <h1 className="page-title">{editing ? 'Edit note' : 'New note'}</h1>
        <Link to={editing ? `/notes/${id}` : '/notes'} className="btn-ghost">
          Cancel
        </Link>
      </header>

      <form onSubmit={submit} className="space-y-4">
        {error && <p className="alert-error">{error}</p>}

        {dupes.length > 0 && (
          <div className="alert-warn">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <span aria-hidden="true" className="text-warn">⚠</span>
              Similar note detected
            </p>
            <ul className="mt-2 space-y-1">
              {dupes.slice(0, 3).map((d) => (
                <li key={d.id} className="text-sm text-ink-2">
                  <span className="tabular font-medium text-ink">
                    {Math.round(d.score * 100)}%
                  </span>{' '}
                  similar to “{d.title}”{' '}
                  <Link to={`/notes/${d.id}`} className="font-medium text-accent hover:underline">
                    View existing
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-3">
              Nothing was deleted. Click “{editing ? 'Save changes' : 'Create note'}” again to
              continue anyway.
            </p>
          </div>
        )}

        {/* Notion-style title: big, borderless, straight into the page */}
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDupChecked(false);
            setDupes([]);
          }}
          placeholder="Untitled"
          required
          aria-label="Note title"
          className="w-full border-0 bg-transparent px-0 py-1 text-3xl font-bold tracking-[-0.02em] text-ink outline-none placeholder:text-[#d8d7d3]"
        />

        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setDupChecked(false);
            setDupes([]);
          }}
          placeholder="Start writing…"
          required
          rows={14}
          aria-label="Note content"
          className="w-full resize-y border-0 bg-transparent px-0 text-[15px] leading-7 text-ink outline-none placeholder:text-ink-3"
        />

        <div className="card-pad space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-ink-2" htmlFor="folder">
              Folder
            </label>
            <select
              id="folder"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="select w-auto"
            >
              <option value="">No folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink-2">Tags</p>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={checkDupes}
                  disabled={checkingDupes}
                  className="btn-ghost text-xs"
                >
                  {checkingDupes ? 'Checking…' : 'Check duplicates'}
                </button>
                {editing && (
                  <button type="button" onClick={loadSuggestions} className="btn-ghost text-xs">
                    ✨ Suggest tags
                  </button>
                )}
              </div>
            </div>

            {suggested.length > 0 && (
              <div className="mb-2 rounded-[5px] bg-accent-wash p-2.5">
                <p className="mb-1.5 text-xs text-accent-ink">
                  Suggested from your note’s keywords — click to add as a tag
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggested.map((s) => (
                    <button
                      type="button"
                      key={s.term}
                      onClick={() => createTagFromTerm(s.term)}
                      className="rounded-[4px] border border-accent/30 bg-surface px-2 py-0.5 text-xs font-medium text-accent-ink hover:bg-accent hover:text-white"
                      title="Create as tag"
                    >
                      + {s.term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => {
                const on = tagIds.includes(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggleTag(t.id)}
                    aria-pressed={on}
                    className={`chip transition-colors ${
                      on
                        ? 'bg-accent text-white'
                        : 'bg-sunken text-ink-2 hover:bg-line hover:text-ink'
                    }`}
                  >
                    #{t.name}
                  </button>
                );
              })}
              {!tags.length && (
                <span className="text-xs text-ink-3">
                  No tags yet — create them on the Tags page.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button disabled={busy} className="btn-primary">
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create note'}
          </button>
          <Link to={editing ? `/notes/${id}` : '/notes'} className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
