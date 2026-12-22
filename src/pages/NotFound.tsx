import { Link } from 'react-router-dom';
import { buttonClass, Empty } from '../components/ui';

export default function NotFound() {
  return (
    <>
    <h1 className="sr-only">404</h1>
    <Empty title="Halaman tidak ditemukan">
      <p>Judul ini mungkin sudah dihapus.</p>
      <Link to="/" className={`${buttonClass('primary')} mt-4`}>Ke Overview</Link>
    </Empty>
    </>
  );
}
