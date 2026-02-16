import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { Button } from '@/components/common';

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <h1 className="text-6xl font-bold text-gray-900">404</h1>
      <p className="mt-4 text-lg text-gray-600">Page not found</p>
      <Link to={ROUTES.HOME} className="mt-8">
        <Button variant="primary">Go Home</Button>
      </Link>
    </div>
  );
}
