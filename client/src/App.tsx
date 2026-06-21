import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import { useUserStore } from './store/userStore';
import { userApi } from './api/user';

const LoginPage = React.lazy(() => import('./pages/Login'));
const DashboardPage = React.lazy(() => import('./pages/Dashboard'));
const CooperationListPage = React.lazy(() => import('./pages/cooperation/List'));
const CooperationDetailPage = React.lazy(() => import('./pages/cooperation/Detail'));
const CooperationCreatePage = React.lazy(() => import('./pages/cooperation/Create'));
const ContentListPage = React.lazy(() => import('./pages/content/List'));
const ContentDetailPage = React.lazy(() => import('./pages/content/Detail'));
const PerformancePage = React.lazy(() => import('./pages/performance/Index'));
const CommissionListPage = React.lazy(() => import('./pages/commission/List'));
const CommissionDetailPage = React.lazy(() => import('./pages/commission/Detail'));
const InfluencerListPage = React.lazy(() => import('./pages/influencer/List'));
const InfluencerDetailPage = React.lazy(() => import('./pages/influencer/Detail'));
const ContractPage = React.lazy(() => import('./pages/contract/Index'));
const NotificationPage = React.lazy(() => import('./pages/notification/Index'));

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUserStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      const savedUserId = localStorage.getItem('userId');
      if (savedUserId) {
        userApi.login(savedUserId).then((u) => {
          useUserStore.getState().setUser(u);
        }).catch(() => {
          navigate('/login');
        });
      } else {
        navigate('/login');
      }
    }
  }, [user, navigate]);

  if (!user) {
    return null;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout>
              <Navigate to="/dashboard" replace />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/cooperations"
        element={
          <PrivateRoute>
            <AppLayout>
              <CooperationListPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/cooperations/create"
        element={
          <PrivateRoute>
            <AppLayout>
              <CooperationCreatePage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/cooperations/:id"
        element={
          <PrivateRoute>
            <AppLayout>
              <CooperationDetailPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/contents"
        element={
          <PrivateRoute>
            <AppLayout>
              <ContentListPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/contents/:id"
        element={
          <PrivateRoute>
            <AppLayout>
              <ContentDetailPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/performance"
        element={
          <PrivateRoute>
            <AppLayout>
              <PerformancePage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/commissions"
        element={
          <PrivateRoute>
            <AppLayout>
              <CommissionListPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/commissions/:id"
        element={
          <PrivateRoute>
            <AppLayout>
              <CommissionDetailPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/influencers"
        element={
          <PrivateRoute>
            <AppLayout>
              <InfluencerListPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/influencers/:id"
        element={
          <PrivateRoute>
            <AppLayout>
              <InfluencerDetailPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/contracts"
        element={
          <PrivateRoute>
            <AppLayout>
              <ContractPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <PrivateRoute>
            <AppLayout>
              <NotificationPage />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
