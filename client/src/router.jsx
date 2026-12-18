import { createBrowserRouter } from 'react-router';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import ScrollManager from './components/layout/ScrollManager.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { FullPageSpinner } from './components/ui/Spinner.jsx';

// Each page is its own chunk, so the first load only downloads the page being opened.
const page = (load) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    element: <ScrollManager />,
    HydrateFallback: FullPageSpinner,
    children: [
      { path: '/login', lazy: page(() => import('./pages/LoginPage.jsx')) },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/', lazy: page(() => import('./pages/DashboardPage.jsx')) },
              { path: '/invoices', lazy: page(() => import('./pages/InvoiceListPage.jsx')) },
              { path: '/invoices/new', lazy: page(() => import('./pages/InvoiceCreatePage.jsx')) },
              {
                path: '/invoices/:id/edit',
                lazy: page(() => import('./pages/InvoiceEditPage.jsx')),
              },
              { path: '/invoices/:id', lazy: page(() => import('./pages/InvoiceDetailPage.jsx')) },
              { path: '/customers', lazy: page(() => import('./pages/CustomersPage.jsx')) },
              { path: '/settings', lazy: page(() => import('./pages/SettingsPage.jsx')) },
              { path: '*', lazy: page(() => import('./pages/NotFoundPage.jsx')) },
            ],
          },
        ],
      },
    ],
  },
]);
