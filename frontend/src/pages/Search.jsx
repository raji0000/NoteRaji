import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../lib/api';
import NoteList from '../components/NoteList';

// Keyword + intelligent (TF-IDF + cosine) search with a mode toggle.
export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [q, setQ] = useState(initialQuery);
  const [mode, setMode] = useState('intelligent');
  const [usedMode, setUsedMode] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runSearch = useCallback(
    async (term, searchMode) => {
      const query = (term ?? q).trim();
      const useMode = searchMode ?? mode;
      if (!query) {
        setError('Type something to search.');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/search', { params: { q: query, mode: useMode } });
        const list = res.data.data || [];
        setResults(list);
        setTotal(res.data.total ?? list.length);
        setUsedMode(res.data.mode || useMode);
        setSearched(true);
        setSearchParams({ q: query }, { replace: true });
        const h = await api.get('/search/history');
        setHistory(h.data.data || []);
      } catch (err) {
        setError(apiErrorMessage(err, 'Search failed.'));
      } finally {
        setLoading(false);
      }
    },
    [q, mode, setSearchParams],
  );

  useEffect(() => {
    let alive = true;
    api
      .get('/search/history')
      .then((res) => {
        if (alive) setHistory(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Run once on mount when arriving with ?q= (e.g. from the Dashboard).
  const ranInitial = useRef(false);
  useEffect(() => {
    if (ranInitial.current || !initialQuery) return;
    ranInitial.current = true;
    runSearch(initialQuery);
  }, [initialQuery, runSearch]);

  const ranked = usedMode.startsWith('intelligent') && results.some((r) => r.similarity != null);

  return (
    <>
      <header className="mb-6">
        <h1 className="page-title">Search</h1>
        <p className="mt-1 muted">
          Smart mode ranks by meaning using TF-IDF and cosine similarity, not just exact words.
        </p>
      </header>

      <form
        className="mb-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search your notes…"
          aria-label="Search query"
          className="input min-w-0 flex-1"
        />
        <div
          className="flex rounded-[5px] border border-line bg-surface p-0.5"
          role="group"
          aria-label="Search mode"
        >
          {['intelligent', 'keyword'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`rounded-[4px] px-3 py-1 text-xs font-medium transition-colors ${
                mode === m ? 'bg-accent text-white' : 'text-ink-2 hover:bg-sunken'
              }`}
              title={m === 'intelligent' ? 'TF-IDF + cosine ranking' : 'Exact keyword match'}
            >
              {m === 'intelligent' ? '✨ Smart' : 'Keyword'}
            </button>
          ))}
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {history.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-ink-3">Recent</span>
          {history.slice(0, 8).map((h) => (
            <button
              key={h.id}
              onClick={() => {
                setQ(h.query);
                runSearch(h.query);
              }}
              className="chip-neutral hover:bg-line"
            >
              {h.query}
            </button>
          ))}
        </div>
      )}

      {error && <p className="alert-error mb-4">{error}</p>}

      {searched && !loading && (
        <p className="mb-3 text-sm text-ink-2">
          <span className="tabular font-medium text-ink">{total}</span> result
          {total === 1 ? '' : 's'} for “{q.trim()}” · {usedMode} mode
        </p>
      )}

      <div className={loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
        {searched &&
          (ranked ? (
            <ul className="divide-y divide-line overflow-hidden rounded-[6px] border border-line bg-surface">
              {results.map((r) => (
                <li key={r.id} className="px-4 py-3.5 transition-colors hover:bg-plane">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to={`/notes/${r.id}`}
                      className="min-w-0 truncate font-medium text-ink hover:text-accent"
                    >
                      {r.title}
                    </Link>
                    {/* Match strength: value + a proportional track, so the
                        number never depends on colour alone. */}
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className="h-1.5 w-16 overflow-hidden rounded-full bg-sunken"
                        aria-hidden="true"
                      >
                        <span
                          className="block h-full rounded-full bg-accent"
                          style={{ width: `${Math.max(4, Math.round(r.similarity * 100))}%` }}
                        />
                      </span>
                      <span className="tabular w-9 text-right text-xs font-semibold text-ink-2">
                        {Math.round(r.similarity * 100)}%
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-2">{r.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <NoteList
              notes={results}
              emptyText="No notes matched. Try different keywords."
              onToggleFavorite={async (n) => {
                await api.post(`/notes/${n.id}/${n.is_favorite ? 'unfavorite' : 'favorite'}`);
                runSearch();
              }}
            />
          ))}
      </div>

      {!searched && !loading && (
        <div className="card px-6 py-14 text-center">
          <p className="text-3xl" aria-hidden="true">
            ⌕
          </p>
          <p className="mt-2 text-sm text-ink-2">
            Search across every note you have written.
          </p>
          <p className="mt-1 text-xs text-ink-3">
            Try a topic rather than an exact phrase — smart mode finds notes that mean the same
            thing.
          </p>
        </div>
      )}
    </>
  );
}
