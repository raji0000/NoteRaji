import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const FEATURES = [
  {
    icon: '⌕',
    title: 'Smart search',
    body: 'Ranked by meaning with TF-IDF and cosine similarity, not just exact word matches.',
  },
  {
    icon: '◈',
    title: 'Related notes',
    body: 'Every note surfaces its closest neighbours, so ideas you wrote months apart find each other.',
  },
  {
    icon: '⚠',
    title: 'Duplicate warnings',
    body: 'A heads-up before you save a near-copy. Nothing is ever deleted for you.',
  },
  {
    icon: '#',
    title: 'Automatic keywords',
    body: 'The highest-scoring terms in each note become suggested tags in one click.',
  },
  {
    icon: '▤',
    title: 'Folders and tags',
    body: 'Organise notes the way you think. Deleting a folder never deletes its notes.',
  },
  {
    icon: '◧',
    title: 'Your dashboard',
    body: 'Totals, trends and knowledge signals on one page, updated as you write.',
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-accent text-sm font-bold text-white">
              N
            </span>
            <span className="text-base font-semibold text-ink">NoteRaji</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-3xl px-5 pt-20 pb-16 text-center">
          <p className="chip-accent mx-auto">TF-IDF · Cosine similarity</p>
          <h1 className="mt-5 text-[44px] leading-[1.1] font-bold tracking-[-0.035em] text-ink md:text-6xl">
            Notes that find
            <br />
            each other.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[17px] leading-7 text-ink-2">
            A workspace that reads what you write. NoteRaji surfaces related notes, warns you about
            duplicates, and ranks search by meaning instead of keywords alone.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {user ? (
              <Link to="/dashboard" className="btn-primary px-5 py-2.5">
                Open your dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary px-5 py-2.5">
                  Create your account
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-2.5">
                  Log in
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-line bg-plane">
          <div className="mx-auto max-w-5xl px-5 py-16">
            <h2 className="text-center text-2xl font-bold tracking-[-0.02em] text-ink">
              Built to connect what you know
            </h2>
            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="card p-5">
                  <span aria-hidden="true" className="text-lg text-ink-3">
                    {f.icon}
                  </span>
                  <p className="mt-2 font-semibold text-ink">{f.title}</p>
                  <p className="mt-1 text-sm leading-6 text-ink-2">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-3xl px-5 py-16">
          <h2 className="text-center text-2xl font-bold tracking-[-0.02em] text-ink">
            How the matching works
          </h2>
          <ol className="mt-8 space-y-4">
            {[
              ['Your note is tokenised', 'Text is lowercased, stripped of stop-words and stemmed.'],
              [
                'Terms are weighted by TF-IDF',
                'Words that are frequent in this note but rare across your others score highest.',
              ],
              [
                'Notes are compared by cosine similarity',
                'The angle between two weighted vectors becomes a score from 0 to 100%.',
              ],
            ].map(([title, body], i) => (
              <li key={title} className="card flex gap-4 p-5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-wash text-sm font-semibold text-accent-ink">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium text-ink">{title}</span>
                  <span className="mt-0.5 block text-sm leading-6 text-ink-2">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl px-5 py-8 text-center text-sm text-ink-3">
          NoteRaji — intelligent note management and knowledge retrieval.
        </div>
      </footer>
    </div>
  );
}
