import { createBrowserRouter } from 'react-router';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import InvoiceListPage from './pages/InvoiceListPage.jsx';
import InvoiceCreatePage from './pages/InvoiceCreatePage.jsx';
import InvoiceEditPage from './pages/InvoiceEditPage.jsx';
import InvoiceDetailPage from './pages/InvoiceDetailPage.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/', element: <DashboardPage /> },
  { path: '/invoices', element: <InvoiceListPage /> },
  { path: '/invoices/new', element: <InvoiceCreatePage /> },
  { path: '/invoices/:id/edit', element: <InvoiceEditPage /> },
  { path: '/invoices/:id', element: <InvoiceDetailPage /> },
  { path: '/customers', element: <CustomersPage /> },
  { path: '/settings', element: <SettingsPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
