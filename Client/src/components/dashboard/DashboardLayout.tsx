import { Outlet } from 'react-router-dom';
import { DashboardSidebar } from './DashboardSidebar';

export function DashboardLayout() {
  return (
    <div className="-mx-4 -my-8 flex min-h-[calc(100vh-8rem)] sm:-mx-6 lg:-mx-8">
      <DashboardSidebar />
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </div>
    </div>
  );
}
