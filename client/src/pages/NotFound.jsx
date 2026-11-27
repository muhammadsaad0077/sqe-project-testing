import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md p-4 text-center">
      <h1 className="text-3xl">Page not found</h1>
      <p className="mt-2 text-sm text-ink-mute">The page you asked for does not exist or has moved.</p>
      <Link to="/" className="btn-primary mt-6">Go to home</Link>
    </div>
  );
}
