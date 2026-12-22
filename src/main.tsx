import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from './App';
import { Button } from './components/ui';
import { LibraryProvider } from './features/library/store';
import './index.css';

// Build pratinjau satu file tidak punya alamat halaman sendiri, jadi rute disimpan di memori.
const Router = import.meta.env.VITE_PREVIEW ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <LibraryProvider
        loading={<div className="flex min-h-screen flex-col items-center justify-center gap-3" role="status"><span className="wordmark text-2xl">ARTERA</span><span className="text-sm text-muted">Membuka arsip…</span></div>}
        failed={(message, reset) => (
          <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center" role="alert">
            <h1 className="display text-2xl">Arsip tidak bisa dibuka</h1>
            <p className="text-sm text-muted">{message}</p>
            <Button variant="primary" onClick={reset}>Ganti dengan data contoh</Button>
          </div>
        )}
      >
        <Router><App /></Router>
      </LibraryProvider>
    </QueryClientProvider>
  </StrictMode>,
);
