import { Outlet, useMatch } from 'react-router';
import MobileTabBar from './MobileTabBar.jsx';
import MobileTopbar from './MobileTopbar.jsx';
import ProfileBanner from './ProfileBanner.jsx';
import Sidebar from './Sidebar.jsx';

export default function AppLayout() {
  // The invoice form pins its own total and buttons to the bottom of small screens.
  const isCreating = useMatch('/invoices/new');
  const isEditing = useMatch('/invoices/:id/edit');
  const hasOwnBottomBar = Boolean(isCreating || isEditing);

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-60 bg-sidebar lg:block dark:border-r">
        <Sidebar />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-60">
        <ProfileBanner />
        <MobileTopbar />
        <main
          id="main-content"
          className="mx-auto w-full max-w-[90rem] flex-1 px-4 pb-28 pt-4 lg:px-6 lg:pb-8 lg:pt-6"
        >
          <Outlet />
        </main>
        {!hasOwnBottomBar && <MobileTabBar />}
      </div>
    </div>
  );
}
