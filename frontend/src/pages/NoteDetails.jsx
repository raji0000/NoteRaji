import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../lib/api';

// Spec §Note Details: title, content, tags, folder, dates, favorite,
// + Related Notes / similarity % / keywords (Phases 11–13 live).
export default function NoteDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [related, setRelated] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [nlpDown, setNlpDown] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get(`/notes/${id}`)
      .then((res) => {
        if (alive) setNote(res.data.note);
      })
      .catch((err) => {
        if (alive) setError(apiErrorMessage(err, 'Note not found.'));
      });
    api
      .get(`/notes/${id}/related`)
      .then((res) => {
        if (!alive) return;
        setRelated(res.data.data || []);
        if (!res.data.nlp_available) setNlpDown(true);
      })
      .catch(() => alive && setNlpDown(true));
    api
      .get(`/notes/${id}/keywords`)
      .then((res) => {
        if (!alive) return;
        setKeywords(res.data.keywords || []);
        if (!res.data.nlp_available) setNlpDown(true);
      })
      .catch(() => alive && setNlpDown(true));
    return () => {
      alive = false;
    };
  }, [id]);

  const act = async (path) => {
    try {
      const res = await api.post(`/notes/${id}/${path}`);
      setNote(res.data.note);
    } catch (err) {
      setError(apiErrorMessage(err, 'Action failed.'));
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${note.title}"?`)) return;
    try {
      await api.delete(`/notes/${id}`);
      navigate('/notes');
    } catch (err) {
      setError(apiErrorMessage(err, 'Delete failed.'));
    }
  };

  if (error && !note) {
    return (
      <div className="card-pad">
        <p className="alert-error">{error}</p>
        <Link to="/notes" className="btn-ghost mt-3">
          ← Back to notes
        </Link>
      </div>
    );
  }
  if (!note) return <p className="muted">Loading…</p>;

  return (
    <>
      <Link to="/notes" className="btn-ghost -ml-2 mb-4">
        ← Notes
      </Link>

      <article>
        <div className="flex items-start justify-between gap-3">
          <h1 className="page-title flex min-w-0 items-center gap-2">
            <span className="min-w-0">{note.title}</span>
            {note.is_favorite && (
              <span className="shrink-0 text-warn" title="Favorite" aria-label="Favorite">
                ★
              </span>
            )}
          </h1>
          <Link to={`/notes/${id}/edit`} className="btn-secondary shrink-0">
            Edit
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {note.folder && <span className="chip-accent">{note.folder.name}</span>}
          {(note.tags || []).map((t) => (
            <span key={t.id} className="chip-neutral">
              #{t.name}
            </span>
          ))}
          {note.is_archived && (
            <span className="chip-warn">◌ archived</span>
          )}
        </div>

        <p className="mt-6 text-[15px] leading-7 whitespace-pre-wrap text-ink">{note.content}</p>

        <p className="mt-6 text-xs text-ink-3">
          Created {new Date(note.created_at).toLocaleString()} · Updated{' '}
          {new Date(note.updated_at).toLocaleString()}
        </p>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <button onClick={() => act(note.is_favorite ? 'unfavorite' : 'favorite')} className="btn-secondary">
            {note.is_favorite ? '★ Unfavorite' : '☆ Favorite'}
          </button>
          <button onClick={() => act(note.is_archived ? 'restore' : 'archive')} className="btn-secondary">
            {note.is_archived ? '↩ Restore' : '◌ Archive'}
          </button>
          <button onClick={remove} className="btn-danger">
            ✕ Delete
          </button>
        </div>
        {error && <p className="alert-error mt-3">{error}</p>}
      </article>

      {nlpDown && (
        <p className="alert-warn mt-6 text-xs text-ink-2">
          <span aria-hidden="true" className="text-warn">⚠</span> NLP service unavailable — related
          notes and keywords are hidden. Your notes still work; restart the nlp-service container to
          re-enable them.
        </p>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="card-pad">
          <h2 className="section-title">Related notes</h2>
          <p className="mt-0.5 mb-3 text-xs text-ink-3">Ranked by cosine similarity</p>
          {related.length === 0 ? (
            <p className="py-4 text-sm text-ink-3">
              No related notes yet — write more notes on this topic.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {related.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link
                    to={`/notes/${r.id}`}
                    className="min-w-0 truncate text-sm font-medium text-ink hover:text-accent"
                  >
                    {r.title}
                  </Link>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="h-1.5 w-14 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${Math.max(4, Math.round(r.score * 100))}%` }}
                      />
                    </span>
                    <span className="tabular w-9 text-right text-xs font-semibold text-ink-2">
                      {Math.round(r.score * 100)}%
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-pad">
          <h2 className="section-title">Keywords</h2>
          <p className="mt-0.5 mb-3 text-xs text-ink-3">Highest TF-IDF terms in this note</p>
          {keywords.length === 0 ? (
            <p className="py-4 text-sm text-ink-3">No keywords extracted.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((k) => (
                <span key={k.term} className="chip-neutral">
                  {k.term}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
