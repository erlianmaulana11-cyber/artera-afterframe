// Halaman login di mode contoh. Jika Supabase terpasang, AuthGate yang menampilkan login.
import { Navigate, useNavigate } from 'react-router-dom';
import { LoginForm } from '../features/auth/LoginForm';
import { useLibrary } from '../features/library/store';

export default function Login() {
  const navigate = useNavigate();
  const { demo } = useLibrary();
  if (!demo) return <Navigate to="/" replace />;
  return (
    <LoginForm
      note="Mode contoh: isian tidak diperiksa dan tidak disimpan."
      onSubmit={async () => { navigate('/'); return null; }}
    />
  );
}
