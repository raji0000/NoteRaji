import { useState } from 'react';
import api, { apiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setOk('');
    setBusy(true);
    try {
      const payload = { name, email };
      if (password) {
        payload.password = password;
        payload.password_confirmation = confirm;
      }
      const res = await api.put('/profile', payload);
      localStorage.setItem('noteraji_user', JSON.stringify(res.data.user));
      setPassword('');
      setConfirm('');
      setOk('Profile updated.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Update failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg">
      <header className="mb-6">
        <h1 className="page-title">Profile</h1>
        <p className="mt-1 muted">Your account details.</p>
      </header>

      <form onSubmit={submit} className="card-pad space-y-4">
        {error && <p className="alert-error">{error}</p>}
        {ok && (
          <p className="alert-success">✓ {ok}</p>
        )}

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-2">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-2">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </label>

        <div className="border-t border-line pt-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-2">
              New password <span className="font-normal text-ink-3">(optional, min 8)</span>
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              autoComplete="new-password"
            />
          </label>

          {password && (
            <label className="mt-3 block">
              <span className="mb-1.5 block text-sm font-medium text-ink-2">
                Confirm new password
              </span>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="input"
                autoComplete="new-password"
              />
            </label>
          )}
        </div>

        <button disabled={busy} className="btn-primary w-full">
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
