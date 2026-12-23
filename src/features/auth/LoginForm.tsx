import { useState } from 'react';

export function LoginForm({ note, onSubmit }: {
  note: string; onSubmit: (email: string, password: string) => Promise<string | null>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        className="w-full max-w-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(await onSubmit(email, password));
          setBusy(false);
        }}
      >
        <h1 className="wordmark text-3xl">ARTERA</h1>
        <p className="wordmark mt-1 text-xs text-accent">AFTERFRAME</p>
        <p className="mt-4 font-serif text-lg italic text-muted">Every Story Leaves Something Behind.</p>
        <label className="mt-8 block text-sm">
          <span className="mb-1.5 block text-muted">Email</span>
          <input type="email" required autoComplete="email" className="w-full" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="mt-4 block text-sm">
          <span className="mb-1.5 block text-muted">Password</span>
          <input type="password" required autoComplete="current-password" className="w-full" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="mt-6 min-h-11 w-full rounded-md bg-accent text-sm font-medium text-ink disabled:opacity-50">
          {busy ? 'Memeriksa…' : 'Masuk'}
        </button>
        <p className="mt-3 text-xs text-muted">{note}</p>
      </form>
    </main>
  );
}
