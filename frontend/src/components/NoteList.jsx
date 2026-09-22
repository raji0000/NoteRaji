import { Link } from 'react-router-dom';

// Shared list used by Notes / Favorites / Archive pages.
// Parent owns data + actions; this only renders.
export default function NoteList({ notes, onToggleFavorite, onArchive, onRestore, onDelete, emptyText }) {
  if (!notes.length) {
    return (
      <div className="card px-6 py-14 text-center">
        <p className="text-3xl" aria-hidden="true">
          ✦
        </p>
        <p className="mt-2 text-sm text-ink-2">{emptyText || 'No notes yet.'}</p>
        <Link to="/notes/new" className="btn-primary mt-4">
          + New note
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-line overflow-hidden rounded-[6px] border border-line bg-surface">
      {notes.map((n) => (
        <article key={n.id} className="group px-4 py-3.5 transition-colors hover:bg-plane">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <Link
                to={`/notes/${n.id}`}
                className="flex items-center gap-1.5 font-medium text-ink hover:text-accent"
              >
                <span className="truncate">{n.title}</span>
                {n.is_favorite && (
                  <span className="shrink-0 text-warn" title="Favorite" aria-label="Favorite">
                    ★
                  </span>
                )}
              </Link>

              <p className="mt-1 line-clamp-2 text-sm text-ink-2">{n.content}</p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {n.folder && <span className="chip-accent">{n.folder.name}</span>}
                {(n.tags || []).map((t) => (
                  <span key={t.id} className="chip-neutral">
                    #{t.name}
                  </span>
                ))}
                <span className="text-xs text-ink-3">
                  Updated {new Date(n.updated_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Actions stay quiet until the row is hovered/focused */}
            <div className="flex shrink-0 flex-wrap gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
              <button
                onClick={() => onToggleFavorite(n)}
                className="btn-ghost px-2 py-1 text-xs"
                title={n.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                {n.is_favorite ? '★' : '☆'}
              </button>
              {!n.is_archived ? (
                <button
                  onClick={() => onArchive(n)}
                  className="btn-ghost px-2 py-1 text-xs"
                  title="Archive"
                >
                  ◌
                </button>
              ) : (
                <button
                  onClick={() => onRestore(n)}
                  className="btn-ghost px-2 py-1 text-xs"
                  title="Restore"
                >
                  ↩
                </button>
              )}
              <button
                onClick={() => onDelete(n)}
                className="btn-ghost px-2 py-1 text-xs hover:bg-danger-wash hover:text-danger"
                title="Delete"
              >
                ✕
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
