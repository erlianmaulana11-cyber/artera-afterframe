import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { Button, buttonClass } from '../../components/ui';
import { supabase } from '../../lib/supabase';

export function AccountSettings({ email }: { email: string | null }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const change = async () => {
    if (password !== repeat) return setMessage({ text: 'Kedua password tidak sama.', error: true });
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMessage({ text: `Password belum diganti: ${error.message}`, error: true });
    setPassword('');
    setRepeat('');
    setMessage({ text: 'Password diganti.', error: false });
  };

  return (
    <div className="max-w-md">
      <p className="mb-4 text-sm text-muted">Masuk sebagai {email}</p>
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void change(); }}>
        <label className="text-sm"><span className="mb-1.5 block text-muted">Password baru (minimal 8 karakter)</span>
          <input type="password" required minLength={8} autoComplete="new-password" className="w-full" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label className="text-sm"><span className="mb-1.5 block text-muted">Ulangi password baru</span>
          <input type="password" required autoComplete="new-password" className="w-full" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </label>
        {message && <p role="status" className={`text-sm ${message.error ? 'text-danger' : ''}`}>{message.text}</p>}
        <button type="submit" disabled={busy} className={`${buttonClass('primary')} self-start`}>Ganti password</button>
      </form>
      <Button className="mt-6" onClick={() => void supabase!.auth.signOut()}><LogOut size={16} />Logout</Button>
    </div>
  );
}
