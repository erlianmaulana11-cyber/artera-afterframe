import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import Diary from './pages/Diary';
import Favorites from './pages/Favorites';
import Login from './pages/Login';
import MovieDetail from './pages/MovieDetail';
import Movies from './pages/Movies';
import NotFound from './pages/NotFound';
import Overview from './pages/Overview';
import SeriesDetail from './pages/SeriesDetail';
import SeriesList from './pages/SeriesList';
import Settings from './pages/Settings';
import Statistics from './pages/Statistics';
import Watchlist from './pages/Watchlist';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Overview />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movies/:id" element={<MovieDetail />} />
        <Route path="/series" element={<SeriesList />} />
        <Route path="/series/:id" element={<SeriesDetail />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/diary" element={<Diary />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
