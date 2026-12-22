import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form className="w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); navigate('/'); }}>
        <h1 className="wordmark text-3xl">ARTERA</h1>
        <p className="wordmark mt-1 text-xs text-accent">AFTERFRAME</p>
        <p className="mt-4 font-serif text-lg italic text-muted">Every Story Leaves Something Behind.</p>
        <label className="mt-8 block text-sm"><span className="mb-1.5 block text-muted">Email</span><input type="email" required autoComplete="email" className="w-full" /></label>
        <label className="mt-4 block text-sm"><span className="mb-1.5 block text-muted">Password</span><input type="password" required autoComplete="off" className="w-full" /></label>
        <button type="submit" className="mt-6 min-h-11 w-full rounded-md bg-accent text-sm font-medium text-ink">Masuk</button>
        <p className="mt-3 text-xs text-muted">Mode contoh: isian tidak diperiksa dan tidak disimpan. Login sungguhan dibuat di Phase 3.</p>
      </form>
    </main>
  );
}
