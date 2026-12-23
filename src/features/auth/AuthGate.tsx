import { useQueryClient } from '@tanstack/react-query';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState, type ReactNode } from 'react';
import { LoginForm } from './LoginForm';

/** Semua halaman hanya tampil jika sudah login. */
export function AuthGate({ client, loading, children }: {
  client: SupabaseClient; loading: ReactNode; children: (session: Session) => ReactNode;
}) {
  const queries = useQueryClient();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') queries.clear();
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, [client, queries]);

  if (session === undefined) return <>{loading}</>;
  if (!session) {
    return (
      <LoginForm
        note="Hanya untuk pemilik arsip. Tidak ada pendaftaran."
        onSubmit={async (email, password) => {
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (!error) return null;
          return error.code === 'invalid_credentials' ? 'Email atau password salah.' : `Gagal masuk: ${error.message}`;
        }}
      />
    );
  }
  return <>{children(session)}</>;
}
