import { Link } from 'react-router-dom';

// Generic stub page. Kept because it also supplies the 404 route.
export default function Placeholder({ title, hint }) {
  return (
    <div className="card-pad">
      <h1 className="page-title">{title}</h1>
      <p className="mt-1 muted">{hint || 'Coming in the next build phase.'}</p>
      <Link to="/dashboard" className="btn-ghost -ml-2 mt-4">
        ← Back to dashboard
      </Link>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-plane px-4">
      <div className="text-center">
        <p className="text-5xl font-bold tracking-[-0.03em] text-ink">404</p>
        <p className="mt-2 text-ink-2">We couldn’t find that page.</p>
        <Link to="/" className="btn-primary mt-5">
          Go home
        </Link>
      </div>
    </div>
  );
}
