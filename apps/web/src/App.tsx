import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
  type RouteObject,
} from 'react-router-dom';
import { AuthProvider } from './auth/auth-context.js';
import { ListSkeleton } from './components/common/loading-skeleton.js';
import { AppLayout } from './components/layout/app-layout.js';
import { ProtectedRoute } from './components/protected-route.js';
import { PublicRoute } from './components/public-route.js';
import { DashboardPage } from './pages/dashboard-page.js';
import { LogDetailPage } from './pages/log-detail-page.js';
import { LogFormPage } from './pages/log-form-page.js';
import { LoginPage } from './pages/login-page.js';
import { LogsPage } from './pages/logs-page.js';
import { RecapPage } from './pages/recap-page.js';
import { SettingsPage } from './pages/settings-page.js';
import { TagDetailPage } from './pages/tag-detail-page.js';
import { TagsPage } from './pages/tags-page.js';
import { ThemeProvider } from './theme/theme-context.js';

const SchedulePage = lazy(() =>
  import('./pages/schedule-page.js').then((mod) => ({
    default: mod.SchedulePage,
  })),
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const appRoutes: RouteObject[] = [
  // Rute Publik (hanya untuk pengunjung yang belum login)
  {
    element: <PublicRoute />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  // Rute Terlindungi (wajib login)
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          {
            path: '/schedule',
            element: (
              <Suspense
                fallback={
                  <ListSkeleton count={4} label="Memuat halaman Jadwal..." />
                }
              >
                <SchedulePage />
              </Suspense>
            ),
          },
          { path: '/logs', element: <LogsPage /> },
          { path: '/logs/new', element: <LogFormPage /> },
          { path: '/logs/:id', element: <LogDetailPage /> },
          { path: '/logs/:id/edit', element: <LogFormPage /> },
          { path: '/recap', element: <RecapPage /> },
          { path: '/tags', element: <TagsPage /> },
          { path: '/tags/:id', element: <TagDetailPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
  // Fallback rute tak dikenal
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
