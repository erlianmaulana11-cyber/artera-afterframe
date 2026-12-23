import { BarChart3, BookOpen, Bookmark, Clapperboard, Ellipsis, Film, Heart, Home, Settings, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLibrary } from '../features/library/store';

const NAV = [
  ['/', 'Overview', Home],
  ['/movies', 'Movies', Film],
  ['/series', 'TV Series', Tv],
  ['/diary', 'Diary', BookOpen],
  ['/watchlist', 'Watchlist', Bookmark],
  ['/favorites', 'Favorites', Heart],
  ['/statistics', 'Statistics', BarChart3],
  ['/settings', 'Settings', Settings],
] as const;

function Brand() {
  return (
    <Link to="/" className="block">
      <span className="wordmark block text-lg">ARTERA</span>
      <span className="wordmark flex items-center gap-1.5 text-[0.62rem] text-accent"><Clapperboard size={11} aria-hidden="true" />AFTERFRAME</span>
    </Link>
  );
}

const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm ${isActive ? 'bg-card text-paper [&>svg]:text-accent' : 'text-muted hover:text-paper'}`;

export function Layout() {
  const { toast, saving } = useLibrary();
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); window.scrollTo(0, 0); }, [pathname]);
  const primary = NAV.slice(0, 4);
  const rest = NAV.slice(4);

  return (
    <div className="min-h-screen lg:pl-60">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-card focus:p-2">Lewati ke isi</a>

      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-panel px-4 py-6 lg:flex">
        <div className="px-3"><Brand /></div>
        <nav aria-label="Menu utama" className="mt-10 flex flex-1 flex-col gap-1">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={sideLink}><Icon size={18} aria-hidden="true" />{label}</NavLink>
          ))}
        </nav>
        <p className="px-3 font-serif text-sm italic text-muted">Every Story Leaves Something Behind.</p>
      </aside>

      <div className="border-b border-line px-4 py-4 lg:hidden"><Brand /></div>

      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-28 pt-6 outline-none sm:px-8 lg:pb-16 lg:pt-10">
        {saving && <p role="status" className="fixed right-3 top-3 z-30 rounded-md bg-card px-3 py-1.5 text-xs text-muted">Menyimpan…</p>}
        <Outlet />
      </main>

      <nav aria-label="Menu ponsel" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
        {more && (
          <div className="grid grid-cols-2 gap-1 border-b border-line p-3">
            {rest.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} className={sideLink}><Icon size={18} aria-hidden="true" />{label}</NavLink>
            ))}
          </div>
        )}
        <div className="grid grid-cols-5">
          {primary.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-1 text-[0.68rem] ${isActive ? 'text-accent' : 'text-muted'}`}>
              <Icon size={20} aria-hidden="true" />{label}
            </NavLink>
          ))}
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[0.68rem] ${more || rest.some(([to]) => pathname === to) ? 'text-accent' : 'text-muted'}`}>
            <Ellipsis size={20} aria-hidden="true" />Lainnya
          </button>
        </div>
      </nav>

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center lg:bottom-6">
        {toast && (
          <p key={toast.key} className={`max-w-md rounded-md border bg-card px-4 py-3 text-sm ${toast.error ? 'border-danger text-danger' : 'border-line'}`}>{toast.message}</p>
        )}
      </div>
    </div>
  );
}
